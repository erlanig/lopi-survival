import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5277 },
  plugins: [
    {
      name: "fixture",
      resolveId(id) {
        if (id === "/fixture.js") return id;
      },
      load(id) {
        if (id === "/fixture.js") return 'export {Scene} from "three";';
      },
    },
  ],
});
await server.listen();
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  await p.goto(server.resolvedUrls.local[0]);
  const result = await p.evaluate(async () => {
    const { Scene } = await import("/fixture.js"),
      { house } = await import("/src/house.ts"),
      { dynamics, physicsReady } = await import("/src/physics.ts"),
      { d } = await import("/src/day.ts");
    await physicsReady;
    Object.assign(d, { free: true, x: 0.7, y: 0, z: 1.7, yaw: 0 });
    const run = (speed) => {
      d.objects = [];
      const room = house(new Scene()),
        sim = dynamics(room);
      for (let i = 0; i < 30; i++) sim.step(0);
      sim.step(Math.abs(speed), speed, 0);
      for (let i = 0; i < 16; i++) sim.step(0);
      const x = d.objects[3][0];
      sim.dispose();
      return x;
    };
    const motion = [run(-2), run(0.4), run(2)];
    d.objects = [];
    d.objects[3] = [1.1, 0.17, 1.35, 0, 0, 0, 1];
    d.objects[0] = [1.62, 0.15, 1.35, 0, 0, 0, 1, 0];
    Object.assign(d, { x: 0.88, z: 1.35 });
    const sim = dynamics(house(new Scene()));
    sim.step(2.25, 2.25, 0);
    for (let i = 0; i < 28; i++) sim.step(0);
    const cup = d.objects[0][0];
    sim.dispose();
    return { motion, cup };
  });
  console.log(result);
  const [away, slow, fast] = result.motion;
  assert(
    Math.abs(away - 0.93) < 0.03 && slow > away + 0.04 && fast > slow + 0.14,
  );
  assert(result.cup > 1.66);
} finally {
  await b.close();
  await server.close();
}
