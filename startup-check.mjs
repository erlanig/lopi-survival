import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const live = process.argv.includes("--live");
const server = live
  ? null
  : await preview({ preview: { host: "127.0.0.1", port: 5279 } });
const url = live
  ? "https://lopi-survival.vercel.app/"
  : server.resolvedUrls.local[0];
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const fail of [true, false]) {
    const p = await b.newPage({
      viewport: { width: 900, height: 500 },
      hasTouch: fail,
    });
    p.setDefaultTimeout(45000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    let release,
      held = false;
    const gate = new Promise((resolve) => (release = resolve));
    await p.route(/\/rapier-[^/]+\.js$/, async (r) => {
      held = true;
      await gate;
      if (fail) await r.abort();
      else await r.continue();
    });
    await p.goto(url, { waitUntil: "domcontentloaded" });
    const click = (name) =>
      p.getByRole("button", { name, exact: true })[fail ? "tap" : "click"]();
    for (const name of ["Main online", "Kisah Lopi", "Pengaturan", "Panduan"]) {
      await click(name);
      await p.getByRole("heading", { name, exact: true }).waitFor();
      await click("Tutup");
    }
    assert(held);
    await click("Free Roam");
    await p.getByText("Menyiapkan permainan…").waitFor();
    await click("Kembali ke menu");
    await p.locator(".hero").click();
    await p.getByText("Menyiapkan permainan…").waitFor();
    release();
    if (fail) {
      await p.getByText("Game belum bisa dimuat").waitFor();
      await click("Kembali ke menu");
      await p.locator(".hero:enabled").waitFor();
    } else {
      await p.locator("canvas").waitFor();
      await p.locator(".skipDawn").click();
      await click("Jeda");
      await p.getByText("Jeda", { exact: true }).waitFor();
    }
    assert.deepEqual(errors, []);
    console.log(
      fail
        ? "Touch menus, cancellation, failed download and return passed"
        : "Menu actions during blocked download and automatic start passed",
    );
    await p.close();
  }
} finally {
  await b.close();
  await server?.close();
}
