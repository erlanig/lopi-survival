import { create } from "zustand";
import * as T from "three";
import { d, roam, exitOnline, notify, earn, tone } from "./day";
import { sunrise } from "./morning";
import { kitten, label, put, cyl, egg } from "./model";
import { roostMotion } from "./orchard";
type Place = [number, number, number, string];
export type Round = {
  id: number;
  phase: "free" | "vote" | "count" | "play" | "done";
  mode: "free" | "bouquet" | "crown" | "seek" | "tag" | "zones" | "photo";
  calls: number[];
  people: Place[];
  arrival: number;
  hold: number;
  hideTime: number;
  grace: number;
  seeker: number;
  turn: number;
  caught: number[];
  clue: string;
  zone?: Place;
  control: number;
  cooldown: number;
  ready: number[];
  players: number[];
  waiting: number[];
  left: number;
  score: number[];
  holder: number;
  items: number[];
  flowers: Place[];
  basket: Place;
  door: Place;
  together: number;
  win?: boolean;
};
export const group = create(() => ({
  round: null as Round | null,
  photo: "",
  seats: [] as number[],
  code: "",
  slot: -1,
  count: 0,
  error: "",
  connecting: false,
  recovering: false,
}));
export const names = ["Lopi", "Iwing", "Milo", "Mochi"];
export function action(
  change:
    | { type: "meow" }
    | { type: "inspect"; spot: number }
    | { type: "hideTime"; value: number }
    | { type: "select"; mode: Round["mode"] }
    | { type: "ready"; ready: boolean },
) {
  const { round, recovering } = group.getState();
  if (round && !recovering && socket?.readyState === 1)
    socket.send(JSON.stringify({ ...change, id: round.id }));
}
export function syncDoor(index: number, open: boolean) {
  if (group.getState().slot >= 0 && socket?.readyState === 1)
    socket.send(JSON.stringify({ type: "door", index, open }));
}
export function reward(s: Round, i: number) {
  if (!s.win) return 0;
  return s.mode === "photo"
    ? 60
    : s.mode === "bouquet"
      ? 40
      : s.score[i] === Math.max(...s.score)
        ? 35
        : 15;
}

export const voices = new Map<number, number>();
let portraitUntil = 0;
export function portrait() {
  const s = group.getState().round;
  return s?.mode === "photo" &&
    s.phase === "done" &&
    s.win &&
    performance.now() < portraitUntil
    ? s
    : null;
}
export function photoRound() {
  const s = group.getState().round;
  return s?.mode === "photo" && s.phase === "play" ? s : portrait();
}
export const peers = new Map<number, number[]>(),
  crates = new Map<number, number[]>(),
  airborne = new Set<number>();
const received = new Map<number, number>();
export function freshPeer(i: number) {
  return performance.now() - (received.get(i) ?? -1e5) < 1200;
}
export const shared = {
  pilot: -1,
  lease: 0,
  velocity: [] as number[][],
  pushes: new Map<number, number>(),
};
export function worldSend(msg: object) {
  if (socket?.readyState === 1 && socket.bufferedAmount < 24000)
    socket.send(JSON.stringify(msg));
}
export function groupSeek() {
  const { round: s } = group.getState();
  return s?.mode === "seek" && s.phase === "play" ? s : null;
}
export function groupHunter() {
  return groupSeek()?.seeker === group.getState().slot;
}
export function frozen() {
  const { round: s, slot, recovering } = group.getState();
  return (
    slot >= 0 &&
    (!!portrait() ||
      recovering ||
      !!s?.waiting.length ||
      s?.phase === "count" ||
      (s?.phase === "play" &&
        s.mode === "seek" &&
        s.grace > 0 &&
        s.seeker === slot))
  );
}
export function groupContact(x: number, y: number, z: number) {
  const seek = groupSeek();
  if (seek?.caught.includes(group.getState().slot)) return true;
  for (const [i, p] of peers) {
    if (seek?.caught.includes(i)) continue;
    if (!freshPeer(i) || p[6] || Math.abs(y - p[1]) > 0.3) continue;
    if (
      Math.hypot(x - p[0], z - p[2]) <
      Math.min(0.325, Math.hypot(d.x - p[0], d.z - p[2]))
    )
      return false;
  }
  return true;
}

