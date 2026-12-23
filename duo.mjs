import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
const live = process.argv.includes("--live");
const s = live
  ? null
  : await createServer({ server: { host: "127.0.0.1", port: 5228 } });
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
  p.setDefaultTimeout(44000);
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

  await button(a, "Petak umpet");
  await a.getByLabel("Sembunyi").selectOption("90");
  await a.getByLabel("Ronde").selectOption("2");
  await a.getByLabel("Area", { exact: true }).selectOption("2");
  await a.getByLabel("Cuaca").selectOption("2");
  await a.getByLabel("Waktu", { exact: true }).selectOption("2");
  const random = process.argv.includes("--random");
  if (random) await a.getByLabel("Pencari pertama").selectOption("2");
  await c.goto(url);
  await button(c, "Main online");
  await c.locator(".roomList button").filter({ hasText: code }).click();
  await button(c, "Saya siap");
  assert.equal(await c.getByLabel("Sembunyi").inputValue(), "90");
  assert.equal(await c.getByLabel("Area", { exact: true }).inputValue(), "2");
  await button(a, "Mulai berdua");
  const seeker = random
    ? await Promise.race(
        [a, c].map((p) =>
          p
            .getByText("Tutup mata…")
            .waitFor()
            .then(() => p),
        ),
      )
    : a;
  await seeker.getByText("Tutup mata…").waitFor();
  await button(seeker === a ? c : a, "Sudah sembunyi");
  await seeker.waitForSelector(".blind", { state: "detached" });
  console.log("Directory, seek settings and early start OK");
  for (const p of [c, a]) {
    await p.evaluate(() => window.roomSocket.close());
    await p.getByText("Menyambung kembali…").waitFor();
    await p.waitForSelector(".match");
    await p.waitForSelector(".blind", { state: "detached" });
  }
  console.log("Both seats restored");
  await c.getByLabel("Pesan cepat").selectOption("0");
  await a.locator(".notice").filter({ hasText: "Ikuti aku!" }).waitFor();
  await button(a, "Jeda");
  await c.getByLabel("Usulkan permainan").selectOption("12");
  await a.getByText("Terima usulan", { exact: false }).click();
  for (const p of [a, c]) {
    await p.locator(".match").filter({ hasText: "Free Roam" }).waitFor();
    await p.waitForSelector(".blind", { state: "detached" });
  }
  await button(c, "Jeda");
  await a.getByLabel("Ganti permainan").selectOption("26");
  for (const p of [a, c]) {
    await p
      .locator(".match")
      .filter({ hasText: "Operasi Tengah Malam" })
      .waitFor();
    await p.waitForSelector(".blind", { state: "detached" });
  }
  if (!live && process.argv.includes("--campaign")) {
    for (const p of [a, c])
      await p.evaluate(async () => {
        window.game = await import("/src/online.ts");
        window.day = await import("/src/day.ts");
        window.objective = (await import("/src/adventures.ts")).objective;
      });
    for (let g = 26; g <= 29; g++) {
      for (const p of [a, c])
        await p.waitForFunction(
          (g) => window.game.net.game === g && window.game.net.started,
          g,
        );
      for (let step = 0; step < 25; step++) {
        for (const p of [a, c])
          await p.evaluate(() => {
            const { net } = window.game;
            const goal = window.objective(net.game, net.match, net.slot);
            if (goal && !net.match.done) {
              const [x, y, z] = goal;
              Object.assign(window.day.d, { x, y, z });
            }
          });
        await a.waitForTimeout(380);
        if (await a.evaluate(() => window.game.net.match.done)) break;
      }
      for (const p of [a, c])
        await p.getByText("Misi berhasil!", { exact: true }).waitFor();
      console.log("Shared ending", g);
      await a.getByText(/^Lanjut ·/).click();
    }
    for (const p of [a, c]) {
      await p.waitForFunction(
        () => window.game.net.game === 30 && window.game.net.started,
      );
      assert(
        await p.evaluate(() =>
          window.day.profile.badges.includes("Penjaga taman lampion"),
        ),
      );
    }
  }
  await button(a, "Jeda");
  await button(a, "Keluar room");
  await c.waitForSelector(".room .error");
  console.log("Vote and switches passed");
} finally {
  await b.close();
  await s?.close();
}
