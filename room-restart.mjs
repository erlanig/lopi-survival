import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { join } from "node:path";
import WebSocket from "ws";
import { setTimeout as delay } from "node:timers/promises";
const dir = await mkdtemp(join(tmpdir(), "lopi-room-"));
const file = join(dir, "groups.json");
let child, origin;
async function boot() {
  child = spawn(process.execPath, ["room-server.mjs"], {
    windowsHide: true,
    env: { ...process.env, PORT: "0", LOPI_GROUP_FILE: file },
  });
  child.stderr.pipe(process.stderr);
  const [line] = await once(child.stdout, "data", {
    signal: AbortSignal.timeout(10000),
  });
  origin = "127.0.0.1:" + String(line).trim().split(" ").at(-1);
}
async function stop() {
  if (child && child.exitCode === null && !child.signalCode) {
    const exit = once(child, "exit");
    child.kill();
    await exit;
  }
}
const wait = async (fn) => {
  for (let n = 0; n < 120; n++) {
    if (fn()) return;
    await delay(80);
  }
  throw Error("timeout");
};
async function seat(i, rejoin = false) {
  const ws = new WebSocket("ws://" + origin + "/api/room", {
    origin: "http://" + origin,
  });
  ws.on("message", (data) => {
    const m = JSON.parse(data);
    if (m.event === "round") ws.round = m.round;
    if (m.event === "seat") ws.slot = m.slot;
  });
  await once(ws, "open");
  ws.send(
    JSON.stringify({
      host: !rejoin && !i,
      group: true,
      code: "STOREAA",
      token: String(i + 1).repeat(32),
      rejoin,
    }),
  );
  await wait(() => ws.round);
  assert.equal(ws.slot, i);
  return ws;
}
try {
  await boot();
  const a = await seat(0),
    b = await seat(1);
  a.send(JSON.stringify({ type: "select", mode: "box", id: a.round.id }));
  await wait(() => b.round.mode === "box");
  for (const ws of [a, b]) {
    ws.send(JSON.stringify({ type: "ready", ready: true, id: ws.round.id }));
    ws.send(JSON.stringify({ pose: [ws.slot * 3, 0, 1.35, 0, 0, 0, 0] }));
  }
  await wait(() => a.round.phase === "play");
  a.send(JSON.stringify({ pose: [0, 0, 1.35, 0, 0, 0, 0] }));
  await delay(1650);
  const saved = JSON.parse(await readFile(file, "utf8"))[0].round;
  assert(saved.score[0] > 0);
  await stop();
  await boot();
  const first = await seat(1, true);
  assert.deepEqual(first.round.waiting, [0]);
  assert.equal(first.round.left, saved.left);
  const second = await seat(0, true);
  assert.equal(second.round.id, saved.id);
  assert.deepEqual(second.round.score, saved.score);
  assert.deepEqual(second.round.waiting, []);
  console.log(
    "Room recovered from server restart with both seats, clock and score",
  );
} finally {
  await stop();
  await rm(dir, { recursive: true, force: true });
}
