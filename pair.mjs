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
  [0, 1].map((i) =>
    b.newPage({ hasTouch: !!i, viewport: { width: 1000, height: 610 } }),
  ),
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
    await c.waitForSelector(".match");
    await a.waitForSelector(".match");
    console.log("socket resumed");
  }
  const controls = await c.locator(".stick").boundingBox();
  assert(controls);
  const client = await c.context().newCDPSession(c);
  const finger = { x: controls.x + 56, y: controls.y + 56, id: 1 };
  await client.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [finger],
  });
  await client.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ ...finger, y: finger.y - 39 }],
  });
  await a.keyboard.down("ArrowUp");
  await c.waitForTimeout(780);
  await a.keyboard.up("ArrowUp");
  await client.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  if (!live) {
    const state = async (p) =>
      p.evaluate(async () => {
        const { net } = await import("/src/online.ts");
        return {
          turn: net.match.turn,
          mine: net.local,
          other: net.remote,
          props: net.match.objects,
          score: net.match.fallen,
        };
      });
    await a.waitForTimeout(750);
    const sa = await state(a),
      sc = await state(c);
    console.log("Walk", sa.mine.x, sc.mine.x);
    assert(sa.mine.x < 1.1 && sc.mine.x > -0.94);
    assert(Math.hypot(sc.other.x - sa.mine.x, sc.other.z - sa.mine.z) < 0.2);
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
      if (game === "Petak umpet")
        await a.locator('[aria-label="Ronde"]').selectOption("2");
      await c.waitForTimeout(400);
      await button(c, "Saya siap");
      await button(a, "Mulai berdua");
      await c.waitForSelector(".match");
      if (game !== "Petak umpet")
        await c.waitForSelector(".blind", { state: "detached" });
    }
    async function skip(time) {
      await a.evaluate(async (t) => {
        (await import("/src/online.ts")).net.match.time = t;
      }, time);
    }
    for (const p of [a, c])
      await p.evaluate(async () => {
        window.online = await import("/src/online.ts");
      });
    await replay("Petak umpet");
    await a.getByText("Tutup mata…").waitFor();
    await place(c, 2.94, 0, 1.67);
    await c.locator(".action").filter({ hasText: "Sembunyi" }).click();
    await c.waitForSelector(".action");
    await skip(60);
    await place(a, 2.94, 0, 0.41);
    await a.locator(".action").filter({ hasText: "Periksa kardus" }).click();
    await c.getByText("Tutup mata…").waitFor();
    assert.equal((await state(c)).turn, 1);
    await place(a, 5.65, 0, 11.31);
    for (const label of ["Buka bagasi", "Masuk bagasi"])
      await a.locator(".action").filter({ hasText: label }).click();
    await c.waitForFunction(() => window.online.net.remote.hide === 7);
    await skip(300.1);
    await place(c, 5.65, 0, 11.18);
    await c.locator(".action").filter({ hasText: "Periksa bagasi" }).click();
    await a.getByText("Main lagi").waitFor();
    await replay("Petak umpet");
    await place(c, 1.97, 0, 19.5);
    await c.locator(".action").filter({ hasText: "Panjat pohon" }).click();
    await a.waitForFunction(
      () =>
        window.online.net.remote.y >= 3.14 && window.online.net.remote.x < 1.29,
    );
    await c.waitForTimeout(450);
    await place(c, 0.77, 3.15, 20.05);
    await c.locator(".action").filter({ hasText: "Masuk kandang" }).click();
    await a.waitForFunction(() => window.online.net.remote.hide === 9);
    await a.waitForFunction(() => window.online.net.match.doors & 32);
    await c.waitForTimeout(1500);
    await c.locator(".alternate").filter({ hasText: "Tutup kandang" }).click();
    await a.waitForFunction(() => !(window.online.net.match.doors & 32));
    await skip(60.2);
    await place(a, 0.72, 3.15, 20.01);
    await a.locator(".action").filter({ hasText: "Periksa kandang" }).click();
    await c.waitForFunction(() => window.online.net.match.turn === 1);
    console.log("Birdhouse OK");
    await skip(480);
    await a.getByText("Main lagi").waitFor();
    await replay("Kejar-kejaran");
    await skip(3.5);
    await place(c, 1.15, 0, 1.05);
    await a.waitForTimeout(500);
    assert.equal((await state(c)).points[0], 1);
    await skip(120);
    await a.getByText("Main lagi").waitFor();
    for (const [game, time] of [
      ["Buru koin", 120],
      ["Reli rumah", 150],
      ["Rebut zona", 150],
      ["Kejar laser", 90],
      ["Dua sahabat", 180],
      ["Lampu merah", 100],
      ["Kurir kardus", 150],
      ["Raja halaman", 90],
      ["Bola taman", 120],
    ]) {
      await replay(game);
      await a.waitForSelector(".match");
      await a.waitForFunction(() => window.online.net.match.time > 0.12);
      if (game === "Buru koin") {
        await place(c, 6.89, 3, -3.43);
        await a.waitForFunction(() => window.online.net.match.points[1] > 0);
      }
      if (game === "Reli rumah") {
        await place(a, 1.97, 0, 3.23);
        await c.waitForFunction(() => window.online.net.match.points[0] > 0);
      }
      if (game === "Rebut zona") {
        await place(c, 0, 0, 1.23);
        await a.waitForFunction(() => window.online.net.match.points[1] > 0);
      }
      if (game === "Kejar laser") {
        await place(a, 2.55, 0, 9.48);
        await c.waitForFunction(
          () => window.online.net.match.points[0] > 0,
          {},
          { timeout: 10000 },
        );
      }
      if (game === "Dua sahabat") {
        await place(a, -1.55, 0, 0.43);
        await place(c, 1.95, 0, 3.25);
        await c.waitForFunction(() => window.online.net.match.points[0] === 1);
      }
      if (game === "Lampu merah") {
        await place(a, 1.95, 0, 3.25);
        await c.waitForFunction(() => window.online.net.match.points[0] > 0);
        await skip(7.2);
        await c.waitForSelector("[data-signal=stop]");
      }
      if (game === "Kurir kardus") {
        await a.locator(".alternate").filter({ hasText: "Bawa" }).click();
        await a.locator(".alternate").filter({ hasText: "Taruh" }).waitFor();
        await place(a, 1.95, 0, 3.25);
        await c.waitForFunction(() => window.online.net.match.points[0] > 0);
      }
      if (game === "Raja halaman") {
        await skip(4);
        await place(c, 2.32, 0, 8.55);
        await c.waitForFunction(() => window.online.net.match.seeker === 1);
      }
      console.log(game, "OK");
      if (game === "Bola taman") break;
      await skip(time);
      await a.getByText("Main lagi").waitFor();
    }
    console.log("Twelve modes started");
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
