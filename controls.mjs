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
    const pos = () =>
      p.evaluate(() => {
        const { x, z, yaw } = window.day.d;
        return [x, z, yaw];
      });
    await place(1.97, 0, 8);
    if (touch) {
      const client = await p.context().newCDPSession(p);
      const r = await p.locator(".stick").boundingBox(),
        mid = { x: r.x + r.width / 2, y: r.y + r.height / 2, id: 1 };
      const send = (type, touchPoints) =>
        client.send("Input.dispatchTouchEvent", { type, touchPoints });
      await send("touchStart", [mid]);
      await send("touchMove", [{ ...mid, x: mid.x + 3 }]);
      await p.waitForTimeout(260);
      assert.equal((await pos())[0], 1.97);
      await send("touchMove", [{ ...mid, x: mid.x + 39 }]);
      await p.waitForFunction(() => window.day.d.x > 2.21);
      await send("touchCancel", []);
    } else {
      await p.keyboard.down("w");
      await p.keyboard.down("ArrowRight");
      await p.waitForFunction(
        () => window.day.d.x > 2.08 && window.day.d.yaw < -0.4,
      );
      await p.keyboard.up("ArrowRight");
      await p.keyboard.up("w");
    }
    await p.waitForTimeout(220);
    const stopped = await pos();
    await p.waitForTimeout(450);
    assert.deepEqual(await pos(), stopped);
    console.log("Stop and turn OK", touch, stopped);
    await p.evaluate((n) => (window.day.d.day = n), touch ? 2 : 1);
    for (let i = 0; i < 4; i++) {
      const {
        place: [x, y, z],
        action,
      } = await p.evaluate(() => window.story.journal());
      await place(x, y, z);
      await p.locator(".action").filter({ hasText: action }).click();
      await p.waitForFunction((n) => window.day.d.chapter === n, i + 1);
    }
    console.log(
      "Story complete",
      await p.evaluate(() => window.story.endingLine()),
    );
    await p.evaluate(() =>
      Object.assign(window.day.d, {
        x: 1.97,
        y: 0,
        z: 6.49,
        t: 375,
        yaw: Math.PI,
      }),
    );
    await p.waitForTimeout(900);
    if (process.env.CAPTURE)
      await p.screenshot({ path: touch ? "phone.jpg" : "rain.jpg" });
    await p.close();
  }
} finally {
  await browser.close();
  await server.close();
}
