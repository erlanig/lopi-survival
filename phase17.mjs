import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { join } from "node:path";
const s = await createServer({ server: { host: "127.0.0.1", port: 5244 } });
await s.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 900, height: 505 } });
const errors = [];
p.on("pageerror", (e) => {
  console.log(e.message);
  errors.push(e.message);
});
p.on("console", (m) => {
  if (m.type() === "error") {
    console.log(m.text().slice(-310));
    errors.push(m.text());
  }
});
p.setDefaultTimeout(25000);
const btn = (name) => p.getByRole("button", { name, exact: true }).click();
const snap = async (name) => {
  if (process.env.CAPTURE)
    await p.screenshot({ path: join(tmpdir(), "phase17-" + name + ".jpg") });
};
try {
  await p.goto(s.resolvedUrls.local[0]);
  await btn("Pengaturan");
  await p.getByLabel("Grafis", { exact: true }).selectOption("1");
  await btn("Tutup");
  assert.equal(await p.locator(".warn").count(), 0);
  await p.reload();
  await btn("Pengaturan");
  assert.equal(await p.getByLabel("Grafis", { exact: true }).inputValue(), "1");
  await btn("Tutup");
  await p.click(".hero:enabled");
  await p.click(".skipDawn");
  await p.evaluate(async () => {
    window.day = await import("/src/day.ts");
  });
  await p.waitForFunction(() => day.d.t > 0.6);
  await snap("start");
  for (const level of [0, 1, 3, 2]) {
    await p.keyboard.press("Escape");
    await btn("Pengaturan");
    await p.getByLabel("Grafis", { exact: true }).selectOption(String(level));
    await btn("Tutup");
    await btn("Lanjutkan");
    await p.waitForTimeout(650);
    assert.equal(await p.evaluate(() => day.profile.graphics), level);
  }
  console.log("All presets");
  await p.evaluate(() =>
    Object.assign(day.d, { x: -0.79, y: 0.75, z: -3.05, yaw: Math.PI / 2 }),
  );
  await p.waitForFunction(() => day.ui.getState().prompt === "gelas");
  await p.keyboard.press("e");
  await p.waitForFunction(() => day.d.fallen.includes("gelas"));
  await p.waitForTimeout(1700);
  const glass = await p.evaluate(() => day.d.objects[0]);
  console.log("Glass", glass);
  assert.equal(glass[7], 2);
  await p.evaluate(() => day.save());
  await p.reload();
  await btn("Lanjutkan");
  await p.evaluate(async () => {
    window.day = await import("/src/day.ts");
  });
  await p.waitForFunction(() => day.ui.getState().ready);
  assert.equal(await p.evaluate(() => day.d.objects[0][7]), 2);
  assert.equal(await p.evaluate(() => day.profile.graphics), 2);
  const values = await p.evaluate(async () => {
    const { kitten } = await import("/src/model.ts");
    const T = await import("/node_modules/.vite/deps/three.js");
    const root = new T.Scene(),
      k = kitten(root);
    const fur = [];
    k.root.traverse((o) => {
      if (o.isSkinnedMesh) fur.push(o);
    });
    const run = (rain, night) => {
      k.root.userData.raining = rain;
      k.root.userData.darkness = night;
      for (let j = 0; j < 120; j++)
        k.animate(j / 30, 1.65, 1 / 30, false, "", false);
      let eye = 0;
      k.root.traverse((o) => {
        if (o.material?.color.getHexString() === "180f0b") eye = o.scale.x;
      });
      return [
        fur[1].morphTargetInfluences[0],
        eye,
        fur[0].skeleton.bones.length,
      ];
    };
    return [run(false, 0), run(true, 1), run(false, 0.5)];
  });
  console.log("Coat, eye radius, bones", values);
  assert(
    values[1][0] > 0.9 &&
      values[2][0] < values[1][0] &&
      values[0][1] < values[1][1] &&
      values[0][2] === 3,
  );
  await p.evaluate(() =>
    Object.assign(day.d, { x: 2, z: 8, y: 0, yaw: Math.PI, t: 380 }),
  );
  await p.waitForTimeout(4100);
  await snap("rain");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await s.close();
}
