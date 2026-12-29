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
      const slab = new T.Mesh(
        new T.BoxGeometry(10, 0.13, 9),
        new T.MeshStandardMaterial(),
      );
      slab.position.y = 2.935;
      const wall = new T.Mesh(
        new T.BoxGeometry(10, 3, 0.12),
        new T.MeshStandardMaterial(),
      );
      wall.position.set(0, 1.5, 0.38);
      const room = new T.Scene();
      room.add(slab, wall);
      const track = follow(room, camera);
      let hiddenFrames = 0,
        penetrations = 0;
      const cam = new T.Vector3();
      for (let i = 0; i < 240; i++) {
        pt.set(0, i < 120 ? 2.31 + 0.015 * Math.sin(i) : 0, 0);
        d.yaw = 0.08 * Math.sin(i * 0.05);
        track(1 / 60, false, 0, far, pt);
        if (!slab.visible || !wall.visible) hiddenFrames++;
        cam.copy(camera.position);
        if (cam.y >= 2.87 || cam.z >= 0.32) penetrations++;
      }
      // Run the real house meshes through the same stair route, including both landings.
      const { house } = await import("/src/house.ts");
      const { estate } = await import("/src/estate.ts");
      const { finish } = await import("/src/surfaces.ts");
      const full = new T.Scene(),
        world = house(full);
      finish(full);
      const update = estate(full, world.walls);
      const followHouse = follow(full, camera);
      const visible = new Set();
      full.traverse((o) => {
        if (o.isMesh && o.visible && !o.userData.dynamic) visible.add(o);
      });
      let blockedFrames = 0,
        minDistance = Infinity;
      for (let i = 0; i < 480; i++) {
        const u = i < 240 ? i / 239 : 1 - (i - 240) / 239;
        const z = 3.15 - u * 6.6,
          y = Math.max(0, Math.min(3, ((2.63 - z) * 0.125) / 0.22 + 0.0625));
        Object.assign(d, { x: 6.95, y, z, yaw: i < 240 ? 0 : Math.PI });
        pt.set(d.x, y, z);
        update(i / 60, 1 / 60, false, false);
        followHouse(1 / 60, false, 0, far, pt);
        minDistance = Math.min(minDistance, camera.position.distanceTo(pt));
        const eye = camera.position;
        if (
          eye.y > 2.87 &&
          eye.y < 3 &&
          eye.x > 6.1 &&
          eye.x < 7.78 &&
          (eye.z < -2.78 || eye.z > 2.5)
        )
          blockedFrames++;
      }
      const vanished = [...visible].filter(
        (o) => !o.visible && o.geometry.type === "BoxGeometry",
      ).length;
      console.log({ blockedFrames, vanished, minDistance });
      const { physicsReady, dynamics } = await import("/src/physics.ts");
      await physicsReady;
      Object.assign(d, { x: 6.93, y: 0, z: 3.18 });
      // Drop a pen and tissue box on the two rugs and a ball on the stair landing.
      d.objects[1] = [0.61, 0.45, 1.84, 0, 0, 0, 1];
      d.objects[2] = [4.5, 3.49, 0.67, 0, 0, 0, 1];
      d.objects[3] = [6.97, 3.59, -3.66, 0, 0, 0, 1];
      const sim = dynamics(world);
      for (let i = 0; i < 150; i++) sim.step(1 / 60);
      const heights = d.objects.slice(1, 4).map((p) => p[1]);
      sim.dispose();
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
        heights,
        blockedFrames,
        vanished,
        minDistance,
        hiddenFrames,
        penetrations,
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
    assert(result.heights[0] > 0.039 && result.heights[0] < 0.05);
    assert(result.heights[1] > 3.09 && result.heights[1] < 3.11);
    assert(result.heights[2] > 3.12 && result.heights[2] < 3.14);
    assert.equal(result.hiddenFrames, 0);
    assert.equal(result.vanished, 0);
    assert.equal(result.blockedFrames, 0);
    assert(result.minDistance > 0.42);
    assert.equal(result.penetrations, 0);
    assert(result.first && result.last && result.switches === 0);
  }
} finally {
  await browser.close();
  await server.close();
}
