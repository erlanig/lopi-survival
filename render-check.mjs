import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { join } from "node:path";
const live = process.argv.includes("--live");
const server = live
  ? null
  : await createServer({ server: { host: "127.0.0.1", port: 5266 } });
await server?.listen();
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 920, height: 540 } });
p.setDefaultTimeout(60000);
const errors = [];
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message.slice(0, 450));
});
p.on("console", (m) => {
  if (
    m.type() === "error" ||
    /GL_INVALID|GL_ERROR|shader error/i.test(m.text())
  ) {
    if (!errors.length) console.log(m.text().slice(0, 1400));
    errors.push(m.text().slice(0, 120));
  }
});
try {
  await p.goto(
    live ? "https://lopi-survival.vercel.app/" : server.resolvedUrls.local[0],
  );
  await p.click(".hero");
  await p.click(".skipDawn");
  await p.waitForSelector("canvas");
  await p.waitForTimeout(2600);
  async function snap(name) {
    await p.waitForTimeout(1100);
    await p.screenshot({
      path: join(tmpdir(), "lopi-render-" + name + ".png"),
      timeout: 55000,
    });
    console.log(name, errors.length);
  }
  await snap("home");
  await p.click('[aria-label="Jeda"]');
  await p.getByRole("button", { name: "Pengaturan" }).first().click();
  await p.getByLabel(/Blur latar/).check();
  await p.getByLabel("Sudut kamera").press("ArrowRight");
  await p.click('[aria-label="Tutup"]');
  if (
    await p.getByRole("button", { name: "Lanjutkan", exact: true }).isVisible()
  )
    await p.getByRole("button", { name: "Lanjutkan", exact: true }).click();
  await snap("focus");
  if (!live) {
    await p.evaluate(async () => {
      window.day = await import("/src/day.ts");
      Object.assign(day.d, { x: -3.55, y: 0, z: 16.1, yaw: Math.PI });
      day.stick.pitch = 0.34;
      day.profile.graphics = 3;
    });
    await snap("pond");
    await p.evaluate(() => {
      day.profile.dof = false;
      day.stick.pitch = 0.08;
      Object.assign(day.d, { x: -1.5, y: 0, z: 19, yaw: 1.1 });
    });
    await snap("sky");
    await p.evaluate(() => (day.profile.graphics = 0));
    await snap("low");
  }
  assert.deepEqual(errors.slice(0, 3), []);
} catch (e) {
  console.log((await p.locator("body").innerText()).slice(-380));
  throw e;
} finally {
  await b.close();
  await server?.close();
}
