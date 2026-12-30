import { createServer } from "vite";
import assert from "node:assert/strict";
import { WebSocket } from "ws";
const live = process.argv.includes("--live");
const s = live
  ? null
  : await createServer({ server: { host: "127.0.0.1", port: 5241 } });
await s?.listen();
const origin = live
  ? "https://lopi-survival.vercel.app"
  : new URL(s.resolvedUrls.local[0]).origin;
const code =
  "TEST" +
  Array.from(
    { length: 3 },
    () => "ABCDEFGHJKMNPQRSTUVWXYZ"[Math.floor(Math.random() * 23)],
  ).join("");
const tokens = Array.from({ length: 5 }, (_, i) => String(i + 1).repeat(32));
const list = [],
  data = [];
const keepalive = setInterval(() => {
  for (const ws of list)
    if (ws.readyState === 1) ws.send(JSON.stringify({ type: "ping" }));
}, 4000);
try {
  for (let i = 0; i < 5; i++) {
    const ws = new WebSocket(origin.replace(/^http/, "ws") + "/api/room", {
      origin,
    });
    list.push(ws);
    data.push([]);
    ws.on("message", (buf) => data[i].push(JSON.parse(buf)));
    const result = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error("timeout seat")), 9000);
      ws.once("open", () =>
        ws.send(
          JSON.stringify({
            group: true,
            host: i === 0,
            code,
            token: tokens[i],
          }),
        ),
      );
      ws.once("message", (msg) => {
        clearTimeout(timeout);
        resolve(JSON.parse(msg).slot);
      });
      ws.once("close", () => {
        clearTimeout(timeout);
        resolve(-1);
      });
      ws.once("error", reject);
    });
    assert.equal(result, i === 4 ? -1 : i);
  }
  const street = [201, -4.6, 0, 2, 0, 1, 1];
  list[2].send(JSON.stringify({ type: "city", value: street }));
  list[3].send(JSON.stringify({ pose: [1, 2, 3, 4, 0, 0, 0], doors: 32 }));
  await new Promise((r) => setTimeout(r, 1200));
  for (let i = 0; i < 4; i++) {
    assert.deepEqual(
      data[i].find((m) => m.event === "city" && m.slot === 2)?.value,
      street,
    );
    assert(data[i].some((m) => m.event === "members" && m.seats.length === 4));
    assert(
      data[i].some(
        (m) => m.event === "pose" && m.slot === 3 && m.pose[2] === 3,
      ),
    );
    assert(data[i].some((m) => m.event === "doors" && m.value === 32));
  }
  console.log("Four seats, capacity, movement and door sync OK");
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const send = (i, msg) => list[i].send(JSON.stringify(msg));
  const latest = (i) => data[i].findLast((m) => m.event === "round")?.round;
  async function until(ok, label) {
    for (let n = 0; n < 150; n++) {
      if (ok()) return;
      await delay(70);
    }
    throw Error(label + " " + JSON.stringify(latest(0)));
  }
  const all = (ok) => [0, 1, 2, 3].every((i) => ok(latest(i)));
  const pose = (i, p) => send(i, { pose: [...p.slice(0, 3), 0, 0, 0, 0] });
  send(0, { type: "door", index: 0, open: true });
  send(2, { type: "door", index: 2, open: true });
  await until(
    () =>
      data
        .slice(0, 4)
        .every((q) => q.findLast((m) => m.event === "doors")?.value === 37),
    "door merge",
  );
  async function start(mode) {
    const prev = latest(0).id;
    send(0, { type: "select", mode, id: prev });
    await until(
      () => all((s) => s?.mode === mode && s.phase === "vote"),
      "vote",
    );
    const id = latest(0).id;
    for (let i = 0; i < 4; i++) send(i, { type: "ready", ready: true, id });
    await until(() => all((s) => s.phase === "play"), "play");
    send(0, { type: "select", mode: "free", id: prev });
  }
  await start("bouquet");
  const r = latest(0);
  const authority = () => data[0].findLast((m) => m.event === "authority");
  pose(2, r.flowers[2]);
  await until(() => authority()?.pilot === 2, "authority");
  const objects = Array.from({ length: 16 }, (_, i) => [
    0,
    0.13,
    0,
    0,
    0,
    0,
    1,
    ...(i === 0 || i >= 10 ? [0] : []),
  ]);
  const velocity = objects.map(() => [1, 0, 0, 0, 0, 0]);
  const frame = {
    type: "world",
    lease: authority().lease,
    objects,
    velocity,
    fallen: [],
  };
  send(2, frame);
  await until(() => data[0].some((m) => m.event === "world"), "physics");
  send(3, { type: "pushProp", index: 1 });
  await until(
    () => data[2].some((m) => m.event === "pushProp" && m.slot === 3),
    "push",
  );
  r.flowers.forEach((p, i) => pose(i, p));
  await until(() => all((s) => s.items.join() === "0,1,2,3"), "collect");
  send(1, { type: "presence", hidden: true });
  await until(() => all((s) => s.waiting.includes(1)), "away");
  const paused = latest(0).left;
  await delay(550);
  assert.equal(latest(0).left, paused);
  send(1, { type: "presence", hidden: false });
  pose(1, r.flowers[1]);
  await until(
    () => all((s) => !s.waiting.length && s.left < paused),
    "foreground",
  );
  console.log("Group clock paused in background and resumed");
  list[2].close();
  await until(() => latest(0).waiting.includes(2), "disconnect");
  pose(0, r.flowers[0]);
  await until(() => authority()?.pilot === 0, "handoff");
  assert.deepEqual(authority().frame.velocity, velocity);
  assert.deepEqual(authority().frame.objects, objects);
  assert.notEqual(authority().lease, frame.lease);
  console.log("Shared frame, push and handoff OK");
  const left = latest(0).left;
  await delay(650);
  assert.equal(latest(0).left, left);
  const again = (list[2] = new WebSocket(
    origin.replace(/^http/, "ws") + "/api/room",
    { origin },
  ));
  again.on("message", (buf) => data[2].push(JSON.parse(buf)));
  again.on("open", () =>
    send(2, { group: true, host: false, code, token: tokens[2], rejoin: true }),
  );
  await until(
    () =>
      data[2].filter((m) => m.event === "seat" && m.slot === 2).length === 2,
    "rejoin",
  );
  for (let i = 0; i < 4; i++) pose(i, r.basket);
  await until(() => all((s) => s.score.join() === "1,1,1,1"), "deliver");
  for (let i = 0; i < 4; i++) pose(i, r.door);
  await until(() => all((s) => s.phase === "done" && s.win), "finale");
  const replaced = new Promise((resolve) => again.once("close", resolve));
  const replacement = (list[2] = new WebSocket(
    origin.replace(/^http/, "ws") + "/api/room",
    { origin },
  ));
  replacement.on("message", (buf) => data[2].push(JSON.parse(buf)));
  replacement.once("open", () =>
    send(2, { group: true, host: false, code, token: tokens[2], rejoin: true }),
  );
  await until(
    () =>
      data[2].filter((m) => m.event === "seat" && m.slot === 2).length === 3,
    "second tab",
  );
  assert.equal(await replaced, 4011);
  console.log("Four-player bouquet, reconnect, frozen timer, shared result OK");
  await start("crown");
  for (let t = 0; t < 6; t++) {
    pose(1, r.door);
    await delay(420);
  }
  await until(() => all((s) => s.holder === 1), "crown");
  pose(1, r.door);
  pose(3, r.door);
  await until(() => all((s) => s.holder === 3 && s.score[3] > 0), "tag");
  send(0, { type: "select", mode: "free", id: latest(0).id });
  await until(() => all((s) => s.phase === "free"), "free roam");
  console.log(
    "Mode change, crown steal, shared scores and return to free roam OK",
  );
  send(0, { type: "bye" });
  await until(
    () =>
      data[1].findLast((m) => m.event === "members")?.seats.join() === "1,2,3",
    "host left",
  );
  send(1, { type: "select", mode: "bouquet", id: latest(1).id });
  await until(() => latest(1).phase === "vote", "new leader");
  for (let i = 1; i < 4; i++)
    send(i, { type: "ready", ready: true, id: latest(1).id });
  await until(
    () =>
      [1, 2, 3].every(
        (i) =>
          latest(i).phase === "play" && latest(i).players.join() === "1,2,3",
      ),
    "three players",
  );
  console.log(
    "Three players started a new mission after the original host left",
  );
  for (let i = 1; i < 4; i++) send(i, { type: "bye" });
} finally {
  clearInterval(keepalive);
  for (const ws of list) ws.close();
  await s?.close();
}
