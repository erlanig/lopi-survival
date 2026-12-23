import assert from "node:assert/strict";
import { createServer } from "vite";
const server = await createServer({
  server: { middlewareMode: true },
  configFile: false,
  optimizeDeps: { noDiscovery: true },
  cacheDir: "node_modules/.vite-lantern",
});
try {
  const { adventure, playAdventure, objective, catalog } =
    await server.ssrLoadModule("/src/adventures.ts");
  const { duration } = await server.ssrLoadModule("/src/activities.ts");
  for (const g of [26, 27, 28, 29, 30]) {
    assert.equal(catalog[g - 12][1], duration[g]);
    const m = {
      time: 0,
      extra: adventure(),
      points: [0, 0],
      zoneTick: 0,
      done: false,
      objects: [],
      found: [],
    };
    const players = [{}, {}];
    for (let j = 0; j < 300 && !m.done; j++) {
      m.time += 0.05;
      players.forEach((p, i) => {
        const [x, y, z] = objective(g, m, i) ?? [0, 0, 0];
        Object.assign(p, { x, y, z, v: 0, air: false, act: "" });
      });
      playAdventure(g, m, players, false, () => {});
    }
    assert.equal(m.done, true);
    assert.equal(m.extra.winner, 0);
    console.log(catalog[g - 12][0], "OK");
  }
  for (const g of [26, 28]) {
    const m = {
      time: 0,
      extra: adventure(),
      points: [0, 0],
      zoneTick: 0,
      done: false,
      objects: [],
      found: [],
    };
    const player = { x: 0, y: 0, z: 0, v: 2.25, air: false, act: "" };
    while (!m.done && m.time < 100) {
      m.time += 0.05;
      playAdventure(g, m, [player, player], false, () => {});
    }
    assert.equal(m.extra.winner, 1);
  }
} finally {
  await server.close();
}
