import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5276 },
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({
  hasTouch: true,
  viewport: { width: 915, height: 480 },
});
p.setDefaultTimeout(45000);
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.message);
});
try {
  await p.goto(server.resolvedUrls.local[0]);
  await p.locator(".roam").tap();
  await p.locator(".skipDawn").tap();
  await p.evaluate(async () => {
    window.day = await import("/src/day.ts");
    window.lan = await import("/src/lan.ts");
    window.ev = await import("/src/events.ts");
  });
  const result = await p.evaluate(() => {
    const d = day.d,
      orig = d.objects;
    d.objects = [];
    d.objects[10] = [-0.55, 3.1, -2, 0, 0, 0, 1, 2];
    d.objects[11] = [0.31, 3.5, -2, 0, 0, 0, 1, 1];
    const route = ev.dailyRoute();
    let a,
      up = false,
      sweep = false;
    for (let i = 0; i < 3600; i++) {
      a = route(1 / 60);
      up ||= a.y > 1 && a.y < 2;
      sweep ||= d.sweepProgress > 0;
    }
    const res = [up, sweep, a.y, ...d.cleaned];
    d.cleaned = [];
    d.objects = orig;
    return res;
  });
  assert.deepEqual(result, [true, true, 0, 10]);
  console.log("Melati climbs, cleans only broken vase and returns");
  const place = (x, y, z) =>
    p.evaluate((pos) => Object.assign(day.d, pos), { x, y, z });
  const tap = async (name) => {
    await p
      .locator(".action")
      .filter({ hasText: name })
      .tap({ timeout: 18000 });
    await p.waitForFunction((n) => day.ui.getState().prompt !== n, name);
    console.log(name);
  };
  await place(-3.12, 0, 2);
  await p.locator(".action").filter({ hasText: "Tarik laci" }).tap();
  await p.waitForFunction(() => day.ui.getState().notice.includes("Mundur"));
  assert.equal(await p.evaluate(() => day.d.drawerOpen), false);
  await place(-2.67, 0, 2);
  await tap("Tarik laci");
  await tap("Tutup laci");
  await place(3.02, 0.75, -3.78);
  await tap("Nyalakan lampu");
  await tap("Matikan lampu");
  await place(3.35, 0, 0.36);
  await tap("Tutup gorden");
  await tap("Buka gorden");
  await place(0.92, 0, 2.18);
  for (const [i, name] of [
    "Cicipi tuna",
    "Kejar bola baru",
    "Jalan-jalan naik Raize",
  ].entries()) {
    await p.evaluate((i) => {
      lan.invite(i + 1);
      day.d.t += 3;
    }, i);
    await tap(name);
    await p.waitForFunction(() => day.d.lanGift === 0);
    if (!i) assert.equal(await p.evaluate(() => day.d.stats[0]), 100);
    if (i === 1)
      await p.waitForFunction(
        () => !day.d.newToy && day.d.objects[3][2] < 1.95,
      );
  }
  await p.evaluate(() => (day.d.t += 6));
  await place(3.92, 0, 8.1);
  await tap("Naik Raize bersama Lan");
  await p.waitForFunction(() => day.d.vet === 10 && day.d.vetTime > 0.2);
  await p.evaluate(() => (day.d.vetTime = 4));
  await tap("Lewati perjalanan");
  await p.waitForFunction(() => day.d.vet === 0 && day.d.free);
  assert.deepEqual(errors, []);
  console.log("Outing returned home without a clinic mission");
} catch (e) {
  console.error(await p.locator("body").innerText());
  throw e;
} finally {
  await browser.close();
  await server.close();
}
