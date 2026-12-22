import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5252 },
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
    const place = (x, y, z, yaw = 0) =>
      p.evaluate((o) => Object.assign(window.day.d, o), { x, y, z, yaw });
    const snap = async (name) => {
      if (process.env.CAPTURE)
        await p.screenshot({ path: name + (touch ? "-mobile" : "") + ".jpg" });
    };
    const advance = async (secs) => {
      const t = await p.evaluate(() => window.day.d.t);
      await p.waitForFunction((end) => window.day.d.t > end, t + secs);
    };
    const log = async () =>
      console.log(
        await p.evaluate(() => {
          const { x, y, z, t, pranks, objects } = window.day.d;
          return [
            x,
            y,
            z,
            t,
            pranks,
            window.day.ui.getState().prompt,
            objects
              .slice(-6)
              .map((a) => [...a.slice(0, 3), a[7]].map((x) => +x.toFixed(2))),
          ];
        }),
      );
    try {
      await action("Naik kasur");
      await p.waitForFunction(
        () => !window.day.d.snuggle && window.day.d.y > 3.5,
      );
      await place(-2.1, 3.62, -1.32);
      await action("Gigit");
      await p.waitForFunction(() => window.day.d.pranks === 5);
      await snap("gigit");
      await p.click(".skipDawn");
      await advance(0.55);
      await place(-1.83, 3.62, -1.39, -0.85);
      await advance(3.6);
      await snap("rak");
      await place(-0.69, 3, -2.21, -Math.PI / 2);
      await advance(0.4);
      await p.keyboard.press("Space", { delay: 240 });
      await advance(1);
      assert.equal(await p.evaluate(() => window.day.d.y), 3.46);
      await place(0.67, 3.46, -1.98, Math.PI / 2);
      await advance(0.4);
      await log();
      await action("Senggol vas 1");
      await advance(1.6);
      await log();
      await place(0.68, 4.48, -4.52, Math.PI / 2);
      await action("Senggol vas 6");
      await advance(1.6);
      await log();
      await place(-0.57, 3, -2.74, Math.PI / 2);
      await advance(0.6);
      await snap("pecah");
      await p.click('[aria-label="Jurnal Melati"]');
      await p.getByText("Undang Lan sekarang").click();
      await place(0.69, 0, 1.97, Math.PI);
      await advance(4.3);
      await log();
      await snap("lan");
      await action("Minta digendong");
      await advance(3.6);
      await snap("gendong");
      await action("Turun dari");
      await advance(0.8);
      await action("Minta digendong");
      await advance(1);
      assert.equal(await p.evaluate(() => window.day.d.cuddles), 2);
      await p.keyboard.down("w");
      await advance(0.3);
      await p.keyboard.up("w");
      assert.equal(await p.evaluate(() => window.day.d.z), 1.97);
      await action("Turun dari");
      await p.evaluate(() => (window.day.d.t = 452));
      await place(2.34, 0, 2.84);
      await action("Gigit");
      await advance(0.4);
      await log();
      assert.deepEqual(
        await p.evaluate(() => [
          window.day.d.objects.at(-6)[7],
          window.day.d.objects.at(-1)[7],
          window.day.d.pranks,
        ]),
        [1, 2, 30],
      );
    } catch (e) {
      await log();
      await snap("problem");
      throw e;
    }
    console.log("Family OK", touch);
    await p.close();
  }
} finally {
  await browser.close();
  await server.close();
}
