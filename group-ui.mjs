import { chromium } from "playwright-core";
import { createServer } from "vite";
import { WebSocket } from "ws";
import assert from "node:assert/strict";
const live = process.argv.includes("--live");
const server = live
  ? null
  : await createServer({ server: { host: "127.0.0.1", port: 5245 } });
await server?.listen();
const origin = live
  ? "https://lopi-survival.vercel.app"
  : new URL(server.resolvedUrls.local[0]).origin;
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
});
p.setDefaultTimeout(live ? 120000 : 45000);
const errors = [];
p.on("pageerror", (e) => {
  console.error(e.message);
  errors.push(e.message);
});
const press = (name) => p.getByRole("button", { name, exact: true }).tap();
const clients = [];
let sharedFrame;
let closing = false;
const keepalive = setInterval(() => {
  for (const ws of clients)
    if (ws.readyState === 1) ws.send(JSON.stringify({ type: "ping" }));
}, 4000);
try {
  await p.goto(origin);
  await press("Main online");
  await p.getByText(/Jelajah grup ·/).click();
  await press("Buat grup");
  const hud = p.locator(".groupButton");
  await hud.waitFor();
  const code = (await hud.innerText()).slice(0, 7);

  function join(attempt = 0) {
    if (closing) return;
    const ws = new WebSocket(origin.replace(/^http/, "ws") + "/api/room", {
      origin,
    });
    clients.push(ws);
    ws.on("error", (err) => console.log(err.message));
    ws.on("close", (code) => {
      if (closing) return;
      console.log("Guest closed", code);
      if ([4004, 1006, 1013].includes(code) && attempt < 6)
        setTimeout(() => join(attempt + 1), 300 * (attempt + 1));
    });
    ws.on("open", () =>
      ws.send(JSON.stringify({ code, group: true, host: false })),
    );
    let voted = 0;
    ws.on("message", (msg) => {
      const { round: r, event, frame } = JSON.parse(msg);
      if (event === "world") sharedFrame = frame;
      const key = r?.id + "-" + r?.hideTime;
      if (r?.phase === "vote" && voted !== key) {
        voted = key;
        ws.send(JSON.stringify({ type: "ready", id: r.id, ready: true }));
      }
    });
  }
  for (let i = 0; i < 3; i++) join();
  await hud.filter({ hasText: "4/4" }).waitFor();
  await press("Permainan grup");
  await press("Buket untuk Melati");
  await press("Saya siap");
  await hud.filter({ hasText: "Bunga ·" }).waitFor();
  console.log("Touch vote and shared mission started");
  if (!live) {
    await p.evaluate(async () => {
      window.party = (await import("/src/party.ts")).group;
      window.gameDay = await import("/src/day.ts");
    });
    const pos = await p.evaluate(
      () => window.party.getState().round.flowers[1],
    );
    await p.evaluate(
      ([x, y, z]) => Object.assign(window.gameDay.d, { x, y, z }),
      pos,
    );
    await hud.filter({ hasText: "Bawa ke sofa" }).waitFor();
    console.log("Browser pickup OK");
  }
  await p.screenshot({ path: process.env.TEMP + "/lopi-group-preview.png" });
  await press("Permainan grup");
  await p.getByText(/Akhiri ronde/).tap();
  await press("Rebut Mahkota");
  await press("Saya siap");
  await hud.filter({ hasText: "Ambil di pintu taman" }).waitFor();
  await press("Permainan grup");
  assert.equal(sharedFrame?.objects.length, 16);
  assert.equal(sharedFrame.velocity.length, 16);
  const rounds = {
    "Polisi dan Pencuri": "Polisi",
    "Jangan Bangunkan Melati": "Suara",
    "Lantai Adalah Lava": "Aman",
    "Sembunyi dari Lan": "Ke halaman",
    "Perang Bantal": "Senggol",
    "Misi Kabur": "Pelat taman",
    "Raja Kardus": "Karpet",
    Manekin: "Jalan",
  };
  for (const name of [
    ...Object.keys(rounds),
    "Foto Keluarga",
    "Rebut Zona 2 vs 2",
    "Kejar Estafet",
    "Petak Umpet Pro",
  ]) {
    await p.getByText(/Akhiri ronde/).tap();
    await press(name);
    if (name === "Petak Umpet Pro")
      await p.getByLabel("Waktu sembunyi").selectOption("20000");
    await press("Saya siap");
    if (name === "Petak Umpet Pro") {
      await p.locator(".blind h2").waitFor();
      await press("Menu grup");
    } else {
      await hud
        .filter({
          hasText: rounds[name]
            ? rounds[name]
            : name === "Foto Keluarga"
              ? "Taman · Panggil"
              : name === "Kejar Estafet"
                ? "Kejar teman"
                : "Karpet ruang keluarga",
        })
        .waitFor();
      await press("Permainan grup");
    }
    console.log(name, "OK");
  }
  closing = true;
  await press("Menu utama");
  assert.deepEqual(errors, []);
  console.log("Touch mode switch and exit passed");
} catch (e) {
  console.error((await p.locator("body").innerText()).slice(0, 380));
  throw e;
} finally {
  clearInterval(keepalive);
  closing = true;
  for (const ws of clients) ws.close();
  await browser.close();
  await server?.close();
}
