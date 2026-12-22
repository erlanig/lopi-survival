import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
const s = await createServer({ server: { host: "127.0.0.1", port: 5213 } });
await s.listen();
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1000, height: 580 } });
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto(s.resolvedUrls.local[0]);
  await p.click(".hero");
  await p.click(".skipDawn");
  await p.waitForSelector("canvas");
  await p.waitForFunction(async () => (await import("/src/day.ts")).d.t > 0.1);
  const check = async (label, key = "e") => {
    const l = p
      .locator(key === "e" ? ".action" : ".alternate")
      .filter({ hasText: label });
    await l.waitFor();
    await p.keyboard.press(key);
    await p.waitForTimeout(300);
  };
  await p.evaluate(async () => {
    const { d } = await import("/src/day.ts");
    Object.assign(d, { x: -0.93, y: 0, z: 1.88 });
  });
  await check("Bawa", "q");
  await check("Berlindung");
  await check("Keluar");
  await check("Taruh", "q");
  for (let i = 0; i < 5; i++) {
    await p.evaluate(async (i) => {
      const { d, stick } = await import("/src/day.ts");
      const { handles } = await import("/src/online.ts");
      const [x, z] = handles[i];
      Object.assign(d, {
        x: x + (i === 4 ? 0 : i < 2 ? -0.54 : 0.54),
        z: z + (i === 4 ? 0.42 : 0),
        y: 0,
        yaw: i === 4 ? 0 : i < 2 ? -Math.PI / 2 : Math.PI / 2,
      });
      stick.pitch = 0.07;
    }, i);
    await check("Buka");
    await p.waitForTimeout(600);
    if (process.env.CAPTURE) await p.screenshot({ path: "door" + i + ".jpg" });
    await check("Masuk");
    await p.waitForTimeout(500);
    if (process.env.CAPTURE && i === 4)
      await p.screenshot({ path: "closed.jpg" });
    const hidden = await p.evaluate(async () =>
      (await import("/src/online.ts")).hidden(),
    );
    assert.equal(hidden, i + 3);
    await check("Keluar");
    await check("Tutup", "q");
    await p.waitForFunction(
      async () => !(await import("/src/online.ts")).doors(),
    );
    console.log("Pintu", i, "OK");
  }
} finally {
  await b.close();
  await s.close();
}
