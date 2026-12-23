import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5233 },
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
    p.setDefaultTimeout(46000);
    p.on("pageerror", (e) => console.log("pageerror", e.message));
    await p.goto(server.resolvedUrls.local[0]);
    await p.click(".hero");
    await p.click(".skipDawn");
    await p.evaluate(async () => {
      window.day = await import("/src/day.ts");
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

    const shot = async (name) => {
      if (process.env.CAPTURE)
        await p.screenshot({ path: name + touch + ".jpg" });
    };
    const wait = (n) => p.waitForFunction((n) => window.day.d.vet === n, n);
    const hit = async (text) => {
      const el = p.locator(".action").filter({ hasText: text });
      if (touch) await el.tap();
      else await el.click();
    };
    await p.keyboard.down("d");
    await p.waitForFunction(() => window.day.d.yaw < -0.55);
    await p.keyboard.up("d");
    assert(Math.abs((await pos())[1] - 8) < 0.04);
    await p.waitForTimeout(300);
    await p.click('[aria-label="Jurnal Melati"]');
    await p.getByText(/Ke dokter hewan/).click();
    await wait(1);
    await place(-1.55, 0, 0.43);
    await hit("selimut");
    await wait(2);
    await place(4.32, 0, 9.34);
    await hit("pintu belakang");
    await wait(3);
    await hit("bersama Melati");
    await wait(4);
    const before = await p.evaluate(() => window.day.profile.coins);
    await p.waitForTimeout(2100);
    await shot("road");
    await hit("Lewati");
    await wait(5);
    if (!touch) {
      await p.keyboard.press("Escape");
      await p.waitForFunction(() => window.day.ui.getState().mode === "pause");
      await p.evaluate(() => window.day.save());
      await p.reload();
      await p.click(".hero");
      await p.evaluate(async () => {
        window.day = await import("/src/day.ts");
      });
      await wait(5);
      await p.waitForSelector(".veil", { state: "hidden" });
    }
    await p.waitForTimeout(900);
    await shot("clinic");
    if (touch) await place(-2, 0, -1);
    else {
      await p.locator(".vetHint").click();
      assert((await pos())[2] > 0.45);
      await p.keyboard.down("w");
      await p.locator(".action").filter({ hasText: "Daftarkan" }).waitFor();
      await p.keyboard.up("w");
    }
    await hit("Daftarkan");
    await wait(6);
    await place(0, 0, -0.6);
    await wait(7);
    await place(2, 0, -1);
    await p.waitForTimeout(1100);
    await shot("exam");
    for (let i = 0; i < 3; i++) {
      await hit("Meong");
      await p.waitForFunction((n) => window.day.d.vetBeats === n, i + 1);
    }
    await wait(8);
    await place(0, 0, 2.6);
    await hit("Pulang");
    await wait(9);
    if (touch) await hit("Lewati");
    await wait(0);
    await p.waitForTimeout(500);
    assert.equal(await p.evaluate(() => window.day.profile.coins), before + 40);
    console.log("Round trip passed", touch, await pos());
    await p.close();
  }
} finally {
  await browser.close();
  await server.close();
}