export function gardenDistance() {
  let range = Infinity;
  for (const [x, y, z] of peers.values())
    if (y < 2) range = Math.min(range, Math.hypot(x - 1.97, z - 4));
  return range;
}
let socket: WebSocket | undefined,
  retry = 0,
  heartbeat = 0;
let unlisten = () => {};
export function leaveGroup() {
  const was = group.getState().slot >= 0;
  const old = socket;
  socket = undefined;
  unlisten();
  clearTimeout(retry);
  clearInterval(heartbeat);
  if (old?.readyState === 1) old.send(JSON.stringify({ type: "bye" }));
  old?.close();
  voices.clear();
  portraitUntil = 0;
  peers.clear();
  crates.clear();
  received.clear();
  airborne.clear();
  shared.pushes.clear();
  shared.pilot = -1;
  shared.lease = 0;
  shared.velocity = [];
  group.setState({
    slot: -1,
    round: null,
    photo: "",
    seats: [],
    code: "",
    count: 0,
    recovering: false,
    connecting: false,
  });
  if (was) exitOnline();
}
export function openGroup(
  code: string,
  connected: () => void,
  listed = false,
  listing?: WebSocket,
) {
  leaveGroup();
  const host = !code;
  if (host)
    code = Array.from(
      crypto.getRandomValues(new Uint8Array(7)),
      (v) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[v % 32],
    ).join("");
  group.setState({ connecting: true, error: "" });
  const url = new URL("/api/room", location.href);
  url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  let attempts = 0;
  const started = performance.now();
  let lostAt = 0,
    settled = -1;
  let probe = 0,
    seen = 0;
  function presence() {
    const ws = socket;
    if (ws?.readyState !== 1 || group.getState().slot < 0) return;
    ws.send(JSON.stringify({ type: "presence", hidden: document.hidden }));
    clearTimeout(probe);
    if (!document.hidden) {
      seen = performance.now();
      ws.send(JSON.stringify({ type: "ping" }));
      probe = window.setTimeout(() => {
        if (socket === ws) ws.close();
      }, 4000);
    }
  }
  function offline() {
    if (group.getState().slot >= 0) {
      group.setState({ recovering: true });
      socket?.close();
    }
  }
  function online() {
    if (group.getState().recovering && socket?.readyState === 2) {
      clearTimeout(retry);
      dial();
    } else if (socket?.readyState === 1) presence();
    else if (group.getState().recovering && socket?.readyState === 3) {
      clearTimeout(retry);
      dial();
    }
  }
  window.addEventListener("online", online);
  window.addEventListener("offline", offline);
  document.addEventListener("visibilitychange", presence);
  unlisten = () => {
    clearTimeout(probe);
    window.removeEventListener("online", online);
    window.removeEventListener("offline", offline);
    document.removeEventListener("visibilitychange", presence);
  };
  function dial() {
    const rejoin = group.getState().slot >= 0;
    let ws: WebSocket;
    try {
      ws = socket = listing?.readyState === 1 ? listing : new WebSocket(url);
      listing = undefined;
    } catch {
      if (rejoin && performance.now() - lostAt < 120000) {
        retry = window.setTimeout(dial, 1300);
        return;
      }
      leaveGroup();
      group.setState({ error: "Server grup tidak tersedia." });
      return;
    }
    seen = performance.now();
    clearInterval(heartbeat);
    heartbeat = window.setInterval(() => {
      if (ws.readyState !== 1 || document.hidden) return;
      if (performance.now() - seen > 15000) ws.close();
      else ws.send(JSON.stringify({ type: "ping" }));
    }, 4000);
    const timeout = setTimeout(() => {
      ws.close();
    }, 10000);
    const join = () =>
      ws.send(
        JSON.stringify({
          group: true,
          host: host && !rejoin,
          code,
          token,
          rejoin,
          listed,
        }),
      );
    if (ws.readyState === 1) join();
    else ws.onopen = join;
    ws.onmessage = (e) => {
      if (ws !== socket) return;
      clearTimeout(probe);
      seen = performance.now();
      const msg = JSON.parse(e.data);
      if (msg.event === "seat") {
        clearTimeout(timeout);
        group.setState({ slot: msg.slot, code, connecting: false });
        if (document.hidden) presence();
        if (rejoin) {
          lostAt = 0;
          group.setState({ recovering: false });
          notify("Terhubung kembali ke grup");
          return;
        }
        connected();
        roam();
        sunrise();
        d.x = -1.38 + 0.82 * msg.slot;
        d.z = 0.59;
        d.crate = [
          [-1.4, -0.52, 1.32, 2.28][msg.slot],
          msg.slot === 3 ? 0 : 0.031,
          1.39,
          0,
        ];
        d.y = 0;
        notify(names[msg.slot] + " • Kode grup " + code);
      }
      if (msg.event === "members") {
        group.setState({ seats: msg.seats, count: msg.seats.length });
        for (const i of peers.keys())
          if (!msg.seats.includes(i)) {
            peers.delete(i);
            crates.delete(i);
            airborne.delete(i);
            received.delete(i);
            shared.pushes.delete(i);
            voices.delete(i);
          }
      }
      if (msg.event === "round") {
        const s: Round = msg.round;
        const { slot, round } = group.getState();
        if (
          s.phase === "done" &&
          settled !== s.id &&
          s.players.includes(slot)
        ) {
          settled = s.id;
          if (s.mode === "photo" && s.win)
            portraitUntil = performance.now() + 5500;
          const amount = reward(s, slot);
          if (amount) earn(amount);
          notify(
            s.win
              ? (s.mode === "bouquet"
                  ? "Melati tersenyum menerima buket!"
                  : s.mode === "photo"
                    ? "Foto keluarga siap disimpan!"
                    : "Ronde selesai") +
                  " +" +
                  amount +
                  " koin"
              : "Waktu habis",
          );
        }
        if (s.mode === "photo" && s.phase === "play" && round?.id === s.id) {
          for (let k = 0; k < 2; k++)
            if (round.calls[k] === -1 && s.calls[k] >= 0) {
              notify(
                k === 0
                  ? "Melati • Iya, aku ikut!"
                  : "Lan • Sebentar, aku bawa bunganya!",
              );
              tone(670, 0.23, 920);
            }
        }
        if (s.phase === "vote" && round?.id !== s.id)
          notify("Permainan baru • Tekan tombol grup untuk siap");
        if (
          s.phase === "play" &&
          (round?.phase !== "play" ||
            (s.mode === "seek" && s.turn !== round.turn))
        ) {
          d.hidden = 0;
          d.sleep = 0;
          d.carried = false;
          if (s.mode === "seek")
            notify(
              names[s.seeker] +
                " jadi pencari • " +
                (s.turn + 1) +
                "/" +
                s.players.length,
            );
        }
        if (
          s.phase === "play" &&
          s.mode === "seek" &&
          s.caught.includes(slot) &&
          !round?.caught.includes(slot)
        ) {
          d.hidden = 0;
          notify("Kamu ditemukan! Tunggu giliran berikutnya.");
        }
        if (
          s.phase === "play" &&
          s.mode === "tag" &&
          s.seeker !== round?.seeker
        )
          notify(names[s.seeker] + " mengejar!");
        group.setState(
          round?.id !== s.id && s.mode === "photo"
            ? { round: s, photo: "" }
            : { round: s },
        );
      }
      if (msg.event === "meow" && msg.slot !== group.getState().slot) {
        const p = peers.get(msg.slot);
        if (p) {
          const range = Math.hypot(d.x - p[0], d.y - p[1], d.z - p[2]);
          voices.set(msg.slot, performance.now());
          if (range < 6)
            tone(470 + msg.slot * 42, 0.42, 860, 0.06 * (1 - range / 6));
        }
      }
      if (msg.event === "authority") {
        shared.pilot = msg.pilot;
        shared.lease = msg.lease;
        shared.pushes.clear();
      }
      if (
        (msg.event === "authority" ||
          (msg.event === "world" && msg.lease === shared.lease)) &&
        msg.frame
      ) {
        d.objects = msg.frame.objects;
        d.fallen = msg.frame.fallen;
        shared.velocity = msg.frame.velocity;
      }
      if (msg.event === "pushProp") shared.pushes.set(msg.slot, msg.index);
      if (msg.event === "pose" && msg.slot !== group.getState().slot) {
        peers.set(msg.slot, msg.pose);
        received.set(msg.slot, performance.now());
        if (msg.crate) crates.set(msg.slot, msg.crate);
        if (msg.air) airborne.add(msg.slot);
        else airborne.delete(msg.slot);
      }
      if (msg.event === "doors") d.doors = msg.value;
    };
    ws.onclose = (e) => {
      clearTimeout(timeout);
      if (socket !== ws) return;
      const active = group.getState().slot >= 0;
      if (
        !active &&
        !host &&
        [4004, 1006, 1013].includes(e.code) &&
        attempts < 6 &&
        performance.now() - started < 12000
      ) {
        clearInterval(heartbeat);
        retry = window.setTimeout(dial, 300 * ++attempts + Math.random() * 300);
        return;
      }
      if (active && e.code !== 4010 && e.code !== 1008) {
        lostAt ||= performance.now();
        if (performance.now() - lostAt < 120000) {
          group.setState({ recovering: true });
          retry = window.setTimeout(dial, 1300);
          return;
        }
      }
      leaveGroup();
      group.setState({
        error:
          e.code === 4010
            ? "Waktu menunggu habis. Masuk lagi lewat daftar grup."
            : e.code === 4003
              ? "Grup sudah penuh."
              : e.code === 4009
                ? "Ronde sedang berlangsung. Tunggu sampai grup kembali ke jelajah bebas."
                : e.code === 4004
                  ? "Grup tidak ditemukan. Periksa kode grup."
                  : "Koneksi grup terputus.",
      });
      if (active) {
        connected();
        notify(group.getState().error);
      }
    };
  }
  dial();
}
export function groupCats(scene: T.Scene, local: ReturnType<typeof kitten>) {
  const me = group.getState().slot;
  if (me < 0) return;
  const cats = names.map((name, i) => {
    if (i === me) return;
    const cat = kitten(scene, i % 2 === 1, true, i === 0);
    const tag = label(
      scene,
      name,
      0,
      0,
      0,
      0.34,
      i > 1 ? "#bb6740" : "#23695c",
      "#fff5dc",
    );
    return {
      cat,
      tag,
      speed: 0,
      tilt: 0,
      nest: roostMotion(),
      anchor: new T.Vector3(),
    };
  });

  const crown = put(scene, new T.Group());
  cyl(crown, "#ffa01d", 0, 0, 0, 0.125, 0.064);
  for (let i = 0; i < 7; i++) {
    const a = (i * 2 * Math.PI) / 7;
    const x = 0.1 * Math.cos(a),
      z = 0.1 * Math.sin(a);
    egg(crown, "#ffcf33", x, 0.035, z, 0.033, 0.068, 0.033);
    egg(crown, "#ec3660", x, 0.104, z, 0.018);
  }
  const blooms = ["#fd4375", "#ffab19", "#bd74fe", "#ff7099"].map((color) => {
    const stem = put(scene, new T.Group());
    cyl(stem, "#308055", 0, 0.115, 0, 0.011, 0.23);
    egg(stem, "#3a9953", 0.04, 0.09, 0, 0.065, 0.026, 0.023).rotation.z = 0.48;
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      egg(
        stem,
        color,
        0.082 * Math.cos(a),
        0.235 + 0.082 * Math.sin(a),
        0,
        0.063,
        0.063,
        0.035,
      );
    }
    egg(stem, "#ffe05e", 0, 0.235, 0.027, 0.057);
    return stem;
  });
  const vase = put(scene, new T.Group());
  egg(vase, "#658f92", 0, 0.134, 0, 0.159, 0.17, 0.159);
  cyl(vase, "#c8ede3", 0, 0.232, 0, 0.105, 0.09);
  cyl(vase, "#f2bc6b", 0, 0.288, 0, 0.113, 0.025);
  const goal = label(scene, "Buket untuk Melati", 0, 0, 0, 1.22);
  const finish = label(scene, "Berkumpul di sini", 0, 0, 0, 1.3);
  const calls = ["Melati", "Lan"].map((name) =>
    label(scene, name + " · Meong", 0, 0, 0, 1.1),
  );
  const zone = put(
    scene,
    new T.Mesh(
      new T.RingGeometry(1.18, 1.28, 56),
      new T.MeshBasicMaterial({ side: T.DoubleSide, color: "#ffe789" }),
    ),
  );
  zone.rotation.x = -Math.PI / 2;
  zone.visible = false;
  let timer = 0;

  return (
    dt: number,
    camera: T.Camera,
    a: number,
    v: number,
    tilt: number,
    air: boolean,
    floor: (x: number, y: number, z: number) => number,
  ) => {
    timer += dt;
    if (
      timer >= 0.064 &&
      socket?.readyState === 1 &&
      socket.bufferedAmount < 24000
    ) {
      timer = 0;
      socket.send(
        JSON.stringify({
          pose: [d.x, d.y, d.z, a, v, tilt, d.hidden],
          crate: d.crate,
          air,
        }),
      );
    }
    cats.forEach((c, i) => {
      if (!c) return;
      const p = peers.get(i),
        o = c.cat.root;
      c.tag.visible = o.visible =
        !!p && (!p[6] || p[6] === 9) && !groupSeek()?.caught.includes(i);
      if (!p || !o.visible) return;
      const [x, y, z, angle, speed, climb, h] = p;
      const dest = new T.Vector3(x, y, z),
        k = 1 - Math.exp(-dt * 19);
      c.anchor.lerp(dest, c.anchor.distanceTo(dest) > 2 ? 1 : k);
      o.position.copy(c.anchor);
      o.rotation.y +=
        Math.atan2(
          Math.sin(angle - o.rotation.y),
          Math.cos(angle - o.rotation.y),
        ) * k;
      c.speed += (speed - c.speed) * k;
      c.tilt += (climb - c.tilt) * k;
      o.rotation.x = (c.tilt * Math.PI) / 2;
      c.nest(o, h === 9, dt);
      if (d.t - d.meowAt < 0.55 && Math.hypot(d.x - x, d.z - z, d.y - y) < 2.6)
        c.cat.greet(d.x, d.z);
      c.cat.animate(
        d.t,
        c.speed,
        dt,
        airborne.has(i),
        performance.now() - (voices.get(i) ?? -10000) < 550 ? "Meong" : "",
        h === 9,
        0,
        c.tilt,
        floor,
      );
      c.tag.visible = !h && !groupSeek();
      c.tag.position.copy(o.position);
      c.tag.position.y += 0.6;
      c.tag.quaternion.copy(camera.quaternion);
    });
    const s = group.getState().round;
    const playing = s?.phase === "play" || s?.phase === "count";
    const mark = (o: T.Object3D, place: Place, h: number) => {
      o.position.set(place[0], place[1] + h, place[2]);
    };
    function attach(o: T.Object3D, id: number) {
      const owner = id === me ? local : cats[id]?.cat;
      if (!owner) {
        o.visible = false;
        return;
      }
      if (o.parent !== owner.head) owner.head.add(o);
      if (o === crown) {
        o.position.set(0, 0.13, 0);
        o.scale.setScalar(0.78);
        o.rotation.set(0, 0, -0.1);
      } else {
        o.position.set(-0.04, -0.056, -0.139);
        o.rotation.set(0, 0, -1.34);
        o.scale.setScalar(0.83);
      }
    }
    function ground(o: T.Object3D) {
      if (o.parent !== scene) scene.add(o);
      o.scale.setScalar(1);
      o.rotation.set(0, 0, 0);
    }
    vase.visible = crown.visible = goal.visible = finish.visible = false;
    for (const flower of blooms) flower.visible = false;
    calls.forEach((o) => (o.visible = false));
    zone.visible = false;
    if (portrait() && s) {
      s.players.forEach((n, k) => {
        const model = n === me ? local : cats[n]?.cat;
        if (!model) return;
        const o = model.root;
        model.poseForPhoto(k % 2 ? 1 : -1);
        if (cats[n]) cats[n]!.tag.visible = false;
        const dx = (k - (s.players.length - 1) / 2) * 0.39;
        o.visible = true;
        o.position.set(1.97 + dx, 0.032, 7.23);
        o.rotation.set(0, Math.PI - dx * 0.31, 0);
      });
      return;
    }
    if (!playing || !s) return;
    if (s.mode === "photo" && s.zone) {
      const both = s.calls.every((n) => n >= 0);
      calls.forEach((o, k) => {
        o.visible = !both && s.calls[k] < 0;
        mark(o, s.people[k], 1.98);
        o.quaternion.copy(camera.quaternion);
      });
      zone.visible = both;
      mark(zone, s.zone, 0.054);
      zone.material.color.set(s.hold ? "#81ffb8" : "#ffc34f");
      return;
    }
    if (s.mode === "zones" && s.zone) {
      zone.visible = true;
      mark(zone, s.zone, 0.052);
      zone.material.color.set(
        s.control === 0 ? "#ff3464" : s.control === 1 ? "#30bdff" : "#ffcf43",
      );
      return;
    }
    if (s.mode === "tag") {
      if (s.seeker >= 0) {
        crown.visible = true;
        attach(crown, s.seeker);
      }
      return;
    }
    if (s.mode === "seek") return;
    if (s.mode === "crown") {
      crown.visible = true;
      if (s.holder < 0) {
        ground(crown);
        mark(crown, s.door, 0.48);
        crown.rotation.y = d.t * 2;
      } else attach(crown, s.holder);
      return;
    }
    const done = s.items.every((n) => n === -2);
    vase.visible = true;
    mark(vase, s.basket, 0);
    goal.visible = !done;
    finish.visible = done;
    mark(goal, s.basket, 0.86);
    mark(finish, s.door, 0.9);
    goal.quaternion.copy(camera.quaternion);
    finish.quaternion.copy(camera.quaternion);
    blooms.forEach((flower, j) => {
      flower.visible = true;
      const id = s.items[j];
      if (id >= 0) {
        attach(flower, id);
        return;
      }
      ground(flower);
      if (id === -2) {
        mark(flower, s.basket, 0.28);
        flower.position.x += (j - 1.5) * 0.043;
        flower.position.y += (j % 2) * 0.055;
      } else if (id < 0)
        mark(flower, s.flowers[j], 0.12 + 0.05 * Math.sin(d.t * 3 + j));

      flower.quaternion.copy(camera.quaternion);
      flower.rotateZ(
        id === -2 ? (1.5 - j) * 0.39 : 0.16 * Math.sin(j * 3 + d.t * 2),
      );
    });
  };
}
