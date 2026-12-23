import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5257 },
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const touch of [false]) {
    const p = await browser.newPage({
      hasTouch: touch,
      isMobile: touch,
      viewport: touch
        ? { width: 844, height: 390 }
        : { width: 1220, height: 720 },
    });
    p.setDefaultTimeout(50000);
    p.on("pageerror", (e) => console.log("pageerror", e.message));
    await p.goto(server.resolvedUrls.local[0]);
    const result = await p.evaluate(async () => {
      const T = await import("/node_modules/.vite/deps/three.js");
      const { kitten } = await import("/src/model.ts");
      const { follow } = await import("/src/camera.ts");
      const { d } = await import("/src/day.ts");
      const scene = new T.Scene(),
        camera = new T.PerspectiveCamera();
      const edge = new T.Mesh(
        new T.BoxGeometry(0.1, 1, 0.1),
        new T.MeshStandardMaterial(),
      );
      edge.position.set(0, 0.5, 0.45);
      scene.add(edge);
      const move = follow(scene, camera),
        pt = new T.Vector3(),
        far = new T.Vector3(50, 50, 50);
      d.yaw = 0;
      const sees = [];
      for (let i = 0; i < 100; i++) {
        pt.x = i < 60 ? (i % 2 ? 0.099 : 0.094) : 0.41;
        move(1 / 60, true, 0, far, pt);
        sees.push(edge.visible);
      }
      const cats = [
        kitten(scene),
        kitten(scene, true, true),
        kitten(scene, false, true, false),
      ];
      const sizes = cats.map((cat) => {
        for (let j = 0; j < 60; j++)
          cat.animate(j / 60, 1.12, 1 / 60, false, "", false);
        const body = cat.root.children[0];
        return [
          body.scale.x,
          body.scale.y,
          body.children[0].getWorldScale(new T.Vector3()).x,
        ];
      });
      return {
        sizes,
        switches: sees.filter((v, i) => i && v !== sees[i - 1]).length,
        first: sees[0],
        last: sees.at(-1),
      };
    });
    console.log(result);
    assert.deepEqual(
      result.sizes.map((row) => row.map((v) => +v.toFixed(3))),
      [
        [0.9, 0.9, 0.9],
        [1, 1, 1],
        [1, 1, 1],
      ],
    );
    assert(!result.first && result.last && result.switches === 1);
  }
} finally {
  await browser.close();
  await server.close();
}
