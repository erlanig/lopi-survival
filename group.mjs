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
const list = [],
  data = [];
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
        ws.send(JSON.stringify({ group: true, host: i === 0, code })),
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
  list[3].send(JSON.stringify({ pose: [1, 2, 3, 4, 0, 0, 0], doors: 32 }));
  await new Promise((r) => setTimeout(r, 1200));
  for (let i = 0; i < 4; i++) {
    assert(data[i].some((m) => m.event === "members" && m.seats.length === 4));
    assert(
      data[i].some(
        (m) => m.event === "pose" && m.slot === 3 && m.pose[2] === 3,
      ),
    );
    assert(data[i].some((m) => m.event === "doors" && m.value === 32));
  }
  console.log("Four seats, capacity, movement and door sync OK");
} finally {
  for (const ws of list) ws.close();
  await s?.close();
}
