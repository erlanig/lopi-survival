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
  p.setDefaultTimeout(55000);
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

  await a.locator(".modes").getByText("Free Roam").click();
  await c.goto(url + "?room=" + code);
  await button(c, "Gabung");
  await button(c, "Saya siap");
  await button(a, "Mulai berdua");
  for (const p of [a, c])
    await p.evaluate(async () => {
      window.online = await import("/src/online.ts");
      window.day = await import("/src/day.ts");
    });
  const place = (p, x, y, z) =>
    p.evaluate((o) => Object.assign(window.day.d, o), { x, y, z });
  for (const i of process.argv.includes("--family")
    ? [12, 25]
    : Array.from({ length: 14 }, (_, i) => i + 12)) {
    if (i !== 12) {
      await button(a, "Jeda");
      await a.selectOption("select", String(i));
    }
    for (const p of [a, c])
      await p.waitForFunction(
        (i) =>
          window.online.net.started &&
          window.online.net.game === i &&
          window.online.net.match.time > 0.12,
        i,
      );
    console.log("Playing", i);
    if (i === 12) {
      await c.evaluate(() =>
        Object.assign(window.day.d, {
          x: 0.68,
          y: 4.48,
          z: -4.52,
          yaw: Math.PI / 2,
        }),
      );
      await a.waitForFunction(() => window.online.net.remote.y > 4.4);
      await c.locator(".action").filter({ hasText: "Senggol vas 6" }).click();
      for (const p of [a, c])
        await p.waitForFunction(
          () => window.online.net.match.objects.at(-1)?.[7] === 2,
        );
      console.log("Vase sync OK");
      await place(c, 0.69, 0, 1.94);
      await place(a, 1.22, 0, 2.32);
      for (const p of [c, a]) {
        await p
          .locator(".action")
          .filter({ hasText: "Minta digendong" })
          .click();
        await p.waitForFunction(() => window.day.d.carried);
        const q = p === c ? a : c;
        await q.waitForFunction(
          () =>
            window.online.net.match.extra.held === 1 - window.online.net.slot &&
            !window.day.d.carried,
        );
        await p.waitForTimeout(950);
        if (process.env.CAPTURE)
          await p.screenshot({
            path: p === c ? "online-lopi.jpg" : "online-iwing.jpg",
          });
        await p.locator(".action").filter({ hasText: "Turun dari" }).click();
        await p.waitForFunction(() => !window.day.d.carried);
      }
      console.log("Lan takes turns OK");
      await a.evaluate(() => (window.online.net.match.time = 900));
      await c.waitForFunction(() => window.online.net.match.time > 900);
    }
    if (i === 13) {
      for (let j = 0; j < 4; j++) {
        const p = j % 2 ? c : a;
        await p.evaluate(async (j) => {
          const { route } = await import("/src/episodes.ts");
          const [x, y, z] = route(1, j);
          Object.assign(window.day.d, { x, y, z });
        }, j);
        await c.waitForFunction(
          (j) => window.online.net.match.extra.stage === j + 1,
          j,
        );
      }
      await a.waitForSelector("select");
      await a.selectOption("select", "12");
      await c.waitForFunction(
        () => window.online.net.game === 12 && window.online.net.started,
      );
    }
    if (i === 25) {
      await place(a, -3.12, 0, 22.51);
      await place(c, -0.38, 3, -2.15);
      await c.waitForFunction(() =>
        window.online.net.match.extra.carrying.every(Boolean),
      );
      await place(a, 0.32, 0, 2.18);
      await place(c, 1.1, 0, 2.18);
      await c.waitForFunction(() => window.online.net.match.extra.stage === 2);
      await place(a, 1.68, 0, 3.18);
      await place(c, 2.19, 0, 3.18);
      await a.waitForFunction(() => window.online.net.remote.z > 3);
      await Promise.all([
        a.keyboard.press("f"),
        c.locator('[aria-label="Meong"]').click(),
      ]);
      if (process.env.CAPTURE) {
        await a.waitForFunction(
          () =>
            window.online.net.match.extra.celebration > 0 &&
            window.online.net.match.time -
              window.online.net.match.extra.celebration >
              2.1,
        );
        await a.screenshot({ path: "surprise.jpg" });
      }
      for (const p of [a, c]) await p.getByText("Misi berhasil!").waitFor();
      console.log("Surprise win OK");
    }
    if (i === 15) {
      await c.locator(".action").filter({ hasText: "Ganti wujud" }).click();
      await a.waitForFunction(() => window.online.net.remote.disguise === 1);
    }
  }
  console.log("All adventures started");
} finally {
  for (const p of [a, c])
    console.log((await p.locator("body").innerText()).slice(0, 180));
  await b.close();
  await s?.close();
}
