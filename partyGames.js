// All timers use the room clock, which stops for disconnected players.
export const games = [
  "heist",
  "quiet",
  "lava",
  "lan",
  "pillow",
  "escape",
  "box",
  "statue",
];
const fish = [-1.32, 0, -2.21, "Dapur"],
  mat = [0, 0, 1.35, "Karpet"],
  garden = [1.97, 0, 7, "Taman"];
export function setupParty(s) {
  s.stage = 0;
  s.noise = 0;
  s.alarm = false;
  s.marks = [];
  s.delay = [0, 0, 0, 0];
  s.carrier = -1;
  s.finished = [];
  s.still = 0;
  switch (s.mode) {
    case "heist":
      s.marks = [fish, mat];
      break;
    case "quiet":
      s.marks = [fish, [3.4, 3, 0.34, "Kamar atas"], garden];
      break;
    case "escape":
      s.marks = [
        [-1.49, 0, 9.99, "Kebun"],
        [0.28, 0, 5.9, "Teras"],
        [1.97, 0, 17, "Gerbang"],
      ];
      break;
    case "box":
      s.marks = [mat, garden, [3.4, 3, 0.34, "Karpet atas"]];
      break;
    case "lan":
      s.marks = [[1.97, 0, 5, "Lan"]];
      break;
    case "statue":
      s.marks = [
        garden,
        [1.97, 0, 12, "Jalan taman"],
        [1.97, 0, 16.5, "Finis"],
      ];
      break;
  }
}
export function stepParty(s, dt, poses, finish, emit) {
  const p = (i) => poses[i]?.p;
  const all = s.players,
    live = all.filter((i) => poses[i] && Date.now() - poses[i].at < 1600);
  const active = live.filter((i) => !p(i)[6]);
  const near = (i, q, r = 0.86) =>
    Math.abs(p(i)[1] - q[1]) < 0.55 &&
    Math.hypot(p(i)[0] - q[0], p(i)[2] - q[2]) < r;
  const t = (90000 - s.left) / 1000;
  const end = () => finish(Math.max(...s.score) > 0);
  const [a, b, c] = s.marks;
  for (const i of all) s.delay[i] = Math.max(0, s.delay[i] - dt);
  switch (s.mode) {
    case "heist": {
      const police = all.filter((_, k) => k % 2 === 0);
      if (s.carrier >= 0 && !active.includes(s.carrier)) s.carrier = -1;
      if (s.carrier < 0)
        s.carrier =
          active.find(
            (i) => !police.includes(i) && !s.delay[i] && near(i, a),
          ) ?? -1;
      if (s.carrier >= 0) {
        const caught = active.some(
          (i) => police.includes(i) && near(i, p(s.carrier), 0.58),
        );
        if (caught || near(s.carrier, b)) {
          for (const i of all) if (police.includes(i) === caught) s.score[i]++;
          s.delay[s.carrier] = 2200;
          s.carrier = -1;
        }
      }
      if (Math.max(...s.score) >= 3) return end();
      break;
    }
    case "quiet": {
      for (const i of active) {
        if (p(i)[4] > 1.4 || poses[i].air) s.noise += dt * 0.012;
        if (s.items.includes(i)) continue;
        const k = [a, b].findIndex((q, j) => s.items[j] === -1 && near(i, q));
        if (k >= 0) s.items[k] = i;
      }
      s.together = active.filter((i) => near(i, c, 1.4)).length;
      if (s.noise >= 100) return finish(false);
      if (s.items[0] >= 0 && s.items[1] >= 0 && s.together === all.length)
        return finish(true);
      if (!s.left) return finish(false);
      break;
    }
    case "escape": {
      if (!s.stage) {
        s.together = [a, b].filter((q) =>
          active.some((i) => near(i, q)),
        ).length;
        s.still = s.together === 2 ? s.still + dt : 0;
        if (s.still >= 2000) {
          s.stage = 1;
          s.together = 0;
        }
      } else {
        s.together = active.filter((i) => near(i, c, 1.4)).length;
        if (s.together === all.length) return finish(true);
      }
      if (!s.left) return finish(false);
      break;
    }
    case "lava":
      s.alarm = t % 12 >= 5;
      if (s.alarm)
        for (const i of active) {
          const [x, y, z] = p(i);
          const height = y >= 2.85 ? y - 3 : y;
          if (
            x > -4 &&
            x < 6.1 &&
            z > -5 &&
            z < 4 &&
            height > 0.24 &&
            height < 2.6 &&
            !poses[i].air
          )
            s.score[i] += dt;
        }
      break;
    case "lan": {
      const target = active
        .filter((i) => p(i)[1] < 0.6 && p(i)[2] > 4)
        .sort(
          (i, j) =>
            Math.hypot(p(i)[0] - a[0], p(i)[2] - a[2]) -
            Math.hypot(p(j)[0] - a[0], p(j)[2] - a[2]),
        )[0];
      const q = target === undefined ? garden : p(target);
      const dx = q[0] - a[0],
        dz = q[2] - a[2],
        k = Math.min(1, (dt * 0.00145) / Math.max(0.001, Math.hypot(dx, dz)));
      if (t >= 12) {
        a[0] += dx * k;
        a[2] += dz * k;
        for (const i of live) {
          if (p(i)[2] < 4) continue;
          if (!p(i)[6] && near(i, a, 0.58) && !s.delay[i]) s.delay[i] = 4200;
          if (!s.delay[i]) s.score[i] += dt;
        }
      }
      break;
    }
    case "pillow": {
      const onBed = (i) =>
        Math.abs(p(i)[0] + 2.59) < 1.13 &&
        Math.abs(p(i)[2] + 2.16) < 1.52 &&
        p(i)[1] >= 3.4 &&
        p(i)[1] < 4.25;
      for (const i of active) {
        if (s.delay[i] || !onBed(i) || p(i)[4] < 0.45) continue;
        const j = active.find(
          (j) => i !== j && onBed(j) && !s.delay[j] && near(i, p(j), 0.62),
        );
        if (j === undefined) continue;
        s.score[i]++;
        s.delay[i] = 1250;
        s.delay[j] = 1800;
        emit({
          event: "bump",
          slot: j,
          angle: Math.atan2(p(j)[0] - p(i)[0], p(j)[2] - p(i)[2]),
        });
      }
      if (Math.max(...s.score) >= 5) return end();
      break;
    }
    case "box": {
      s.stage = Math.min(2, Math.floor(t / 30));
      const here = active.filter((i) => near(i, s.marks[s.stage], 1.05));
      s.holder = here.length === 1 ? here[0] : -1;
      if (s.holder >= 0) s.score[s.holder] += dt;
      break;
    }
    case "statue":
      s.alarm = t % 7 >= 4.5;
      for (const i of active) {
        if (s.finished.includes(i)) continue;
        if (s.alarm && t % 7 > 4.85 && (p(i)[4] > 0.17 || poses[i].air)) {
          if (!s.delay[i]) s.score[i] = Math.max(0, s.score[i] - 1);
          s.delay[i] = 1450;
        }
        if (!s.delay[i] && !s.alarm && near(i, s.marks[s.score[i]], 1.02)) {
          if (++s.score[i] === 3) {
            s.finished.push(i);
            return finish(true);
          }
        }
      }
      break;
  }
  if (!s.left) return end();
}
