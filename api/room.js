import http from "node:http";
import { WebSocketServer, WebSocket } from "ws";

const server = http.createServer((_, res) => {
  res.writeHead(426);
  res.end("WebSocket required");
});
const rooms = new Map();
const groups = new Map();
function broadcast(g, data) {
  for (const peer of g.seats)
    if (peer?.readyState === WebSocket.OPEN && peer.bufferedAmount < 40000)
      peer.send(JSON.stringify(data));
}
function members(g) {
  broadcast(g, {
    event: "members",
    seats: g.seats.flatMap((p, i) => (p ? [i] : [])),
  });
}
const kinds = new Set([
  "options",
  "switch",
  "ready",
  "begin",
  "loaded",
  "pause",
  "again",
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
  if (rooms.get(room.code) !== room) return;
  rooms.delete(room.code);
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
    if (group) {
      if (
        !Array.isArray(msg?.pose) ||
        msg.pose.length !== 7 ||
        !msg.pose.every((v) => Number.isFinite(v) && Math.abs(v) < 10000)
      )
        return;
      broadcast(group, { event: "pose", slot: side, pose: msg.pose });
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
      if (
        (host && (groups.size >= 120 || groups.has(code))) ||
        (!host && !groups.has(code))
      )
        return ws.close(1008);
      const g = groups.get(code) || {
        code,
        doors: 0,
        seats: Array(4).fill(null),
      };
      side = g.seats.indexOf(null);
      if (side < 0) return ws.close(1008);
      clearTimeout(idle);
      group = g;
      groups.set(code, g);
      g.seats[side] = ws;
      ws.send(JSON.stringify({ event: "seat", slot: side }));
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
      const found = rooms.get(code);
      if (!found && !host) {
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
      room = found || { code, players: [] };
      rooms.set(code, room);
      const old = room.players[side]?.ws;
      room.players[side] = { ws, token };
      old?.close(1000);
      send(ws, "registered");
      const other = room.players[1 - side]?.ws;
      if (other?.readyState === WebSocket.OPEN) {
        clearTimeout(room.expiry);
        send(other, "paired");
        send(ws, "paired");
      }
      return;
    }
    if (room.players[side].ws !== ws || !kinds.has(msg?.type)) return;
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
    if (group) {
      group.seats[side] = null;
      if (group.seats.some(Boolean)) members(group);
      else groups.delete(group.code);
      return;
    }
    if (!room || rooms.get(room.code) !== room || room.players[side].ws !== ws)
      return;
    room.players[side].ws = null;
    send(room.players[1 - side]?.ws, "waiting");
    clearTimeout(room.expiry);
    room.expiry = setTimeout(() => shutdown(room), 24000);
  });
});

export function upgrade(req, socket, head) {
  const origin = req.headers.origin;
  if (
    !origin ||
    !["https://" + req.headers.host, "http://" + req.headers.host].includes(
      origin,
    )
  )
    return socket.destroy();
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
}
server.on("upgrade", upgrade);
export default server;
