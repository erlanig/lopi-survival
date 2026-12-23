import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5247 },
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
    p.setDefaultTimeout(50000);
    p.on("pageerror", (e) => console.log("pageerror", e.message));
    await p.goto(server.resolvedUrls.local[0]);
    await p.click(".hero");
    await p.click(".skipDawn");
    await p.evaluate(async () => {
      window.day = await import("/src/day.ts");
      window.story = await import("/src/story.ts");
    });
    await p.waitForFunction(() => window.day.d.t > 0.1);
    const place = async (x, y, z) =>
      p.evaluate((a) => Object.assign(window.day.d, a), { x, y, z, yaw: 0 });

    for (let day = 1; day <= 10; day++) {
      await p.evaluate((n) => {
        Object.assign(window.day.d, {
          day: n,
          chapter: 0,
          storyAt: -99,
          doors: 0,
          t: 1,
        });
        window.day.set({ tick: performance.now() });
      }, day);
      await p.waitForTimeout(850);
      for (let i = 0; i < 4; i++) {
        const {
          action,
          place: [x, y, z],
        } = await p.evaluate(() => window.story.journal());
        console.log(day, action);
        await place(x, y, z);
        await p
          .locator(".action")
          .filter({ hasText: action })
          .click({ timeout: 19000 });
        await p.waitForFunction((n) => window.day.d.chapter === n, i + 1);
      }
      if (day === 8)
        assert.equal(await p.evaluate(() => window.day.d.doors & 8), 8);
    }
    console.log("All 40 story interactions OK");
  }
} finally {
  await browser.close();
  await server.close();
}
