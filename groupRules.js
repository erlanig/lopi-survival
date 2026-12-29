import { prepare, playMatch } from "./groupMatches.js";
// One simulation per room. Positions come from the clients, but only the
// server assigns shared objects, advances the clock and settles the score.
const flowers = [
  [-1.49, 0, 9.99, "Kebun"],
  [0.28, 0, 5.9, "Rumput"],
  [5.7, 0, 5.78, "Depan Raize"],
  [3.4, 3, 0.34, "Karpet atas"],
];
const basket = [0.69, 0, 2.53, "Sofa"];
const door = [1.97, 0, 3.25, "Pintu taman"];
const near = (p, q, r) =>
  Math.abs(p[1] - q[1]) < 0.56 && Math.hypot(p[0] - q[0], p[2] - q[2]) < r;
export function setupGroup(g, broadcast, changed) {
  let serial = 0,
    timer,
    last,
    lock = 0,
    contacts = new Set();
  const fresh = () => ({
    id: ++serial,
    mode: "free",
    phase: "free",
    ready: [],
    hideTime: 30000,
    grace: 0,
    seeker: -1,
    turn: 0,
    caught: [],
    clue: "",
    control: -1,
    players: [],
    score: [0, 0, 0, 0],
    left: 0,
    holder: -1,
    items: [-1, -1, -1, -1],
    flowers,
    basket,
    door,
    waiting: [],
    together: 0,
  });
  let state = fresh();
  const active = () => g.seats.flatMap((s, i) => (s ? [i] : []));
  const send = () => broadcast(g, { event: "round", round: state });
  const poses = [];
  let resumeBy = 0;
  const reset = () => {
    clearInterval(timer);
    state = fresh();
    g.locked = false;
    changed();
    send();
  };
  const finish = (win) => {
    clearInterval(timer);
    state.phase = "done";
    state.grace = 0;
    state.win = win;
    state.left = 0;
    send();
  };
  function step(now = Date.now()) {
    const s = state,
      dt = Math.max(0, Math.min(500, now - last));
    last = now;
    if (s.waiting.length) return;
    if (
      s.phase === "play" &&
      s.players.some((i) => !poses[i]) &&
      now < resumeBy
    )
      return;
    if (s.phase === "count") {
      s.left -= dt;
      if (s.left <= 0) {
        s.phase = "play";
        s.left =
          s.mode === "bouquet" ? 180000 : s.mode === "seek" ? 75000 : 90000;
      }
      send();
      return;
    }
    if (s.phase !== "play") return;
    const valid = s.players.filter(
      (i) => poses[i] && now - poses[i].at < 1500 && !poses[i].p[6],
    );
    const pos = (i) => poses[i].p;
    s.left = Math.max(0, s.left - dt);
    if (["zones", "tag", "seek"].includes(s.mode)) {
      playMatch(s, dt, poses, finish);
      if (s.phase === "done") return;
    } else if (s.mode === "crown") {
      if (!valid.includes(s.holder)) s.holder = -1;
      if (s.holder < 0) {
        const i = valid.find((i) => near(pos(i), door, 0.8));
        if (i !== undefined) {
          s.holder = i;
          lock = now + 1800;
          contacts.clear();
        }
      }
      if (s.holder >= 0) {
        const close = valid.filter(
          (i) => i !== s.holder && near(pos(i), pos(s.holder), 0.62),
        );
        const next = close.find((i) => !contacts.has(i));
        if (now >= lock && next !== undefined) {
          s.holder = next;
          lock = now + 1800;
          contacts.clear();
        } else contacts = new Set(close);
        s.score[s.holder] += dt;
        if (s.score[s.holder] >= 30000) return finish(true);
      }
      if (!s.left) return finish(Math.max(...s.score) > 0);
    } else {
      for (const i of valid) {
        const j = s.items.indexOf(i);
        if (j >= 0) {
          if (near(pos(i), basket, 0.9)) {
            s.items[j] = -2;
            s.score[i]++;
          }
        } else {
          const k = flowers.findIndex(
            (f, k) => s.items[k] === -1 && near(pos(i), f, 0.82),
          );
          if (k >= 0) s.items[k] = i;
        }
      }
      if (s.items.every((i) => i === -2)) {
        s.together = valid.filter((i) => near(pos(i), door, 1.4)).length;
        if (s.together === s.players.length) return finish(true);
      }
      if (!s.left) return finish(false);
    }
    send();
  }
  g.roundAction = (i, msg) => {
    const s = state,
      players = active();
    if (msg.id !== s.id) return;
    if (
      msg.type === "inspect" &&
      s.phase === "play" &&
      s.mode === "seek" &&
      !s.grace &&
      s.seeker === i &&
      Number.isInteger(msg.spot) &&
      !s.waiting.length
    ) {
      s.inspect = msg.spot;
      return;
    }
    if (
      msg.type === "hideTime" &&
      i === players[0] &&
      s.phase === "vote" &&
      s.mode === "seek" &&
      [20000, 30000, 60000].includes(msg.value)
    ) {
      s.hideTime = msg.value;
      s.ready = [];
      send();
      return;
    }
    if (msg.type === "select" && i === players[0]) {
      if (msg.mode === "free") return reset();
      if (
        !["crown", "bouquet", "seek", "tag", "zones"].includes(msg.mode) ||
        !["free", "done", "vote"].includes(s.phase)
      )
        return;
      state = { ...fresh(), mode: msg.mode, phase: "vote" };
      g.locked = false;
      changed();
      send();
    } else if (msg.type === "ready" && s.phase === "vote") {
      s.ready = s.ready.filter((n) => n !== i);
      if (msg.ready === true) s.ready.push(i);
      if (
        players.length >= (s.mode === "zones" ? 4 : 2) &&
        players.every((n) => !g.seats[n]?.away && s.ready.includes(n)) &&
        g.tokens.filter(Boolean).length === players.length
      ) {
        s.phase = "count";
        s.players = players;
        prepare(s);
        s.left = 3000;
        g.locked = true;
        changed();
        last = Date.now();
        timer = setInterval(step, 125);
        timer.unref();
      }
      send();
    }
  };
  g.recordPose = (i, p) => {
    poses[i] = { p, at: Date.now() };
  };
  g.updateMembers = () => {
    const players = active();
    for (let i = 0; i < 4; i++)
      if (!players.includes(i) || g.seats[i]?.away) poses[i] = undefined;
    if (state.waiting.length) resumeBy = Date.now() + 2500;
    state.ready = state.ready.filter(
      (i) => players.includes(i) && !g.seats[i]?.away,
    );
    state.waiting = state.players.filter(
      (i) =>
        !players.includes(i) ||
        (["play", "count"].includes(state.phase) && g.seats[i]?.away),
    );
    if (state.waiting.some((i) => !g.tokens[i])) return reset();
    if (state.phase === "vote" && state.ready.length === players.length)
      state.ready = [];
    send();
  };
  g.dispose = () => clearInterval(timer);
}
