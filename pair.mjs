import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
const live = process.argv.includes("--live");
const s = live
  ? null
  : await createServer({ server: { host: "127.0.0.1", port: 5196 } });
await s?.listen();
const url = live
  ? "https://lopi-survival.vercel.app/"
  : s.resolvedUrls.local[0];
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const [a, c] = await Promise.all(
  [0, 1].map(() => b.newPage({ viewport: { width: 1000, height: 610 } })),
);
for (const p of [a, c]) {
  p.setDefaultTimeout(26000);
  await p.addInitScript((direct) => {
    const Original = window.WebSocket;
    if (!direct)
      Object.defineProperty(window, "RTCPeerConnection", { value: undefined });
    window.WebSocket = class extends Original {
      constructor(url, protocols) {
        const isRoom = new URL(url).pathname === "/api/room";
        if (isRoom && direct) throw Error("test blocked relay");
        super(url, protocols);
        if (isRoom) window.roomSocket = this;
      }
    };
  }, process.argv.includes("--direct"));
  p.on("pageerror", (e) => console.log("err", e.message));
  p.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning")
      console.log(m.text().slice(0, 250));
  });
}
const button = (page, name) =>
  page.getByRole("button", { name, exact: true }).click();
try {
  await a.goto(url);
  await button(a, "Main online");
  await button(a, "Buat room");
  const code = await a.locator(".invite strong").innerText();
  console.log("code ready");
  await a.locator(".players button").last().click();
  await button(a, "Usil bareng");
  await c.goto(url + "?room=" + code);
  await button(c, "Gabung");
  await button(c, "Saya siap");
  const route = process.argv.includes("--direct") ? "langsung" : "server";
  await a.waitForSelector('[data-route="' + route + '"]');
  await c.waitForSelector('[data-route="' + route + '"]');
  console.log("client ready", route);
  if (process.env.CAPTURE) await a.screenshot({ path: "lobby.jpg" });
  await button(a, "Mulai berdua");
  for (const p of [a, c]) {
    await p.waitForSelector(".match");
    await p.waitForSelector(".blind", { state: "detached" });
    console.log(await p.locator(".match").innerText());
  }
  if (route === "server") {
    await c.evaluate(() => window.roomSocket.close());
    await a.getByText("Menyambung kembali…").waitFor();
    await button(c, "Lanjutkan");
    await a.waitForSelector(".match");
    console.log("socket resumed");
  }
  await c.keyboard.down("w");
  await c.waitForTimeout(750);
  await c.keyboard.up("w");
  if (!live) {
    const state = async (p) =>
      p.evaluate(async () => {
        const { net } = await import("/src/online.ts");
        return {
          mine: net.local,
          other: net.remote,
          props: net.match.objects,
          score: net.match.fallen,
        };
      });
    await a.waitForTimeout(750);
    const sa = await state(a),
      sc = await state(c);
    console.log(
      "distance",
      Math.hypot(sa.other.x - sc.mine.x, sa.other.z - sc.mine.z),
    );
    assert(Math.hypot(sa.other.x - sc.mine.x, sa.other.z - sc.mine.z) < 0.2);
    await c.evaluate(async () => {
      const { d } = await import("/src/day.ts");
      Object.assign(d, { x: -0.78, y: 0.75, z: -3.05, yaw: Math.PI / 2 });
    });
    await c.keyboard.down("w");
    await c.waitForTimeout(600);
    await c.keyboard.up("w");
    await a.waitForTimeout(1400);
    console.log("glass", (await state(a)).props[0], (await state(c)).score);
    assert((await state(c)).score.includes("gelas"));
  }
  if (!live) {
    async function place(page, x, y, z) {
      await page.evaluate(
        async ([x, y, z]) => {
          const { d } = await import("/src/day.ts");
          Object.assign(d, { x, y, z });
        },
        [x, y, z],
      );
      await page.waitForTimeout(400);
    }
    async function state(page) {
      return page.evaluate(
        async () => (await import("/src/online.ts")).net.match,
      );
    }
    for (const [x, y, z, id] of [
      [2.83, 0.75, -3.75, "pulpen"],
      [-3.5, 0.78, 1.9, "tisu"],
    ]) {
      await place(a, x, y, z);
      await a.keyboard.press("e");
      await a.waitForTimeout(2200);
      console.log(id, (await state(a)).fallen);
      assert((await state(c)).fallen.includes(id));
    }
    await place(a, 1.85, 0, 3.03);
    await a.keyboard.press("f");
    await c.getByText("Misi berhasil!").waitFor();
    async function replay(game) {
      await button(a, "Main lagi");
      await button(a, game);
      await c.waitForTimeout(400);
      await button(c, "Saya siap");
      await button(a, "Mulai berdua");
      await c.waitForSelector(".match");
      await c.waitForSelector(".blind", { state: "detached" });
    }
    async function skip(time) {
      await a.evaluate(async (t) => {
        (await import("/src/online.ts")).net.match.time = t;
      }, time);
    }
    await replay("Petak umpet");
    await a.getByText("Tutup mata…").waitFor();
    await place(c, 2.94, 0, 1.67);
    await c.locator(".action").filter({ hasText: "Sembunyi" }).click();
    await c.waitForSelector(".action");
    await skip(15);
    await place(a, 2.94, 0, 0.41);
    await a.locator(".action").filter({ hasText: "Periksa kardus" }).click();
    await c.getByText("Tutup mata…").waitFor();
    assert.equal((await state(c)).turn, 1);
    await skip(149.95);
    await a.getByText("Main lagi").waitFor();
    await replay("Kejar-kejaran");
    await skip(3.5);
    await place(c, 1.15, 0, 1.05);
    await a.waitForTimeout(500);
    assert.equal((await state(c)).points[0], 1);
    console.log("All three modes passed");
  }
  if (process.env.CAPTURE) await a.screenshot({ path: "multiplayer.jpg" });
  await button(a, "Jeda");
  await c.waitForSelector(".veil");
  await button(c, "Lanjutkan");
  await a.waitForSelector(".match");
  await button(a, "Jeda");
  await button(a, "Keluar room");
  await c.waitForSelector(".room .error");
  console.log("room passed");
} finally {
  for (const p of [a, c])
    console.log((await p.locator("body").innerText()).slice(0, 310));
  await b.close();
  await s?.close();
}
