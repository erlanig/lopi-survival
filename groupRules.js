import { games, setupParty, stepParty } from "./partyGames.js";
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
  const skins = [0, 1, 2, 3];
  const fresh = () => ({
    skins,
    swap: [],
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
  const lastCall = new Map();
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
    if (games.includes(s.mode)) {
      stepParty(s, dt, poses, finish, (m) => broadcast(g, m));
      if (s.phase === "done") return;
    } else if (["zones", "tag", "seek"].includes(s.mode)) {
      playMatch(s, dt, poses, finish);
      if (s.phase === "done") return;
    } else if (s.mode === "photo") {
      if (s.calls.every((i) => i >= 0)) {
        s.arrival = Math.min(2600, s.arrival + dt);
        s.together = valid.filter((i) => near(pos(i), s.zone, 1.28)).length;
        s.hold =
          s.arrival === 2600 && s.together === s.players.length
            ? s.hold + dt
            : 0;
        if (s.hold >= 2000) return finish(true);
      }
      if (!s.left) return finish(false);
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
      msg.type === "swap" &&
      s.phase === "free" &&
      players.includes(msg.other) &&
      msg.other !== i
    ) {
      if (s.swap[0] === msg.other && s.swap[1] === i) {
        [skins[i], skins[msg.other]] = [skins[msg.other], skins[i]];
        s.swap = [];
      } else s.swap = [i, msg.other];
      send();
      return;
    }
    if (
      msg.type === "gesture" &&
      [
        "Halo",
        "Ikuti aku",
        "Tolong",
        "Jilat",
        "Gulat",
        "Tidur",
        "Guling",
        "Mainan",
        "Garuk",
        "Intai",
      ].includes(msg.name)
    ) {
      if (s.waiting.length || Date.now() - (lastCall.get(i) ?? -Infinity) < 750)
        return;
      lastCall.set(i, Date.now());
      broadcast(g, { event: "gesture", slot: i, name: msg.name });
      return;
    }
    if (msg.type === "meow") {
      const now = Date.now(),
        q = poses[i];
      if (
        !q ||
        now - q.at > 1500 ||
        q.p[6] ||
        s.waiting.length ||
        now - (lastCall.get(i) ?? -Infinity) < 650
      )
        return;
      lastCall.set(i, now);
      if (s.mode === "quiet" && s.phase === "play") s.noise += 18;
      broadcast(g, { event: "meow", slot: i });
      if (s.mode === "photo" && s.phase === "play" && !s.calls.includes(i)) {
        const k = s.people.findIndex(
          (point, j) => s.calls[j] === -1 && near(q.p, point, 1.05),
        );
        if (k >= 0) {
          s.calls[k] = i;
          send();
        }
      }
      return;
    }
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
        ![
          ...games,
          "crown",
          "bouquet",
          "seek",
          "tag",
          "zones",
          "photo",
        ].includes(msg.mode) ||
        !["free", "done", "vote"].includes(s.phase)
      )
        return;
      state = { ...fresh(), mode: msg.mode, phase: "vote" };
      if (games.includes(msg.mode)) setupParty(state);
      if (msg.mode === "photo")
        Object.assign(state, {
          people: [
            [0.28, 0, 5.9, "Melati"],
            [3.36, 0, 8.46, "Lan"],
          ],
          zone: [1.97, 0, 7, "Jalan taman"],
          calls: [-1, -1],
          arrival: 0,
          hold: 0,
        });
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
  g.recordPose = (i, p, air = false) => {
    poses[i] = { p, air: air === true, at: Date.now() };
  };
  g.updateMembers = () => {
    const players = active();
    if (state.swap.some((i) => !players.includes(i))) state.swap = [];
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
  g.snapshot = () => state;
  g.resume = (saved) => {
    serial = saved.id;
    skins.splice(0, 4, ...saved.skins);
    state = { ...saved, skins, swap: [], inspect: 0, ready: [] };
    g.locked = ["play", "count", "done"].includes(state.phase);
    g.updateMembers();
    if (["play", "count"].includes(state.phase)) {
      last = Date.now();
      timer = setInterval(step, 125);
      timer.unref();
    }
  };
  g.dispose = () => clearInterval(timer);
}
