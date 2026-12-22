import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5212 },
});
await server.listen();
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await b.newPage({ viewport: { width: 960, height: 560 } });
  page.on("pageerror", (e) => console.log(e.message));
  page.on("console", (e) => {
    if (e.type() === "error") console.log(e.text().slice(0, 200));
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.click(".hero");
  await page.click(".skipDawn");
  await page.waitForSelector("canvas");
  await page.waitForFunction(
    async () => (await import("/src/day.ts")).d.t > 0.1,
  );
  const place = (x, y, z, yaw, pitch = 0.26) =>
    page.evaluate(
      async (a) => {
        const { d, stick } = await import("/src/day.ts");
        Object.assign(d, a);
        stick.pitch = a.pitch;
      },
      { x, y, z, yaw, pitch },
    );
  const pos = () =>
    page.evaluate(async () => {
      const { d } = await import("/src/day.ts");
      return [d.x, d.y, d.z, d.t];
    });
  async function show(name) {
    await page.waitForTimeout(920);
    console.log(name, await pos());
    if (process.env.CAPTURE) await page.screenshot({ path: name + ".jpg" });
  }
  await page.evaluate(async () => {
    window.sessionDay = await import("/src/day.ts");
  });
  if (!process.env.TREE) {
    await show("start");
    await place(6.93, 0, 3.2, 0);
    await show("stairs");
    await page.keyboard.down("w");
    await page.waitForFunction(() => window.sessionDay.d.z < -3.08);
    await page.keyboard.up("w");
    await show("landing");
    assert.equal((await pos())[1], 3);
    await page.keyboard.down("s");
    await page.waitForFunction(() => window.sessionDay.d.z > 2.8);
    await page.keyboard.up("s");
    await show("return");
    assert.equal((await pos())[1], 0);
    await place(4.83, 3, -3.7, Math.PI);
    await show("loft");
    await place(1.97, 0, 3, Math.PI);
    await page.keyboard.down("w");
    await page.waitForTimeout(3000);
    await page.keyboard.up("w");
    await show("lawn");
    assert((await pos())[2] > 4.2);
    await place(4.32, 0, 5.32, -2.62, 0.04);
    await show("raize");
    await place(1.92, 0, 8.8, 0, 0.05);
    await show("facade");
    await place(1.97, 0, 12.54, Math.PI, 0.04);
    await page.keyboard.down("w");
    await page.waitForFunction(() => window.sessionDay.d.z > 19.34);
    await page.keyboard.up("w");
  } else await place(1.97, 0, 19.42, Math.PI, 0.15);
  await show("tree");
  const action = async (name) => {
    await page
      .locator(".action")
      .filter({ hasText: name })
      .click({ timeout: 7000 });
  };
  await action("Panjat pohon");
  await page.waitForFunction(() => window.sessionDay.d.y > 1.09);
  if (process.env.CAPTURE) await page.screenshot({ path: "ascent.jpg" });
  await page.waitForFunction(
    () => window.sessionDay.d.y === 3.15 && window.sessionDay.d.x < 1.29,
  );
  await show("deck");
  await page.keyboard.down("d");
  await page.waitForFunction(() => window.sessionDay.d.x < 0.84);
  await page.keyboard.up("d");
  await action("Masuk kandang");
  await page.waitForTimeout(920);
  await show("roost");
  const door = async (text) => {
    await page.locator(".alternate").filter({ hasText: text }).click();
    await page.waitForTimeout(610);
  };
  await door("Tutup kandang");
  assert.equal(await page.evaluate(() => window.sessionDay.d.doors & 32), 0);
  if (process.env.CAPTURE) await page.screenshot({ path: "shut.jpg" });
  await door("Buka kandang");
  assert.equal(await page.evaluate(() => window.sessionDay.d.doors & 32), 32);
  await door("Tutup kandang");
  assert.equal(await page.evaluate(() => window.sessionDay.d.hidden), 9);
  await action("Keluar kandang");
  await page.waitForTimeout(1550);
  await page.keyboard.down("a");
  await page.waitForFunction(() => window.sessionDay.d.x > 1.23);
  await page.keyboard.up("a");
  await action("Turun pohon");
  await page.waitForFunction(() => window.sessionDay.d.y < 2.1);
  if (process.env.CAPTURE) await page.screenshot({ path: "descent.jpg" });
  await page.waitForFunction(() => window.sessionDay.d.y === 0);
  await show("ground");
  if (!process.env.TREE) {
    await place(5.31, 0.74, 17.1, -Math.PI / 2);
    await page.keyboard.down("w");
    await page.waitForTimeout(820);
    await page.keyboard.up("w");
    await show("apples");
    assert(
      await page.evaluate(() =>
        window.sessionDay.d.objects.slice(4, 8).some((p) => p[1] < 0.4),
      ),
    );
    await place(-0.55, 0, 15.08, -2.77, -0.18);
    await show("canopy");
    await place(1.9, 0, 13.12, 0.016, -0.18);
    await show("roof");
  }
} finally {
  await b.close();
  await server.close();
}
