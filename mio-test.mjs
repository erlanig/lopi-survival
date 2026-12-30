import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { join } from "node:path";
import { tmpdir } from "node:os";
const live = process.argv.includes("--live");
const server = live
  ? null
  : await createServer({ server: { host: "127.0.0.1", port: 5288 } });
await server?.listen();
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({
    hasTouch: true,
    viewport: { width: 920, height: 500 },
  });
  p.setDefaultTimeout(55000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 200));
  });
  await p.goto(
    live
      ? "https://lopi-survival.vercel.app/?ride=1"
      : server.resolvedUrls.local[0],
  );
  const info = await p.evaluate(async () => {
    const manifest = await (
      await fetch(document.querySelector("link[rel=manifest]").href)
    ).json();
    const sizes = [];
    for (const src of [
      ...manifest.icons.map((i) => i.src),
      document.querySelector("link[rel=apple-touch-icon]").href,
    ]) {
      const img = new Image();
      img.src = src;
      await img.decode();
      sizes.push(img.width);
    }
    return [manifest.display, ...sizes];
  });
  assert.deepEqual(info, ["standalone", 192, 512, 512, 180]);
  console.log("Manifest icons", info);
  await p.locator(".roam").tap();
  await p.locator(".skipDawn").tap();
  await p.getByLabel("Peta rumah", { exact: true }).tap();
  await p.getByText("Kembali bermain", { exact: true }).tap();
  await p.getByLabel("Misi", { exact: true }).tap();
  await p.getByText("Naik Mio", { exact: true }).tap();
  const snap = async (name) => {
    await p.waitForTimeout(850);
    await p.screenshot({ path: join(tmpdir(), "mio-" + name + ".png") });
    console.log(name);
  };
  await p.locator(".ride").waitFor();
  await snap("cimahi");
  const touch = await p.context().newCDPSession(p);
  const points = await Promise.all(
    [".gas", ".right"].map(async (selector) => {
      const b = await p.locator(selector).boundingBox();
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    }),
  );
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: points,
  });
  await p.waitForFunction(
    () => Number(document.querySelector(".speed b").textContent) > 3,
  );
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await p.keyboard.down("s");
  await p.waitForFunction(
    () => document.querySelector(".speed b").textContent === "0",
  );
  await p.keyboard.up("s");
  await p.keyboard.down("w");
  await p.waitForFunction(
    () => Number(document.querySelector(".speed b").textContent) > 1,
  );
  await p.keyboard.up("w");
  await p.getByLabel("Jeda perjalanan").tap();
  await p.getByText("Lanjut menyetir").tap();
  await p.getByText("Turun & jalan").tap();
  await p.getByText(/Via Braga/).tap();
  await p.getByLabel("Maju").waitFor();
  await p.keyboard.down("w");
  await p.waitForFunction(
    () => +document.querySelector(".speed b").innerText >= 4,
  );
  await p.keyboard.up("w");
  await snap("walk");
  await p.getByLabel("Buka peta").tap();
  await snap("map");
  await p.getByText("Tutup peta").tap();
  await p.getByText("Naik Mio", { exact: true }).tap();
  if (!live) {
    await p.evaluate(async () => {
      window.day = await import("/src/day.ts");
      window.m = await import("/src/mio.ts");
      day.d.mio.speed = 0;
    });
    await p.evaluate(() => {
      day.profile.dof = true;
      day.d.mio.distance = 23;
    });
    await snap("reflect");
    await p.evaluate(() => {
      day.profile.dof = false;
      day.d.mio.distance = 526;
    });
    await snap("braga");
    await p.evaluate(() => (day.d.t = 1230));
    await snap("rain");
    await p.evaluate(() => (day.d.t = 60));
    await p.evaluate(() => (day.d.mio.distance = 610));
    await snap("bandung");
    const results = await p.evaluate(() => {
      const r = day.d.mio;
      const lateral = r.old;
      Object.assign(r, m.newRide());
      day.keys.add("KeyW");
      for (let i = 0; i < 5000; i++) m.advanceRide(1 / 60);
      const result = [lateral, r.done, r.stars, r.distance];
      Object.assign(r, m.newRide());
      return result;
    });
    console.log("Steering, arrival, stars, distance", results);
    assert(results[0] && results[1] && results[2] === 4);
    for (const [name, d] of [
      ["shops", 87],
      ["bridge", 362],
      ["sate", -1],
    ]) {
      await p.evaluate((x) => {
        day.d.mio.distance = x > 0 ? x : m.lengthM;
      }, d);
      await snap(name);
    }
    await p.getByText("Pulang ke rumah").tap();
    await p.getByLabel("Misi", { exact: true }).waitFor();
  }
  assert.deepEqual(errors, []);
  console.log("Mio OK");
} finally {
  await b.close();
  await server?.close();
}
