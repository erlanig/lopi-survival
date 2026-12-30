import assert from "node:assert/strict";
import { setupGroup } from "./groupRules.js";
let now = 10000,
  tick,
  s;
const g = { seats: [1, 1, 1, 1], tokens: [1, 1, 1, 1] };
const interval = global.setInterval,
  clock = Date.now;
try {
  global.setInterval = (fn) => {
    tick = fn;
    return { unref() {} };
  };
  Date.now = () => now;
  setupGroup(
    g,
    (_, m) => {
      if (m.round) s = m.round;
    },
    () => {},
  );
  g.updateMembers();
  const act = (i, type, params = {}) =>
    g.roundAction(i, { type, id: s.id, ...params });
  let positions = [0, 1, 2, 3].map((i) => [i * 3, 0, 0, 0, 0, 0, 0]);
  function advance(ms) {
    for (let n = 0; n < ms; n += 125) {
      now += 125;
      positions.forEach((p, i) => g.recordPose(i, p));
      tick();
    }
  }
  function start(mode) {
    act(0, "select", { mode: "free" });
    act(0, "select", { mode });
    if (mode === "seek") act(0, "hideTime", { value: 20000 });
    for (let i = 0; i < 4; i++) act(i, "ready", { ready: true });
    assert.equal(s.phase, "count");
    advance(3000);
    assert.equal(s.phase, "play");
  }
  act(0, "swap", { other: 1 });
  assert.equal(s.skins[0], 0);
  act(1, "swap", { other: 0 });
  assert.equal(s.skins[0], 1);
  start("heist");
  positions[1] = s.marks[0];
  advance(125);
  assert.equal(s.carrier, 1);
  positions[1] = s.marks[1];
  advance(125);
  assert.equal(s.score[1], 1);
  start("quiet");
  positions[0] = s.marks[0];
  positions[1] = s.marks[1];
  advance(125);
  positions.fill(s.marks[2]);
  advance(125);
  assert(s.win);
  start("escape");
  positions[0] = s.marks[0];
  positions[1] = s.marks[1];
  advance(2000);
  assert.equal(s.stage, 1);
  positions.fill(s.marks[2]);
  advance(125);
  assert(s.win);
  start("pillow");
  positions[1] = [0, 3.62, 0, 0, 1, 0, 0];
  positions[2] = [0.4, 3.62, 0, 0, 0, 0, 0];
  advance(125);
  assert.equal(s.score[1], 0);
  positions[1] = [-2.68, 3.62, -1.84, 0, 1, 0, 0];
  positions[2] = [-2.18, 3.62, -1.84, 0, 0, 0, 0];
  advance(125);
  assert.equal(s.score[1], 1);
  start("lava");
  positions[0] = [0, 3.1, 0, 0, 0, 0, 0];
  advance(6000);
  assert(s.score[1] > 0 && s.score[0] === 0);
  start("box");
  positions[2] = s.marks[0];
  advance(500);
  assert.equal(s.score[2], 500);
  start("lan");
  positions[0] = [1.97, 0, 5];
  advance(12500);
  assert(s.delay[0] > 0);
  start("statue");
  for (const q of s.marks) {
    positions[0] = q;
    advance(125);
  }
  assert(s.win);
  console.log("Consent for swaps and eight group modes OK");
  start("photo");
  positions[0] = s.people[0].slice(0, 3);
  advance(125);
  act(0, "meow");
  assert.deepEqual(s.calls, [0, -1]);
  positions[0] = s.people[1].slice(0, 3);
  advance(750);
  act(0, "meow");
  assert.deepEqual(s.calls, [0, -1]);
  positions[1] = positions[0];
  advance(125);
  act(1, "meow");
  assert.deepEqual(s.calls, [0, 1]);
  positions = positions.map(() => s.zone.slice(0, 3));
  advance(3700);
  assert(s.hold > 0);
  positions[3] = [0, 0, 0];
  advance(125);
  assert.equal(s.hold, 0);
  positions[3] = positions[0];
  advance(2000);
  assert(s.win);
  console.log("Distinct callers, hold reset and group portrait OK");
  positions = [0, 1, 2, 3].map((i) => [i * 3, 0, 0, 0, 0, 0, 0]);
  start("seek");
  positions[1] = [0.6, 0, 0, 0, 0, 0, 8];
  advance(20000);
  assert.equal(s.left, 75000);
  act(2, "inspect", { spot: 8 });
  advance(125);
  assert.deepEqual(s.caught, []);
  act(0, "inspect", { spot: 8 });
  advance(125);
  assert.deepEqual(s.caught, [1]);
  advance(74750);
  assert.deepEqual(s.score, [10, 0, 10, 10]);
  for (let i = 1; i < 4; i++) {
    assert.equal(s.seeker, i);
    advance(95000);
  }
  assert.equal(s.phase, "done");
  positions[1] = [0.4, 0, 0, 0, 0, 0, 0];
  start("tag");
  advance(125);
  assert.equal(s.seeker, 1);
  advance(2250);
  assert.equal(s.seeker, 1);
  advance(125);
  assert.equal(s.seeker, 0);
  advance(20000);
  assert.equal(s.phase, "done");
  assert.equal(s.score[0], 5);
  start("zones");
  positions[0] = [0, 0, 1.35];
  advance(1000);
  assert.deepEqual(s.score, [1000, 0, 1000, 0]);
  positions[1] = [0, 0, 1.35];
  advance(29000);
  assert.deepEqual(s.score, [1000, 0, 1000, 0]);
  assert.equal(s.zone[3], "Jalan taman");
  advance(60000);
  assert.equal(s.phase, "done");
  console.log(
    "Grace, inspection, turns, cooldown, team scoring and contested zones OK",
  );
} finally {
  global.setInterval = interval;
  Date.now = clock;
  g.dispose?.();
}
