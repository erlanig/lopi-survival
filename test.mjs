import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5190 },
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const errors = [];
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch
        ? { width: 844, height: 390 }
        : { width: 1280, height: 720 },
      hasTouch: touch,
      isMobile: touch,
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.click(".hero");
    await page.click(".skipDawn");
    await page.waitForSelector("canvas");
    await page.waitForFunction(
      async () => (await import("/src/day.ts")).d.t > 0.15,
    );
    if (touch) {
      await page.tap('[aria-label="Lompat"]');
      await page.waitForFunction(
        async () => (await import("/src/day.ts")).d.y > 0.54,
      );
      await page.tap('[aria-label="Jeda"]');
      await page.waitForSelector("article");
      await page.close();
      continue;
    }
    await page.keyboard.press("e");
    await page.waitForFunction(
      async () => (await import("/src/day.ts")).d.sleep > 0,
    );
    await page.mouse.move(610, 380);
    await page.mouse.down();
    await page.mouse.move(1040, 500, { steps: 6 });
    await page.mouse.up();
    await page.keyboard.press("e");
    await page.waitForFunction(
      async () => !(await import("/src/day.ts")).d.sleep,
    );
    await page.evaluate(async () => (await import("/src/day.ts")).sofa());
    await page.keyboard.down("w");
    await page.waitForFunction(
      async () => (await import("/src/day.ts")).d.z < -0.8,
    );
    await page.keyboard.up("w");
    await page.keyboard.press("Escape");
    await page.waitForSelector("article");
    const state = () =>
      page.evaluate(async () => (await import("/src/day.ts")).d);
    const t = (await state()).t;
    await page.waitForTimeout(300);
    assert.equal((await state()).t, t);
    await page.reload();
    await page.getByText("Lanjutkan", { exact: true }).click();
    await page.waitForFunction(
      async () => (await import("/src/day.ts")).d.z < -0.8,
    );
    for (const [x, y, z, action] of [
      [-2.91, 0, -4, "Makan"],
      [-2.02, 0, -4, "Minum"],
      [2.34, 0.75, -3.86, "Ketik"],
      [2.34, 0.75, -3.86, "Ketik"],
      [2.34, 0.75, -3.86, "Ketik"],
      [2.24, 0, -3.05, "Ambil"],
    ]) {
      await page.evaluate(
        async ([x, y, z]) =>
          Object.assign((await import("/src/day.ts")).d, { x, y, z, t: 245 }),
        [x, y, z],
      );
      await page.waitForFunction(
        (a) => document.querySelector(".action")?.textContent.includes(a),
        action,
      );
      await page.keyboard.press("e");
      await page.waitForFunction(
        async () => !(await import("/src/day.ts")).keys.has("KeyE"),
      );
    }
    const before = await state();
    assert.equal(before.keys, 3);
    assert.equal(before.mouse, 1);
    assert.ok(before.food > 0 && before.water > 0);
    await page.evaluate(async () => {
      const { d } = await import("/src/day.ts");
      Object.assign(d, { x: -0.4, y: 0, z: 1.35, t: 260 });
    });
    await page.waitForSelector(".choices");
    await page.keyboard.press("e");
    await page.waitForFunction(
      async () => (await import("/src/day.ts")).d.friend === "Main bareng",
    );
    await page.evaluate(async () => {
      const { d } = await import("/src/day.ts");
      d.t += 7;
    });
    await page.waitForSelector(".choices");
    await page.keyboard.press("g");
    await page.waitForFunction(
      async () => (await import("/src/day.ts")).d.reaction === "Usil",
    );
    assert.equal((await state()).pranks, 5);
    await page.evaluate(async () => {
      const { d } = await import("/src/day.ts");
      Object.assign(d, { t: 466, x: 1.95, z: 3.19 });
    });
    await page.locator(".action").filter({ hasText: "Sambut" }).waitFor();
    await page.keyboard.press("e");
    await page.locator(".action").filter({ hasText: "Gigit pelan" }).waitFor();
    assert.equal((await state()).greeted, true);
    const reward = await page.evaluate(async () => {
      const s = await import("/src/day.ts");
      Object.assign(s.d, { x: 0, z: 1.3 });
      while (s.d.t < 480) s.advance(1 / 60, false, 10, 10);
      await s.save();
      return s.d.reward;
    });
    assert.equal(reward, 95);
    const picked = (await state()).found.length;
    assert(picked > 0);
    await page.getByText("Lihat rekap").click();
    await page.waitForSelector("article");
    await page.reload();
    await page.waitForSelector(".hero:enabled");
    assert.equal(
      await page.evaluate(
        async () => (await import("/src/day.ts")).profile.coins,
      ),
      95 + 5 * picked,
    );
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("Desktop, save, missions, rewards and touch controls passed.");
} finally {
  await browser.close();
  await server.close();
}
