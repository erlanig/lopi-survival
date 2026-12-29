import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
const live = process.argv.includes("--live");
const s = live
  ? null
  : await createServer({ server: { host: "127.0.0.1", port: 5284 } });
await s?.listen();
const url = live
  ? "https://lopi-survival.vercel.app/"
  : s.resolvedUrls.local[0];
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const host = await b.newPage({ viewport: { width: 900, height: 540 } });
  const guest = await b.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 844, height: 390 },
  });
  for (const p of [host, guest]) {
    p.setDefaultTimeout(live ? 95000 : 60000);
    p.on("pageerror", (e) => errors.push(e.message));
  }
  let sockets = 0;
  guest.on("websocket", (ws) => {
    if (new URL(ws.url()).pathname === "/api/room") sockets++;
  });
  await host.goto(url);
  await host.getByRole("button", { name: "Main online" }).click();
  await host.getByText(/Jelajah grup ·/).click();
  await host.getByRole("button", { name: "Buat grup" }).click();
  const code = (await host.locator(".groupButton").innerText()).slice(0, 7);
  await guest.goto(url);
  await guest.getByRole("button", { name: "Main online" }).tap();
  const entry = guest.locator(".roomList button").filter({ hasText: code });
  await entry.waitFor();
  const count = sockets;
  await entry.tap();
  for (const p of [host, guest])
    await p.locator(".groupButton").filter({ hasText: "2/4" }).waitFor();
  assert.equal(sockets, count);
  console.log(
    "Touch guest joined desktop host through original listing connection",
  );
  if (!live) {
    for (const p of [host, guest])
      await p.evaluate(async () => {
        window.party = await import("/src/party.ts");
        window.day = await import("/src/day.ts");
      });
    await guest.waitForFunction(() => party.peers.has(0));
    await host.waitForFunction(() => party.peers.has(1));
    const first = await guest.evaluate(() => party.peers.get(0).slice(0, 3));
    await host.keyboard.down("KeyD");
    try {
      await guest.waitForFunction(([x, , z]) => {
        const p = party.peers.get(0);
        return p && Math.hypot(p[0] - x, p[2] - z) > 0.16;
      }, first);
    } finally {
      await host.keyboard.up("KeyD");
    }
    console.log("Guest received desktop movement");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
  await s?.close();
}
