import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5227 },
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const touch of [false]) {
    const p = await browser.newPage({
      hasTouch: touch,
      isMobile: touch,
      viewport: touch
        ? { width: 844, height: 390 }
        : { width: 1220, height: 720 },
    });
    p.setDefaultTimeout(55000);
    p.on("pageerror", (e) => console.log("pageerror", e.message));
    await p.goto(server.resolvedUrls.local[0]);

    await p.click(".roam");
    await p.click(".skipDawn");
    await p.evaluate(async () => {
      window.day = await import("/src/day.ts");
    });
    await p.waitForFunction(() => window.day.d.t > 60);
    const place = (x, y, z, yaw = 0) =>
      p.evaluate((a) => Object.assign(window.day.d, a), { x, y, z, yaw });
    await place(7.39, 0, 4.94);
    await p.locator(".action").filter({ hasText: "Naik atap" }).click();
    await p.locator(".action").filter({ hasText: "Turun atap" }).waitFor();
    console.log("on roof", await p.evaluate(() => window.day.d.y));
    if (process.env.CAPTURE) await p.screenshot({ path: "balcony.jpg" });
    await p.keyboard.press("e");
    await p.waitForFunction(() => window.day.d.y === 0);
    await place(-5.5, 0, 17.23, Math.PI / 2);
    await p.keyboard.down("w");
    await p.waitForFunction(() => window.day.d.x < -7.2);
    await p.keyboard.up("w");
    await p.evaluate(() => (window.day.d.t = 1445));
    await p.waitForTimeout(800);
    assert(await p.evaluate(() => window.day.d.free && window.day.d.t > 1445));
    if (process.env.CAPTURE) await p.screenshot({ path: "market.jpg" });
    await p.click("[aria-label=Jeda]");
    await p.getByText("Menu utama").click();
    await p.waitForSelector(".hero");
    assert(await p.evaluate(() => !window.day.d.free && window.day.d.t === 0));
    console.log("Free roam, roof, alley, save isolation OK");
  }
} finally {
  await browser.close();
  await server.close();
}
