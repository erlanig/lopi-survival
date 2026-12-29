import { once } from "node:events";
import assert from "node:assert/strict";
import WebSocket from "ws";
import server from "./api/room.js";
server.listen(0, "127.0.0.1");
await once(server, "listening");
const addr = "127.0.0.1:" + server.address().port,
  sockets = [];
async function connect() {
  const ws = new WebSocket("ws://" + addr + "/api/room", {
    origin: "http://" + addr,
  });
  sockets.push(ws);
  await once(ws, "open");
  return ws;
}
async function request(ws, data) {
  const answer = once(ws, "message", { signal: AbortSignal.timeout(4000) });
  ws.send(JSON.stringify(data));
  return JSON.parse((await answer)[0].toString());
}
const host = { code: "ABCDEFG", host: true, token: "a".repeat(32) },
  guest = { ...host, host: false, token: "b".repeat(32) };
async function list() {
  const ws = await connect();
  const result = await request(ws, { directory: true });
  ws.close();
  return result.entries;
}
try {
  const privateHost = await connect();
  assert.equal(
    (await request(privateHost, { ...host, code: "PRIVATE" })).event,
    "registered",
  );
  assert.deepEqual(await list(), []);
  const a = await connect();
  await request(a, { ...host, listed: true });
  assert.deepEqual(await list(), [{ code: host.code, game: 0, iwing: false }]);
  const c = await connect();
  assert.equal(
    (await request(c, { directory: true })).entries[0].code,
    host.code,
  );
  assert.equal((await request(c, guest)).event, "registered");
  assert.deepEqual(await list(), []);
  const suspended = once(a, "message");
  c.close();
  await suspended;
  assert.deepEqual(await list(), []);
  assert.equal(
    (await request(await connect(), { ...guest, token: "c".repeat(32) })).event,
    "busy",
  );
  const back = await connect();
  assert.equal((await request(back, guest)).event, "registered");
  assert.deepEqual(await list(), []);
  const group = await connect();
  const info = { ...host, code: "GROUPAA", group: true, listed: true };
  const { slot } = await request(group, info);
  assert.equal(slot, 0);
  assert.equal((await list())[0].count, 1);
  const member = await connect();
  assert.equal(
    (await request(member, { directory: true })).entries[0].code,
    info.code,
  );
  const join = { ...info, host: false, token: guest.token };
  assert.equal((await request(member, join)).slot, 1);
  member.close();
  await once(member, "close");
  const newcomer = await connect();
  assert.equal(
    (await request(newcomer, { ...join, token: "d".repeat(32) })).slot,
    2,
  );
  const resumed = await connect();
  assert.equal((await request(resumed, { ...join, rejoin: true })).slot, 1);
  for (const ws of [group, newcomer, resumed])
    ws.send(JSON.stringify({ type: "bye" }));
  console.log("Public group and seat reservation OK");
  console.log("Private, full and reserved rooms hidden. Seat recovery OK.");
  for (const ws of [a, back, privateHost])
    ws.send(JSON.stringify({ type: "bye" }));
} finally {
  for (const ws of sockets) ws.close();
  server.close();
}
