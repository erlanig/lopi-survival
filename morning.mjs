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
  for (const touch of [false, true]) {
    const p = await browser.newPage({
      hasTouch: touch,
      isMobile: touch,
      viewport: touch
        ? { width: 844, height: 390 }
        : { width: 1220, height: 720 },
    });
    p.setDefaultTimeout(45000);
    p.on("pageerror", (e) => console.log("pageerror", e.message));
    await p.goto(server.resolvedUrls.local[0]);
    await p.click(".hero");
    const action = (name) =>
      p.locator(".action").filter({ hasText: name }).click();
    await p.evaluate(async () => (window.day = await import("/src/day.ts")));
    await p.waitForSelector(".action");
    if (process.env.CAPTURE)
      await p.screenshot({ path: "before" + touch + ".jpg" });
    await action("Naik kasur");
    await action("Tidur di dada");
    await p.waitForFunction(() => window.day.d.cuddled);
    if (process.env.CAPTURE)
      await p.screenshot({ path: "dawn" + touch + ".jpg" });
    assert.equal(await p.evaluate(() => window.day.profile.coins), 20);
    await action("Bangun bersama");
    await p.waitForFunction(() => !window.day.d.morning && window.day.d.t > 0);
    console.log("Morning OK", touch);
    await p.close();
  }
} finally {
  await browser.close();
  await server.close();
}
