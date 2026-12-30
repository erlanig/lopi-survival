import { randomBytes } from "node:crypto";
import { worldSync } from "../groupWorld.js";
import { setupGroup } from "../groupRules.js";
import http from "node:http";
import { WebSocketServer, WebSocket } from "ws";

const server = http.createServer((_, res) => {
  res.writeHead(426);
  res.end("WebSocket required");
});
const rooms = new Map();
const groups = new Map();
const directory = new Set();
function list(ws) {
  if (ws.readyState !== WebSocket.OPEN || ws.bufferedAmount > 40000) return;
  const entries = [];
  for (const [code, r] of rooms) {
    if (
      r.listed &&
      !r.players[1] &&
      r.players[0]?.ws?.readyState === WebSocket.OPEN
    )
      entries.push({ code, game: r.game, iwing: r.iwing });
  }
  for (const [code, g] of groups) {
    const count = g.seats.filter(Boolean).length;
    if (g.listed && !g.locked && count && g.tokens.includes(null))
      entries.push({ code, game: 12, group: true, count });
  }
  ws.send(JSON.stringify({ event: "rooms", entries: entries.slice(-100) }));
}
let flush;
function changed() {
  if (!flush)
    flush = setTimeout(() => {
      flush = null;
      for (const ws of directory) list(ws);
    }, 100);
}
function broadcast(g, data) {
  for (const peer of g.seats)
    if (peer?.readyState === WebSocket.OPEN && peer.bufferedAmount < 40000)
      peer.send(JSON.stringify(data));
}
function members(g) {
  g.updateMembers();
  broadcast(g, {
    event: "members",
    seats: g.seats.flatMap((p, i) => (p ? [i] : [])),
  });
}
const kinds = new Set([
  "options",
  "probe",
  "echo",
  "signal",
  "suggest",
  "foundSpot",
  "restore",
  "switch",
  "ready",
  "begin",
  "loaded",
  "pause",
  "again",
  "rematch",
  "search",
  "door",
  "empty",
  "meow",
  "push",
  "frame",
  "ping",
  "bye",
]);
const wss = new WebSocketServer({
  noServer: true,
  maxPayload: 8192,
  perMessageDeflate: false,
});
const send = (ws, event) => {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ event }));
};
function shutdown(room) {
  if (rooms.get(room.key) !== room) return;
  rooms.delete(room.key);
  changed();
  clearTimeout(room.expiry);
  for (const client of room.players)
    if (client) {
      send(client.ws, "left");
      client.ws?.close(1000);
    }
}
wss.on("connection", (ws) => {
  let group,
    room,
    side,
    awayTimer,
    silentTimer,
    budget = 80,
    period = Date.now();
  const idle = setTimeout(() => ws.terminate(), 8000);
  ws.on("error", () => ws.terminate());
  ws.on("message", (raw, binary) => {
    if (binary) return ws.close(1003);
    if (Date.now() - period >= 1000) {
      period = Date.now();
      budget = 80;
    }
    if (--budget < 0) return ws.close(1008);
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return ws.close(1007);
    }
    if (!room && !group && msg?.directory === true) {
      clearTimeout(idle);
      directory.add(ws);
      list(ws);
      return;
    }
    // A listing and its seat reservation must reach the same running instance.
    if (directory.has(ws)) {
      if (msg?.host !== false || typeof msg.code !== "string") return;
      directory.delete(ws);
    }
    if (group) {
      if (group.seats[side] !== ws) return;
      silentTimer.refresh();
      if (msg?.type === "bye") {
        group.tokens[side] = true;
        return ws.close(1000);
      }
      if (msg?.type === "ping") return send(ws, "pong");
      if (msg?.type === "presence" && typeof msg.hidden === "boolean") {
        if (!!ws.away === msg.hidden) return;
        ws.away = msg.hidden;
        clearTimeout(awayTimer);
        if (ws.away) {
          awayTimer = setTimeout(() => {
            if (group.seats[side] !== ws) return;
            group.tokens[side] = true;
            ws.close(4010, "away timeout");
          }, 120000);
          awayTimer.unref();
        }
        group.updateMembers();
        return;
      }
      if (ws.away) return;
      if (msg?.type === "city") {
        if (group.snapshot().phase !== "free") return;
        const p = msg.value;
        if (
          p !== null &&
          (!Array.isArray(p) ||
            p.length !== 7 ||
            !p.every(Number.isFinite) ||
            p[0] < 0 ||
            p[0] > 646 ||
            Math.abs(p[1]) > 5.1 ||
            Math.abs(p[2]) > 4 ||
            p[3] < 0 ||
            p[3] > 12 ||
            p[4] < 0 ||
            p[4] > 1 ||
            ![0, 1].includes(p[5]) ||
            ![0, 1].includes(p[6]))
        )
          return;
        broadcast(group, { event: "city", slot: side, value: p });
        return;
      }
      if (msg?.type === "world" || msg?.type === "pushProp")
        return group.worldMessage(side, msg);
      if (
        msg?.type === "door" &&
        Number.isInteger(msg.index) &&
        msg.index >= 0 &&
        msg.index < 6 &&
        typeof msg.open === "boolean"
      ) {
        const bit = 1 << msg.index;
        group.doors = msg.open ? group.doors | bit : group.doors & ~bit;
        return broadcast(group, { event: "doors", value: group.doors });
      }
      if (
        [
          "gesture",
          "swap",
          "select",
          "ready",
          "inspect",
          "hideTime",
          "meow",
        ].includes(msg?.type)
      )
        return group.roundAction(side, msg);
      if (
        !Array.isArray(msg?.pose) ||
        msg.pose.length !== 7 ||
        !msg.pose.every((v) => Number.isFinite(v) && Math.abs(v) < 10000)
      )
        return;
      group.recordPose(side, msg.pose, msg.air);
      group.worldPose(side, msg.pose, msg.crate, msg.air);
      if (Number.isInteger(msg.doors) && msg.doors >= 0 && msg.doors < 64) {
        group.doors = msg.doors;
        broadcast(group, { event: "doors", value: group.doors });
      }
      return;
    }
    if (!room && msg?.group === true) {
      const { code, host } = msg;
      if (
        typeof code !== "string" ||
        !/^[A-Z2-9]{7}$/.test(code) ||
        typeof host !== "boolean"
      )
        return ws.close(1008);
      if (!host && !groups.has(code))
        return ws.close(4004, "group unavailable");
      if (host && (groups.size >= 120 || groups.has(code)))
        return ws.close(1008);
      const g = groups.get(code) || {
        code,
        doors: 0,
        seats: Array(4).fill(null),
      };
      if (!g.updateMembers) {
        setupGroup(g, broadcast, changed);
        worldSync(g, broadcast);
      }
      if (g.locked && !msg.rejoin) return ws.close(4009, "round active");
      g.listed ??= msg.listed === true;
      g.tokens ??= Array(4).fill(null);
      g.timers ??= Array(4).fill(null);
      const token =
        typeof msg.token === "string" && /^[a-f0-9]{32}$/.test(msg.token)
          ? msg.token
          : undefined;
      side =
        msg.rejoin && token ? g.tokens.indexOf(token) : g.tokens.indexOf(null);

      if (!msg.rejoin && side < 0) return ws.close(4003, "group full");
      if (side < 0 || (msg.rejoin && !token)) return ws.close(1008);
      clearTimeout(idle);
      group = g;
      groups.set(code, g);
      clearTimeout(g.timers[side]);
      if (g.expires) g.expires[side] = 0;
      const prev = g.seats[side];
      g.seats[side] = ws;
      // A half-open socket can outlive a mobile network change.
      silentTimer = setTimeout(() => {
        if (!ws.away && g.seats[side] === ws) ws.terminate();
      }, 20000);
      silentTimer.unref();
      g.tokens[side] = token ?? true;
      prev?.close(4011, "seat restored in another tab");
      changed();
      ws.send(JSON.stringify({ event: "seat", slot: side }));
      g.worldJoin(side);
      members(g);
      ws.send(JSON.stringify({ event: "doors", value: g.doors }));
      return;
    }
    if (!room) {
      const { code, host, token } = msg || {};
      if (
        !/^[A-Z2-9]{7}$/.test(code) ||
        typeof code !== "string" ||
        typeof host !== "boolean" ||
        typeof token !== "string" ||
        !/^[a-f0-9]{32}$/.test(token)
      )
        return ws.close(1008);
      // A server restart can lose the public directory. Only the two saved
      // browsers know the private rendezvous ID. Never advertise that ID.
      const recovery =
        msg.rejoining &&
        typeof msg.recovery === "string" &&
        /^[a-f0-9]{32}$/.test(msg.recovery)
          ? msg.recovery
          : "";
      const key =
        recovery && rooms.get(code)?.recovery !== recovery
          ? code + "." + recovery
          : code;
      const found = rooms.get(key);
      if (msg.rejoining && !recovery && !found?.players[host ? 0 : 1]) {
        send(ws, "missing");
        return ws.close(1000);
      }
      if (!found && !host && !recovery) {
        send(ws, "missing");
        return ws.close(1000);
      }
      if (!found && rooms.size >= 300) return ws.close(1013);
      side = host ? 0 : 1;
      if (found?.players[side] && found.players[side].token !== token) {
        send(ws, "busy");
        return ws.close(1000);
      }
      clearTimeout(idle);
      room = found || {
        code,
        key,
        recovery: recovery || randomBytes(16).toString("hex"),
        players: [],
        listed: !recovery && msg.listed === true,
        game: 0,
        iwing: false,
      };
      if (!room.players[1 - side]) clearTimeout(room.expiry);
      changed();
      rooms.set(key, room);
      const old = room.players[side]?.ws;
      room.players[side] = { ws, token };
      if (old) {
        send(old, "replaced");
        old.close(1000);
      }
      ws.send(JSON.stringify({ event: "registered", recovery: room.recovery }));
      const other = room.players[1 - side]?.ws;
      if (other?.readyState === WebSocket.OPEN) {
        clearTimeout(room.expiry);
        if (old) send(other, "waiting");
        send(other, "paired");
        send(ws, "paired");
      }
      return;
    }
    if (room.players[side].ws !== ws || !kinds.has(msg?.type)) return;
    if (
      msg.type === "options" &&
      side === 0 &&
      Number.isInteger(msg.data?.game) &&
      msg.data.game >= 0 &&
      msg.data.game < 100
    ) {
      room.game = msg.data.game;
      room.iwing = !!msg.data.iwing;
      if (!room.players[1]) changed();
    }
    if (msg.type === "ping") return send(ws, "pong");
    if (msg.type === "bye") return shutdown(room);
    const other = room.players[1 - side]?.ws;
    if (other?.readyState !== WebSocket.OPEN) return;
    if (
      msg.type === "frame" &&
      other.bufferedAmount > 48000 &&
      !msg.data?.m?.done
    )
      return;
    other.send(raw.toString());
  });
  ws.on("close", () => {
    clearTimeout(idle);
    clearTimeout(awayTimer);
    clearTimeout(silentTimer);
    directory.delete(ws);
    if (group) {
      if (group.seats[side] !== ws) return;
      group.seats[side] = null;
      members(group);
      changed();
      reserveSeat(
        group,
        side,
        typeof group.tokens[side] === "string" ? Date.now() + 125000 : 0,
      );
      return;
    }
    if (!room || rooms.get(room.key) !== room || room.players[side].ws !== ws)
      return;
    room.players[side].ws = null;
    changed();
    send(room.players[1 - side]?.ws, "waiting");
    clearTimeout(room.expiry);
    room.expiry = setTimeout(() => shutdown(room), 605000);
    room.expiry.unref();
  });
});

