import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const s = await createServer({ server: { host: "127.0.0.1", port: 5245 } });
await s.listen();
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 960, height: 600 } });
const alternate = process.argv.includes("--alternate");
const errors = [];
p.on("pageerror", (e) => {
  console.log(e.message);
  errors.push(e.message);
});
p.setDefaultTimeout(16000);
const button = (name) => p.getByRole("button", { name, exact: true }).click();
const init = () =>
  p.evaluate(async () => {
    window.game = await import("/src/day.ts");
    window.story = await import("/src/serial.ts");
  });
const wait = async (fn) => p.waitForFunction(fn);
const move = (x, z) =>
  p.evaluate(([x, z]) => Object.assign(game.d, { x, z }), [x, z]);
const press = () => p.keyboard.press("e");
try {
  await p.goto(s.resolvedUrls.local[0]);
  await button("Kisah Lopi");
  await button("Mulai episode");
  await init();
  await wait(() => game.ui.getState().ready);
  await button("Lewati pagi");
  for (let i = 1; i <= 15; i++) {
    await p.waitForFunction(
      (i) => game.d.saga === i && game.ui.getState().ready,
      i,
    );
    if (i === 8) {
      await move(-2.46, 1.45);
      await wait(() => game.ui.getState().prompt.startsWith("Sembunyi"));
      await press();
      await wait(() => game.d.clinicHide === 1);
      await p.keyboard.press("f");
      await wait(() => game.d.clinicHide === 2);
      await move(-2, -1);
      await wait(() => game.ui.getState().prompt === "Daftarkan Lopi");
      await press();
      await wait(() => game.d.vet === 6);
      await move(0, -0.6);
      await wait(() => game.d.vet === 7);
      await move(2, -1);
      for (let j = 0; j < 3; j++) {
        await wait(
          () =>
            game.d.vetTime === 0 && game.ui.getState().prompt.includes("Meong"),
        );
        await press();
        await p.waitForFunction((j) => game.d.vetBeats > j, j);
      }
      await move(0, 2.6);
      await wait(() => game.ui.getState().prompt === "Pulang naik Raize");
      await press();
      await wait(() => game.d.vet === 9);
      await p.evaluate(() => (game.d.vetTime = 13.8));
      await wait(() => !game.d.vet);
    }
    if (i === 11) {
      await move(5, 33);
      await p.evaluate(() => (game.d.yaw = Math.PI));
      await p.keyboard.down("w");
      await wait(() => game.d.z > 34.55);
      await p.keyboard.up("w");
      console.log("Village gate crossed");
    }
    for (let k = 0; k < 4; k++) {
      if (k === 2) {
        await p
          .locator(".choices button")
          .nth((i + Number(alternate)) % 2)
          .click();
        if (i === 3) {
          await p.reload();
          await button("Kisah Lopi");
          await button("Lanjutkan kisah");
          await init();
          await wait(() => game.ui.getState().ready);
          assert.equal(
            await p.evaluate(() => game.d.choice),
            alternate ? 0 : 1,
          );
        }
      }
      await p.evaluate(() => {
        const [x, y, z] = story.serialJournal().place;
        Object.assign(game.d, { x, y, z });
      });
      await wait(
        () => game.ui.getState().prompt === story.serialJournal().action,
      );
      await press();
      if (i === 7 && k === 3) {
        await wait(() => game.d.vet === 2);
        await press();
        await wait(() => game.d.vet === 3);
        await press();
        await wait(() => game.d.vet === 4);
        await p.evaluate(() => (game.d.vetTime = 3.7));
        await p.waitForTimeout(600);
        await p.evaluate(() => (game.d.vetTime = 13.9));
      }
      await p.waitForFunction((k) => game.d.chapter === k + 1, k);
    }
    console.log("Episode", i);
    if (i < 15) await p.locator(".sceneCard .primary").click();
  }
  assert.equal(await p.evaluate(() => game.profile.serialChoices.length), 15);
  await button("Menu utama");
  assert.equal(await p.evaluate(() => game.d.day), 1);
  assert.deepEqual(errors, []);
  console.log("Serial passed");
} catch (e) {
  console.log(
    await p.evaluate(() => [
      window.game?.d?.saga,
      window.game?.d?.chapter,
      window.game?.d?.vet,
      window.game?.d?.x,
      window.game?.d?.y,
      window.game?.d?.z,
      document.body.innerText.slice(-400),
    ]),
  );
  throw e;
} finally {
  await b.close();
  await s.close();
}
