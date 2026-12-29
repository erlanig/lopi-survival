const zones = [
  [0, 0, 1.35, "Karpet ruang keluarga"],
  [1.97, 0, 7, "Jalan taman"],
  [3.4, 3, 0.34, "Karpet lantai atas"],
];
export function prepare(s) {
  s.turn = 0;
  s.caught = [];
  s.cooldown = 0;
  s.seeker = s.players[0];
  if (s.mode === "seek") s.grace = s.hideTime;
  if (s.mode === "zones") s.zone = zones[0];
}
export function playMatch(s, dt, poses, finish) {
  const p = (i) => poses[i]?.p;
  const fresh = (i) => poses[i] && Date.now() - poses[i].at < 1800;
  const close = (i, q, r) =>
    !!p(i) &&
    Math.abs(p(i)[1] - q[1]) < 0.44 &&
    Math.hypot(p(i)[0] - q[0], p(i)[2] - q[2]) < r;
  const active = s.players.filter((i) => fresh(i) && !p(i)[6]);
  if (s.mode === "zones") {
    const z = s.zone;
    const here = active.filter((i) => close(i, z, 1.28));
    const red = here.some((i) => i % 2 === 0),
      blue = here.some((i) => i % 2 === 1);
    s.control = red === blue ? -1 : red ? 0 : 1;
    if (s.control >= 0)
      for (const i of s.players) if (i % 2 === s.control) s.score[i] += dt;
    s.zone = zones[Math.min(2, Math.floor((90000 - s.left) / 30000))];
    if (!s.left) return finish(Math.max(...s.score) > 0);
  } else if (s.mode === "tag") {
    s.cooldown = Math.max(0, s.cooldown - dt);
    if (!s.cooldown && active.includes(s.seeker)) {
      const other = s.players.find(
        (i) => i !== s.seeker && !p(i)?.[6] && close(i, p(s.seeker), 0.56),
      );
      if (other !== undefined) {
        s.score[s.seeker]++;
        s.seeker = other;
        s.cooldown = 2300;
      }
    }
    if (!s.left || Math.max(...s.score) >= 5)
      return finish(Math.max(...s.score) > 0);
  } else if (s.mode === "seek") {
    if (s.grace > 0) {
      s.grace = Math.max(0, s.grace - dt);
      s.left = 75000;
      return;
    }
    const hunter = s.seeker;
    const hiding = () =>
      s.players.filter((i) => i !== hunter && !s.caught.includes(i));
    if (active.includes(hunter)) {
      for (const i of hiding()) {
        // A connected player in the menu remains catchable at their last position.
        if (!p(i)) continue;
        const h = p(i)[6];
        if (!close(i, p(hunter), h ? 1.32 : 0.53) || (h && s.inspect !== h))
          continue;
        s.caught.push(i);
        s.score[hunter] += 10;
      }
    }
    s.inspect = 0;
    const remaining = hiding();
    s.clue = "";
    if (s.left < 45000 && fresh(hunter) && remaining.length) {
      const nearest = remaining
        .filter(fresh)
        .sort((a, b) => distance(a) - distance(b))[0];
      function distance(i) {
        return Math.hypot(p(i)[0] - p(hunter)[0], p(i)[2] - p(hunter)[2]);
      }
      if (nearest !== undefined)
        s.clue =
          s.left < 20000
            ? distance(nearest) < 3
              ? "Dekat"
              : distance(nearest) < 9
                ? "Sedang"
                : "Jauh"
            : p(nearest)[2] > 4
              ? "Luar rumah"
              : p(nearest)[1] > 2.75
                ? "Lantai atas"
                : "Lantai bawah";
    }
    if (!s.left || !remaining.length) {
      for (const i of remaining) if (p(i)) s.score[i] += 10;
      if (++s.turn === s.players.length) return finish(true);
      s.seeker = s.players[s.turn];
      s.grace = s.hideTime;
      s.caught = [];
      s.left = 75000;
      s.clue = "";
    }
  }
}