function reserveSeat(group, side, deadline) {
  group.expires ??= Array(4).fill(0);
  group.expires[side] = deadline;
  const release = () => {
    if (group.seats[side] || groups.get(group.code) !== group) return;
    group.tokens[side] = null;
    if (!group.tokens.some(Boolean)) {
      group.dispose();
      groups.delete(group.code);
    } else group.updateMembers();
    changed();
  };
  if (deadline <= Date.now()) return release();
  group.timers[side] = setTimeout(release, deadline - Date.now());
  group.timers[side].unref();
}
export function exportGroups() {
  const now = Date.now();
  return [...groups.values()]
    .map((g) => ({
      code: g.code,
      listed: g.listed,
      doors: g.doors,
      round: g.snapshot(),
      frame: g.frame(),
      expires: g.seats.map((ws, i) =>
        ws ? now + 125000 : (g.expires?.[i] ?? 0),
      ),
      tokens: g.tokens.map((v) => (typeof v === "string" ? v : null)),
    }))
    .filter((g) => g.tokens.some(Boolean));
}
export function importGroups(rows) {
  for (const row of rows) {
    const tokens = row.tokens.map((token, i) =>
      row.expires[i] > Date.now() ? token : null,
    );
    if (!tokens.some(Boolean) || groups.has(row.code)) continue;
    const g = {
      code: row.code,
      doors: row.doors,
      listed: row.listed,
      tokens,
      seats: Array(4).fill(null),
      timers: Array(4).fill(null),
    };
    setupGroup(g, broadcast, changed);
    worldSync(g, broadcast, row.frame);
    groups.set(g.code, g);
    g.resume(row.round);
    tokens.forEach((v, i) => {
      if (v) reserveSeat(g, i, row.expires[i]);
    });
  }
}
export function upgrade(req, socket, head) {
  const origin = req.headers.origin;
  if (
    !origin ||
    ![
      "https://" + req.headers.host,
      "http://" + req.headers.host,
      ...(process.env.LOPI_ORIGINS || "").split(","),
    ].includes(origin)
  )
    return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
}
server.on("upgrade", upgrade);
export default server;
