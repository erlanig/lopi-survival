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
  const indoor = !live && process.argv.includes("--shelters");
  const code = await a.locator(".invite strong").innerText();
  console.log("code ready");

  await button(a, "Petak umpet");
  await a.getByLabel("Sembunyi").selectOption("90");
  await a.getByLabel("Ronde").selectOption("2");
  await a.getByLabel("Area", { exact: true }).selectOption(indoor ? "1" : "2");
  await a.getByLabel("Cuaca").selectOption("2");
  await a.getByLabel("Waktu", { exact: true }).selectOption("2");
  const random = process.argv.includes("--random");
  if (random) await a.getByLabel("Pencari pertama").selectOption("2");
  await c.goto(url);
  await button(c, "Main online");
  const entry = c.locator(".roomList button").filter({ hasText: code });
  await entry.waitFor();
  const directorySocket = await c.evaluateHandle(() => window.roomSocket);
  await entry.click();
  await button(c, "Saya siap");
  assert(
    await c.evaluate((ws) => window.roomSocket === ws, directorySocket),
    "Directory socket was replaced",
  );
  await directorySocket.dispose();
  assert.equal(await c.getByLabel("Sembunyi").inputValue(), "90");
  assert.equal(
    await c.getByLabel("Area", { exact: true }).inputValue(),
    indoor ? "1" : "2",
  );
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
  if (indoor) {
    const hider = seeker === a ? c : a;
    await hider.evaluate(async () => {
      window.game = await import("/src/online.ts");
      window.day = await import("/src/day.ts");
    });
    for (let i = 15; i <= 17; i++) {
      await hider.evaluate((i) => {
        const [x, y, z] = window.game.nooks[i - 10];
        Object.assign(window.day.d, { x, y, z: z + 0.63 });
      }, i);
      await hider
        .getByText(/Sembunyi ·/)
        .first()
        .waitFor();
      await hider.keyboard.press("e");
      await hider.waitForFunction((i) => window.game.net.local.hide === i, i);
      await hider.getByRole("button", { name: /^Intip/ }).click();
      await hider.waitForFunction(() => window.game.net.peek);
      await hider.waitForTimeout(820);
      if (i < 17) {
        await hider.keyboard.press("e");
        await hider.waitForFunction(() => !window.game.net.local.hide);
      }
      console.log("Shelter", i);
    }
  }
  console.log("Directory, seek settings and early start OK");
  for (const p of [c, a]) {
    await p.evaluate(() => window.roomSocket.close());
    await p.getByText("Menyambung kembali…").waitFor();
    await p.waitForSelector(".match");
    await p.waitForSelector(".blind", { state: "detached" });
  }
  console.log("Both seats restored");
  if (process.argv.includes("--reload")) {
    for (const p of [c, a]) {
      await p.waitForTimeout(1600);
      await p.reload();
      await p
        .locator(".match, .room h2")
        .filter({ hasText: /Petak umpet|Jeda bersama/ })
        .first()
        .waitFor();
      if (await p.getByText("Jeda bersama", { exact: true }).isVisible())
        await button(p, "Lanjutkan");
      for (const q of [a, c])
        await q.locator(".match").filter({ hasText: "Petak umpet" }).waitFor();
      if (indoor) {
        const hider = seeker === a ? c : a;
        await hider
          .getByRole("button", { name: /Intip|Berhenti intip/ })
          .waitFor();
      }
      console.log("Reloaded", p === a ? "host" : "guest");
    }
  }
  if (!live && process.argv.includes("--reunion")) {
    await button(a, "Jeda");
    await c.getByText("Jeda bersama", { exact: true }).waitFor();
    for (const p of [c, a]) {
      await p.waitForFunction(() => !!localStorage.getItem("lopi.duo.1"));
      await p.goto("about:blank");
      await p.goto(url);
      await p.evaluate(() => {
        const key = "lopi.duo.1";
        sessionStorage.removeItem(key);
        // Use a code with no live server record to simulate loss of relay memory.
        const saved = JSON.parse(localStorage.getItem(key));
        saved.code = "ABCDEF2";
        localStorage.setItem(key, JSON.stringify(saved));
      });
    }
    for (const p of [c, a]) {
      await button(p, "Main online");
      await button(p, "Lanjutkan pertandingan");
    }
    for (const p of [a, c])
      await p.getByText("Jeda bersama", { exact: true }).waitFor();
    await button(a, "Lanjutkan");
    for (const p of [a, c]) {
      await p.waitForSelector(".match");
      await p.waitForSelector(".blind", { state: "detached" });
    }
    console.log("Restored both seats from local backups");
    await a.evaluate(async () => {
      const m = (await import("/src/online.ts")).net.match;
      m.turn = m.seek.rounds - 1;
      m.time = m.seek.rounds * (m.seek.hide + m.seek.search);
    });
    for (const p of [a, c]) await p.getByText("Siap tanding ulang").waitFor();
    await button(c, "Siap tanding ulang");
    await a.getByText("Teman sudah siap").waitFor();
    await button(c, "Batalkan kesiapan");
    await a.getByText("0/2 siap", { exact: false }).waitFor();
    await button(a, "Siap tanding ulang");
    await button(c, "Siap tanding ulang");
    const next = seeker === a ? c : a;
    await next.getByText("Tutup mata…").waitFor();
    await button(seeker, "Sudah sembunyi");
    await next.waitForSelector(".blind", { state: "detached" });
    for (const p of [a, c])
      assert.equal(
        await p.evaluate(
          async () => (await import("/src/day.ts")).profile.duoHistory.length,
        ),
        1,
      );
    console.log(
      "Replay vote, cancellation, role reversal and single result OK",
    );
  }
  await c.getByLabel("Pesan cepat").selectOption("0");
  await a.locator(".notice").filter({ hasText: "Ikuti aku!" }).waitFor();
  await button(a, "Jeda");
  await c.getByLabel("Usulkan permainan").selectOption("12");
  await a.getByText("Terima usulan", { exact: false }).click();
  for (const p of [a, c]) {
    await p.locator(".match").filter({ hasText: "Free Roam" }).waitFor();
    await p.waitForSelector(".blind", { state: "detached" });
  }
  if (!live && process.argv.includes("--district")) {
    for (const [i, p] of [a, c].entries()) {
      await p.evaluate(async (i) => {
        window.game = await import("/src/online.ts");
        window.day = await import("/src/day.ts");
        Object.assign(day.d, { x: 2 + i, y: 0, z: 50, yaw: Math.PI });
      }, i);
    }
    for (const p of [a, c])
      await p.waitForFunction(() => game.net.remote.z > 49);
    await a.keyboard.down("w");
    await a.waitForFunction(() => day.d.z > 50.55);
    await a.keyboard.up("w");
    await c.waitForFunction(() => game.net.remote.z > 50.55);
    await c.keyboard.down("s");
    await c.waitForFunction(() => day.d.z < 49.6);
    await c.keyboard.up("s");
    await a.waitForFunction(() => game.net.remote.z < 49.6);
    console.log("District movement synced");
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
} catch (e) {
  for (const p of [a, c])
    console.log((await p.locator("body").innerText()).slice(0, 255));
  throw e;
} finally {
  await b.close();
  await s?.close();
}
