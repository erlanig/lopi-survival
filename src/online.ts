import {
  cooperative,
  laser,
  pairs,
  deliveries,
  red,
  coins,
  trail,
  nearSpot,
  zoneAt,
  duration,
} from "./activities";
import { syncDoor } from "./party";
import { vases, vaseKey } from "./flowers";
import { atRoost, fruit } from "./orchard";
import { adventure, catalog, playAdventure } from "./adventures";
import { earn, badge, profile } from "./day";
import { defaults, settings, type Rules } from "./session";
import { relay } from "./relay";
import { create } from "zustand";
import type { Peer, DataConnection } from "peerjs";
import { ui, d, enterOnline, exitOnline, mode, notify, tone } from "./day";

export const games = [
  "Kejar-kejaran",
  "Petak umpet",
  "Usil bareng",
  "Buru koin",
  "Reli rumah",
  "Rebut zona",
  "Bola taman",
  "Kejar laser",
  "Dua sahabat",
  "Lampu merah",
  "Kurir kardus",
  "Raja halaman",
  ...catalog.map((x) => x[0]),
];
export const rules = [
  "Sentuh teman untuk mencetak poin dan bertukar peran. Raih 5 poin atau unggul saat waktu habis.",
  "Bergantian mencari. Durasi dan petunjuk mengikuti pengaturan room. Sentuh teman atau periksa kardus, mobil dan kandang burung di atas pohon dengan E. Makin cepat, makin tinggi skormu.",
  "Jatuhkan gelas di dapur, pulpen di meja kerja dan tisu di rak dekat sofa. Salah satu kucing juga harus mengeong dekat pemilik di pintu. Keduanya harus ikut beraksi!",
  "Kumpulkan koin di rumah dan halaman. Setiap keping hanya bisa direbut sekali.",
  "Ikuti cincin emas dari pintu taman hingga kamar tidur. Yang pertama mencapai tujuh pos menang.",
  "Berdiri sendirian di lingkaran berwarna untuk mencetak poin. Zona berpindah setiap 25 detik.",
  "Dorong bola ke gawang lawan di taman. Raih tiga gol atau unggul saat waktu habis.",
  "Kejar laser di taman. Setiap setengah detik di dalam cahaya merah bernilai satu poin.",
  "Kerja sama! Berdiri bersamaan di cincin masing-masing. Selesaikan empat tahap dari karpet sampai lantai dua.",
  "Pungut koin saat hijau. Saat merah, berhenti! Bergerak mengurangi satu poin tiap detik setelah aba-aba.",
  "Ambil kardusmu dengan Q atau tombol Bawa kardus. Bawa melewati lima pos di taman. Yang pertama tiba menang.",
  "Iwing memegang mahkota pertama. Sentuh pemegang untuk merebutnya. Setiap detik memegang mahkota bernilai satu poin. Kebal dua detik setelah direbut.",
  ...catalog.map((x) => x[2]),
];
import { shelters } from "./shelters";
export const nooks: [number, number, number, string][] = [
  [4.72, 0, -2.34, "gorden lorong"],
  [-2.47, 3, -4.27, "gorden kamar"],
  [1, 0, 29.6, "bangku kolam"],
  [8, 0, 29.6, "bangku lampion"],
  [5, 0, 31.85, "peti harta"],
  ...shelters,
];
export function nook(p: { x: number; y: number; z: number }) {
  return nooks.findIndex(
    ([x, y, z]) =>
      Math.abs(p.y - y) < 0.24 && Math.hypot(p.x - x, p.z - z) < 1.01,
  );
}
export const boxes = [
  [2.94, 1.05],
  [1.54, -2.82],
];
function nearby(p: { x: number; y: number; z: number }) {
  return p.y < 0.1
    ? boxes.findIndex(([x, z]) => Math.hypot(p.x - x, p.z - z) < 0.94) + 1
    : 0;
}
export const handles = [
  [4.53, 8.24],
  [4.53, 9.34],
  [6.77, 8.24],
  [6.77, 9.34],
  [5.65, 10.84],
];
export function carSpot(p: { x: number; y: number; z: number }) {
  if (p.y > 0.34) return -1;
  let best = 0.91,
    index = -1;
  handles.forEach(([x, z], i) => {
    const distance = Math.hypot(p.x - x, p.z - z);
    if (distance < best) {
      best = distance;
      index = i;
    }
  });
  return index;
}
export function doors() {
  return net.active ? net.match.doors : d.doors;
}
export function moveDoor(index: number, open: boolean) {
  if (index < 0 || index > 5) return;
  if (!net.active) syncDoor(index, open);
  const obj = net.active ? net.match : d;
  if (net.active && !net.host) send("door", { index, open });
  obj.doors = open ? obj.doors | (1 << index) : obj.doors & ~(1 << index);
  tone(open ? 240 : 145, 0.22, 80);
}
export function hidden() {
  return net.active ? net.local.hide : d.hidden;
}
export function conceal(n: number) {
  if (net.active) net.local.hide = n;
  else d.hidden = n;
}
export function searchVehicle(spot: number) {
  if (net.host) checkBox(spot);
  else send("search", spot);
}
let searched = false;
export function hidingPrompt() {
  if (!net.active || net.game !== 1 || blind()) return "";
  if (net.local.hide) return "Keluar kardus";
  if (!nearby(d)) return "";
  return net.match.seeker === net.slot ? "Periksa kardus" : "Sembunyi";
}
function checkBox(index = 0) {
  const hunter = net.match.seeker;
  const target = hunter === 0 ? net.remote : net.local;
  const seeker = hunter === 0 ? d : net.remote;
  const spot =
    index >= 10
      ? nook(seeker) === index - 10
        ? index
        : 0
      : index === 9
        ? atRoost(seeker)
          ? 9
          : 0
        : index === 8
          ? Math.hypot(seeker.x - target.x, seeker.z - target.z) < 0.91
            ? 8
            : 0
          : index >= 3
            ? carSpot(seeker) === index - 3
              ? index
              : 0
            : nearby(seeker);
  if (spot && target.hide === spot) searched = true;
  else if (hunter === 0) notify("Kosong!");
  else send("empty");
}
export function hideAction(id: string) {
  if (!id || id !== hidingPrompt()) return false;
  if (id === "Periksa kardus") {
    if (net.host) checkBox();
    else send("search");
  } else net.local.hide = net.local.hide ? 0 : nearby(d);
  tone();
  return true;
}
const initial = {
  page: "closed",
  host: false,
  code: "",
  linked: false,
  ready: false,
  iwing: false,
  game: 0,
  error: "",
  status: "",
  serial: 0,
  route: "",
  ping: 0,
  recovering: false,
  recoverUntil: 0,
  wantsReplay: false,
  otherReplay: false,
  listed: false,
  seek: defaults,
  proposal: -1,
};
export const room = create(() => ({ ...initial }));
const patch = room.setState;
export const invited =
  new URLSearchParams(location.search).get("room")?.toUpperCase() || "";
export const valid = (code: string) => /^[A-Z2-9]{7}$/.test(code);
export const invite = () => location.origin + "/?room=" + room.getState().code;
const pose = () => ({
  x: 0,
  y: 0,
  z: 0,
  a: 0,
  v: 0,
  air: false,
  disguise: 0,
  wantsLift: false,
  climb: 0,
  low: false,
  act: "",
  hide: 0,
  crate: [0, 0, 0, -1],
});
const poses: { at: number; p: ReturnType<typeof pose> }[] = [];
export function visualPose() {
  const now = performance.now() - 72;
  while (poses.length > 2 && poses[1].at <= now) poses.shift();
  if (poses.length < 2) return net.remote;
  const [a, b] = poses;
  const f = Math.max(0, Math.min(1, (now - a.at) / Math.max(1, b.at - a.at)));
  const blend = (x: number, y: number) => x + (y - x) * f,
    delta = b.p.a - a.p.a;
  return {
    ...b.p,
    x: blend(a.p.x, b.p.x),
    y: blend(a.p.y, b.p.y),
    climb: blend(a.p.climb || 0, b.p.climb || 0),
    z: blend(a.p.z, b.p.z),
    a: a.p.a + f * Math.atan2(Math.sin(delta), Math.cos(delta)),
  };
}
function round() {
  return {
    time: 0,
    extra: adventure(),
    doors: 0,
    points: [0, 0],
    found: [] as number[],
    zoneTick: 0,
    goal: 0,
    seeker: 0,
    opener: 0,
    until: 3,
    seek: { ...defaults },
    clue: 0,
    turn: 0,
    apart: true,
    meow: false,
    actors: 0,
    fallen: [] as string[],
    objects: [] as number[][],
    message: "",
    seq: 0,
    done: false,
  };
}
export const net = {
  peek: false,
  active: false,
  host: false,
  game: 0,
  iwing: false,
  slot: 0,
  remote: pose(),
  local: pose(),
  match: round(),
  sent: 0,
  paid: 0,
  otherReady: false,
  localReady: false,
  started: false,
  hit: null as null | ((id: string) => void),
};
const seatKey = "lopi.duo.1";
const resumeWindow = 600000;
let recovery = "";
function discardSnapshot() {
  try {
    sessionStorage.removeItem(seatKey);
  } catch {}
  try {
    const item = localStorage.getItem(seatKey);
    if (item && JSON.parse(item).token === seatToken)
      localStorage.removeItem(seatKey);
  } catch {}
}
function storeSnapshot(value: string) {
  try {
    sessionStorage.setItem(seatKey, value);
  } catch {}
  try {
    localStorage.setItem(seatKey, value);
  } catch {}
}
let seatToken = "",
  checkpointTimer = 0;
function clearSeat() {
  clearInterval(checkpointTimer);
  discardSnapshot();
  seatToken = recovery = "";
}
export function checkpoint() {
  const s = room.getState();
  if (
    !seatToken ||
    !s.linked ||
    s.route !== "server" ||
    !net.active ||
    net.match.done ||
    !net.started ||
    s.recovering
  )
    return;
  const { code, host, game, serial, listed, iwing, seek } = s;
  const { x, y, z, yaw, crate } = d;
  try {
    storeSnapshot(
      JSON.stringify({
        recovery,
        time: Date.now(),
        token: seatToken,
        code,
        host,
        game,
        serial,
        listed,
        iwing,
        seek,
        position: { x, y, z, yaw, crate },
        local: net.local,
        remote: net.remote,
        match: net.match,
        play: ui.getState().mode === "play",
      }),
    );
  } catch {}
}
type Snapshot = {
  recovery?: string;
  time: number;
  token: string;
  code: string;
  host: boolean;
  game: number;
  serial: number;
  listed: boolean;
  iwing: boolean;
  seek: Rules;
  position: Pick<typeof d, "x" | "y" | "z" | "yaw" | "crate">;
  local: typeof net.local;
  remote: typeof net.remote;
  match: typeof net.match;
  play: boolean;
};
function readBackup(tab: boolean) {
  try {
    const store = tab ? sessionStorage : localStorage;
    const raw = store.getItem(seatKey);
    if (!raw) return;
    const b: Snapshot = JSON.parse(raw);
    if (
      !Number.isFinite(b.time) ||
      Date.now() - b.time > resumeWindow ||
      b.time > Date.now() + 5000 ||
      !valid(b.code) ||
      !Number.isInteger(b.game) ||
      !games[b.game] ||
      !Number.isInteger(b.serial) ||
      typeof b.host !== "boolean" ||
      typeof b.iwing !== "boolean" ||
      !b.match ||
      b.match.done ||
      !b.position ||
      ![
        b.position.x,
        b.position.y,
        b.position.z,
        b.position.yaw,
        b.match.time,
      ].every(Number.isFinite) ||
      !b.local ||
      !b.remote ||
      !Array.isArray(b.match.objects) ||
      !Array.isArray(b.match.points) ||
      !/^[0-9a-f]{32}$/.test(b.token)
    ) {
      store.removeItem(seatKey);
      return;
    }
    return b;
  } catch {
    return;
  }
}
export function savedMatch() {
  const b = readBackup(false);
  return b
    ? {
        game: games[b.game],
        cat: b.iwing ? "Iwing" : "Lopi",
        until: b.time + resumeWindow,
      }
    : null;
}
export function resumeMatch() {
  const b = readBackup(false);
  if (!b) return patch({ error: "Waktu untuk melanjutkan sudah habis." });
  openRoom(b.host, b.code, b.listed, b);
}
export function recoverTab() {
  if (
    performance
      .getEntriesByType("navigation")
      .some((n) => (n as PerformanceNavigationTiming).type !== "reload")
  )
    return false;
  const backup = readBackup(true);
  if (!backup) return false;
  openRoom(backup.host, backup.code, backup.listed, backup);
  return true;
}
let probeTimer = 0;
let server: ReturnType<typeof relay> | undefined;
let peer: Peer | undefined,
  link: DataConnection | undefined,
  timeout = 0,
  epoch = 0,
  heartbeat = 0,
  lastSeen = 0;
function send(type: string, data?: unknown) {
  if (link?.open) link.send({ type, data });
  else server?.send(type, data);
}
function dispose() {
  clearSeat();
  epoch++;
  clearInterval(probeTimer);
  server?.stop();
  server = undefined;
  clearTimeout(timeout);
  clearInterval(heartbeat);
  const old = peer;
  peer = undefined;
  link = undefined;
  old?.destroy();
  if (net.active) {
    net.active = false;
    net.hit = null;
    exitOnline();
  }
}
export function leave(page = "closed", error = "") {
  send("bye");
  dispose();
  patch({ ...initial, page, error });
  if (invited && location.search)
    history.replaceState(null, "", location.pathname);
}
export function lobby() {
  patch({ page: "setup", error: "" });
}
export function choose(
  game: number,
  iwing: boolean,
  seek = room.getState().seek,
) {
  if (!room.getState().host || net.active) return;
  patch({ game, iwing, seek, ready: false });
  send("options", { game, iwing, seek });
}
export function ready() {
  patch({ ready: true, status: "Menunggu pembuat room memulai…" });
  send("ready");
}
let campaignDay = 1;
export function configure(seek: Rules) {
  const s = room.getState();
  if (!s.host) return;
  if (net.active) patch({ seek: settings(seek) });
  else choose(s.game, s.iwing, settings(seek));
}
export function propose(id: number) {
  if (!net.host && net.active) {
    send("suggest", id);
    patch({ proposal: id });
  }
}

export function voteReplay() {
  const s = room.getState();
  if (!net.active || !net.match.done || s.recovering) return;
  patch({ wantsReplay: !s.wantsReplay });
  send("rematch", { serial: s.serial, ready: !s.wantsReplay });
  checkReplay();
}
function checkReplay() {
  const s = room.getState();
  if (
    net.host &&
    net.match.done &&
    s.wantsReplay &&
    s.otherReplay &&
    !s.recovering
  )
    switchGame(net.game, s.seek, true);
}
export const swapsRole = (id: number) => [0, 1, 15, 23].includes(id);
export function switchGame(
  id: number,
  seek = room.getState().seek,
  swap = false,
) {
  if (!net.active || !Number.isInteger(id) || id < 0 || id >= games.length)
    return;
  const s = room.getState();
  const first = swap && swapsRole(id) ? 1 - (net.match.opener ?? 0) : undefined;
  if (net.host) send("switch", { id, seek, swap, serial: s.serial });
  net.active = false;
  net.hit = null;
  patch({
    game: id,
    seek,
    proposal: -1,
    ready: true,
    iwing: swap && !swapsRole(id) ? !s.iwing : s.iwing,
  });
  begin(first);
}
export function begin(first?: number) {
  const s = room.getState();
  if (!s.linked || !s.ready || net.active) return;
  searched = false;
  poses.length = 0;
  if (room.getState().page !== "playing") campaignDay = d.day;
  const seeker =
    first === 0 || first === 1
      ? first
      : s.game !== 1
        ? 0
        : s.seek.first === 2
          ? Math.floor(Math.random() * 2)
          : s.seek.first;
  if (s.host) send("begin", seeker);
  Object.assign(net, {
    active: true,
    host: s.host,
    game: s.game,
    iwing: s.iwing,
    slot: s.host ? 0 : 1,
    match: round(),
    sent: 0,
    paid: 0,
    localReady: false,
    otherReady: false,
    started: false,
    local: pose(),
    remote: {
      ...pose(),
      x: s.iwing ? -1.3 : 1.32,
      z: s.iwing ? 1.46 : 1,
      a: s.iwing ? -1.25 : 1.9,
    },
  });
  patch({
    page: "playing",
    wantsReplay: false,
    otherReplay: false,
    proposal: -1,
    serial: s.serial + 1,
  });
  if (swapsRole(s.game)) net.match.opener = net.match.seeker = seeker;
  enterOnline(s.iwing);
  net.match.extra.episode = Math.min(10, Math.max(1, campaignDay));
  if (s.game === 1) {
    net.match.until = s.seek.hide;
    net.match.seeker = seeker;
    net.match.seek = { ...s.seek };
    if (s.seek.area === 2) {
      d.x = s.iwing ? 1.35 : 2.45;
      d.z = 6.3;
      d.yaw = Math.PI;
    }
  }
  if (s.game === 15) net.match.until = 15;
  if (s.game === 19) {
    d.x = s.host ? -2.91 : -2.15;
    d.z = -1.96;
    d.y = 3.62;
  }
  if (s.game === 20 || s.game === 21) {
    d.x = s.host ? -0.31 : 2.48;
    d.z = 8.5;
  }
  if ([6, 7, 11].includes(s.game)) {
    if (s.game === 11) net.match.seeker = +!s.iwing;
    d.x = s.iwing ? 2.5 : -1.1;
    d.z = 8.55;
    d.yaw = s.iwing ? Math.PI / 2 : -Math.PI / 2;
  }
  d.crate = s.iwing ? [1.48, 0, 1.68, 0] : [-0.92, 0, 0.96, 0];
  if (s.game === 25) d.crate = [s.host ? -2.4 : 3.18, 0, 1.84, 0];
  net.local.crate = d.crate;
  net.remote.crate = s.iwing ? [-0.92, 0, 0.96, 0] : [1.48, 0, 1.68, 0];
}
export function loadedScene() {
  if (!net.active) return;
  net.localReady = true;
  send("loaded");
  if (net.otherReady) {
    net.started = true;
    checkpoint();
  }
  const local = net.local;
  const retry = window.setInterval(() => {
    if (!net.active || local !== net.local || net.started) {
      clearInterval(retry);
      return;
    }
    send("loaded");
  }, 950);
}
export function pauseRoom(value: boolean) {
  if (!net.active || net.match.done || room.getState().recovering) return;
  send("pause", value);
  mode(value ? "pause" : "play");
}
export function again() {
  if (!net.active || !net.match.done || !net.host) return;
  send("again");
  resetLobby();
}
function resetLobby() {
  discardSnapshot();
  net.active = false;
  net.hit = null;
  exitOnline();
  patch({ page: "lobby", ready: false, status: "" });
}
export function catName(slot: number) {
  return (slot === net.slot ? net.iwing : !net.iwing) ? "Iwing" : "Lopi";
}
function alertBoth(message: string) {
  net.match.message = message;
  net.match.seq++;
  notify(message);
  tone(820, 0.25, 1100);
}
export function prank(id: string, slot: number) {
  if (net.game !== 2 || !net.host || !net.active) return;
  const m = net.match;
  if (id === "Meong") m.meow = true;
  m.actors |= 1 << slot;
  alertBoth(
    catName(slot) +
      (id === "Meong"
        ? " mengalihkan perhatian pemilik!"
        : " menjatuhkan " + id + "!"),
  );
}
export const signals = [
  "Ikuti aku!",
  "Tunggu sebentar",
  "Aku siap!",
  "Tolong ke sini",
  "Ketemu!",
  "Hebat! ♥",
];
let nextSignal = 0,
  sentSignal = 0;
export function signal(index: number) {
  if (!net.active || !signals[index] || performance.now() < sentSignal) return;
  sentSignal = performance.now() + 1400;
  send("signal", index);
  notify("Kamu • " + signals[index]);
}
export function action(id: string) {
  if (id === "Meong") {
    send("meow");
    if (Math.hypot(d.x - 1.97, d.z - 3.18) < 1.32) prank(id, net.slot);
  } else if (!net.host) send("push", id);
}
function endHiding() {
  const m = net.match;
  if (m.time >= m.until) return;
  m.time = m.until;
  d.t = m.time;
  alertBoth("Sudah siap! Mulai mencari.");
}
export function readyHidden() {
  if (!net.active || net.game !== 1 || net.slot === net.match.seeker) return;
  if (net.host) endHiding();
  else send("foundSpot");
}
export function blind() {
  const m = net.match;
  return (
    (net.game === 1 || net.game === 15) &&
    m.seeker === net.slot &&
    m.time < m.until
  );
}
export function remaining() {
  return Math.max(
    0,
    Math.ceil(
      (net.game === 0
        ? 120
        : net.game === 1
          ? (net.match.turn + 1) * (net.match.seek.hide + net.match.seek.search)
          : duration[net.game]) - net.match.time,
    ),
  );
}
function incoming(type: string, v: any) {
  const s = room.getState();
  if (
    type === "signal" &&
    net.active &&
    Number.isInteger(v) &&
    signals[v] &&
    performance.now() > nextSignal
  ) {
    nextSignal = performance.now() + 1400;
    notify(catName(1 - net.slot) + " • " + signals[v]);
    tone(612, 0.13, 975);
    return;
  }
  if (type === "bye") return leave("setup", "Teman sudah keluar dari room.");
  if (type === "probe") {
    send("echo", v);
    return;
  }
  if (type === "echo" && Number.isFinite(v)) {
    const delay = performance.now() - v;
    if (delay >= 0 && delay < 30000)
      patch({ ping: Math.max(1, Math.round(delay)) });
    return;
  }
  if (type === "ping") return;
  if (
    type === "restore" &&
    !s.host &&
    Number.isInteger(v?.game) &&
    games[v.game]
  ) {
    if (!Number.isSafeInteger(v.serial) || v.serial < 1) return;
    if (!net.active || net.game !== v.game || s.serial !== v.serial) {
      net.active = false;
      net.hit = null;
      patch({
        serial: v.serial - 1,
        ready: true,
        game: v.game,
        seek: settings(v.seek),
        iwing: typeof v.iwing === "boolean" ? !v.iwing : s.iwing,
      });
      begin(v.opener);
    }
    if (!net.match.done) mode(v.play ? "play" : "pause");
    patch({ recovering: false, recoverUntil: 0, status: "" });
    return;
  }
  if (!net.active) {
    if (
      !s.host &&
      type === "options" &&
      Number.isInteger(v?.game) &&
      v.game >= 0 &&
      v.game < games.length &&
      typeof v.iwing === "boolean"
    ) {
      clearTimeout(timeout);
      patch({
        page: "lobby",
        linked: true,
        ready: false,
        game: v.game,
        iwing: !v.iwing,
        seek: settings(v.seek),
        status: "",
      });
    }
    if (s.host && type === "ready") patch({ ready: true });
    if (!s.host && type === "begin") begin(v);
    return;
  }
  if (
    type === "begin" &&
    !net.host &&
    !net.started &&
    swapsRole(net.game) &&
    (v === 0 || v === 1)
  )
    net.match.opener = net.match.seeker = v;
  if (
    type === "rematch" &&
    net.match.done &&
    v?.serial === s.serial &&
    typeof v.ready === "boolean"
  ) {
    patch({ otherReplay: v.ready });
    checkReplay();
    return;
  }
  if (type === "switch" && !net.host) {
    if (v?.serial === undefined || v.serial === s.serial)
      switchGame(v?.id, settings(v?.seek), v?.swap === true && net.match.done);
    return;
  }
  if (type === "suggest" && net.host && Number.isInteger(v) && games[v])
    patch({ proposal: v });
  if (
    type === "foundSpot" &&
    net.host &&
    net.game === 1 &&
    net.match.seeker === 0
  )
    endHiding();
  if (type === "loaded") {
    if (!net.started && net.localReady) send("loaded");
    net.otherReady = true;
    if (net.localReady && !net.started) {
      net.started = true;
      checkpoint();
    }
    return;
  }
  if (type === "pause" && typeof v === "boolean" && !net.match.done)
    mode(v ? "pause" : "play");
  if (type === "again" && !net.host) {
    resetLobby();
    return;
  }
  if (
    type === "search" &&
    net.game === 1 &&
    net.host &&
    net.match.seeker === 1 &&
    net.match.time >= net.match.until
  )
    checkBox(Number.isInteger(v) ? v : 0);
  if (
    type === "door" &&
    net.host &&
    Number.isInteger(v?.index) &&
    (v.index === 5 ? atRoost(net.remote) : carSpot(net.remote) === v.index) &&
    typeof v.open === "boolean"
  )
    moveDoor(v.index, v.open);
  if (type === "empty" && !net.host) notify("Kosong!");
  if (type === "meow") {
    const range = Math.hypot(
      net.remote.x - d.x,
      net.remote.z - d.z,
      net.remote.y - d.y,
    );
    tone(425, 0.5, 665, 0.065 / (1 + 0.18 * range));
    if (net.game === 1 && net.match.seeker === net.slot && !blind()) {
      const side =
        (net.remote.x - d.x) * Math.cos(d.yaw) -
        (net.remote.z - d.z) * Math.sin(d.yaw);
      notify(
        "Meong! " +
          (range < 2 ? "Dekat sekali" : range < 7 ? "Agak dekat" : "Jauh") +
          " · " +
          (Math.abs(side) < 0.68 ? "segaris" : side < 0 ? "kiri" : "kanan"),
      );
    }
    if (net.host && Math.hypot(net.remote.x - 1.97, net.remote.z - 3.18) < 1.4)
      prank("Meong", 1);
  }
  if (
    type === "push" &&
    net.host &&
    [
      "gelas",
      "pulpen",
      "tisu",
      "Main",
      ...vases.map((_, i) => vaseKey(i)),
    ].includes(v)
  )
    net.hit?.(v);
  if (
    type !== "frame" ||
    v?.game !== net.game ||
    (v.serial !== undefined && v.serial !== s.serial)
  )
    return;
  const p = v?.p;
  if (
    !p ||
    ![p.x, p.y, p.z, p.a, p.v].every(Number.isFinite) ||
    p.x < -12.15 ||
    p.x > 10.15 ||
    p.z < -5.2 ||
    p.z > 56.2 ||
    p.y < 0 ||
    p.y > 8.6 ||
    Math.abs(p.v) > 4
  )
    return;
  if (
    !Array.isArray(p.crate) ||
    p.crate.length !== 4 ||
    !p.crate.every(Number.isFinite)
  )
    p.crate = net.remote.crate;
  if (net.localReady && !net.started) {
    net.started = net.otherReady = true;
    send("loaded");
  }
  net.remote = p;
  poses.push({ p, at: performance.now() });
  if (poses.length > 12) poses.shift();
  if (!net.host && v.m) {
    const m = v.m;
    if (
      !m.extra ||
      !Array.isArray(m.objects) ||
      m.objects.length > 4 + fruit.length + vases.length ||
      !m.objects.every(
        (a: unknown, i: number) =>
          Array.isArray(a) &&
          (a.length === (i >= 4 + fruit.length ? 8 : 7) ||
            (i === 0 && a.length === 8)) &&
          a.every(Number.isFinite),
      ) ||
      !Array.isArray(m.fallen) ||
      !Array.isArray(m.points) ||
      !Array.isArray(m.found) ||
      typeof m.message !== "string" ||
      !Number.isFinite(m.time)
    )
      return;
    if (
      net.game >= 26 &&
      net.game <= 30 &&
      (!Number.isFinite(m.extra.hold) ||
        !Number.isFinite(m.extra.meter) ||
        !Array.isArray(m.extra.carrying) ||
        !Array.isArray(m.extra.delivered))
    )
      return;
    if (m.seq > net.match.seq) {
      notify(m.message);
      tone();
    }
    if (m.turn !== net.match.turn) net.local.hide = 0;
    if (net.game === 1) m.seek = settings(m.seek);
    net.match = m;
    d.t = m.time;
    d.fallen = m.fallen;
    if (m.done) finishMatch();
  }
}
function paired(host: boolean, route: string) {
  clearTimeout(timeout);
  clearInterval(probeTimer);
  probeTimer = window.setInterval(() => send("probe", performance.now()), 3500);
  patch({ route, linked: true, status: "", recovering: false });
  if (host) {
    const s = room.getState();
    choose(s.game, s.iwing);
  }
}
export function openRoom(
  host: boolean,
  code = "",
  listed = false,
  backup?: Snapshot,
  listing?: WebSocket,
) {
  dispose();
  const id = epoch;
  recovery = backup?.recovery ?? "";
  if (backup) storeSnapshot(JSON.stringify(backup));
  if (host && !backup)
    code = Array.from(
      crypto.getRandomValues(new Uint8Array(7)),
      (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32],
    ).join("");
  if (!valid(code)) return patch({ error: "Masukkan 7 karakter kode room." });
  patch({
    ...initial,
    code,
    host,
    listed,
    page: "connecting",
    recovering: !!backup,
    recoverUntil: backup ? backup.time + resumeWindow : 0,
    status: backup
      ? "Memulihkan pertandingan…"
      : host
        ? "Membuat room…"
        : "Menghubungkan melalui server game…",
  });
  let registered = false,
    directReady = false,
    tryingDirect = false,
    activeRoute = "";
  let resumePlay = false,
    recoveryStart = 0,
    guestSeat = "";
  const seat = Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
  function waiting() {
    if (epoch !== id || room.getState().recovering) return;
    checkpoint();
    recoveryStart = performance.now();
    resumePlay = ui.getState().mode === "play";
    patch({
      recovering: true,
      wantsReplay: false,
      otherReplay: false,
      recoverUntil: Date.now() + resumeWindow,
      status: "Menyambung kembali…",
    });
    if (net.active && !net.match.done) mode("pause");
  }
  function restore() {
    const s = room.getState();
    // Keep the guest behind the reconnect screen until the host confirms the pause state.
    if (!host && net.active) {
      poses.length = 0;
      if (!net.match.done) mode("pause");
      if (net.localReady) send("loaded");
      return;
    }
    patch({ recovering: false, recoverUntil: 0, status: "" });
    if (!net.active) {
      if (host) choose(s.game, s.iwing);
      return;
    }
    poses.length = 0;
    if (host)
      send("restore", {
        game: net.game,
        seek: s.seek,
        serial: s.serial,
        iwing: s.iwing,
        opener: net.match.opener,
        play: resumePlay && !net.match.done,
      });
    if (net.localReady) send("loaded");
    if (host)
      send("frame", {
        serial: room.getState().serial,
        game: net.game,
        p: net.local,
        m: net.match,
      });
    if (!net.match.done) mode(resumePlay ? "play" : "pause");
  }
  const showHost = () => {
    if (id !== epoch || !host || activeRoute) return;
    clearTimeout(timeout);
    patch({ page: "lobby", status: "Menunggu teman masuk…" });
  };
  function directFail(text: string) {
    if (id === epoch && activeRoute === "direct") {
      waiting();
      const prior = link;
      link = undefined;
      prior?.close();
      return;
    }
    if (id !== epoch || activeRoute === "server") return;
    if (host && registered && !activeRoute) {
      link = undefined;
      return;
    }
    leave("setup", text);
  }
  async function direct() {
    if (tryingDirect || activeRoute || id !== epoch) return;
    tryingDirect = true;
    if (!host) patch({ status: "Mencoba koneksi langsung…" });
    try {
      const { Peer } = await import("peerjs");
      if (id !== epoch || activeRoute) return;
      const name = "lopi-survival-3-" + code;
      const p = (peer = host ? new Peer(name) : new Peer());
      const dial = () =>
        attach(
          p.connect(name, {
            reliable: true,
            serialization: "json",
            metadata: { seat },
          }),
        );
      function attach(c: DataConnection) {
        if (
          id !== epoch ||
          activeRoute === "server" ||
          link ||
          (host && guestSeat && guestSeat !== c.metadata?.seat)
        ) {
          c.close();
          return;
        }
        link = c;
        c.on("open", () => {
          if (id !== epoch || link !== c || activeRoute === "server") {
            c.close();
            return;
          }
          if (host) guestSeat = c.metadata?.seat;
          lastSeen = performance.now();
          if (activeRoute === "direct") {
            restore();
            return;
          }
          activeRoute = "direct";
          server?.stop();
          server = undefined;
          lastSeen = performance.now();
          heartbeat = window.setInterval(() => {
            if (id !== epoch) return;
            if (p.disconnected && !p.destroyed) p.reconnect();
            if (room.getState().recovering) {
              if (performance.now() - recoveryStart > resumeWindow)
                return leave("setup", "Teman tidak tersambung dalam 10 menit.");
              if (link && !link.open && performance.now() - lastSeen > 8500)
                directFail("");
              if (!host && !link && !p.disconnected) {
                lastSeen = performance.now();
                dial();
              }
              return;
            }
            send("ping");
            if (performance.now() - lastSeen > 14000) directFail("");
          }, 3000);
          paired(host, "langsung");
        });
        c.on("data", (msg: any) => {
          if (id !== epoch || c !== link) return;
          lastSeen = performance.now();
          if (typeof msg?.type === "string") incoming(msg.type, msg.data);
        });
        c.on("close", () => {
          if (link === c)
            directFail("Teman keluar atau koneksi langsung terputus.");
        });
        c.on("error", () => {
          if (link === c)
            directFail(
              "Kedua jalur koneksi tidak tersedia. Muat ulang game di kedua perangkat lalu buat room baru.",
            );
        });
      }
      p.on("open", () => {
        if (id !== epoch || activeRoute) return;
        directReady = true;
        if (host) {
          if (!registered && !server) showHost();
        } else dial();
      });
      p.on("connection", (c) => {
        if (host) attach(c);
        else c.close();
      });
      p.on("error", (err) => {
        if (id !== epoch || activeRoute || (host && server)) return;
        directFail(
          err.type === "peer-unavailable"
            ? "Room tidak ditemukan. Periksa kode dan pastikan pembuat room masih online."
            : "Tidak dapat membuka koneksi langsung. Coba buat room baru.",
        );
      });
    } catch {
      if (!host || !server)
        directFail("Layanan room belum tersedia. Silakan coba lagi.");
    }
  }
  timeout = window.setTimeout(
    () => {
      if (id === epoch && !activeRoute)
        leave(
          "setup",
          backup
            ? "Waktu pemulihan habis."
            : "Room belum terhubung. Periksa kode atau buat room baru.",
        );
    },
    backup ? Math.max(1, backup.time + resumeWindow - Date.now()) : 24000,
  );
  seatToken =
    backup?.token ??
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
  server = relay(
    host,
    code,
    {
      registered(key) {
        if (id !== epoch) return;
        recovery = key;
        registered = true;
        if (backup) return;
        if (host) {
          showHost();
          const s = room.getState();
          send("options", { game: s.game, iwing: s.iwing, seek: s.seek });
        }
      },
      paired(restored) {
        if (id !== epoch || activeRoute === "direct") return;
        activeRoute = "server";
        link = undefined;
        peer?.destroy();
        peer = undefined;
        if (!restored) {
          clearTimeout(timeout);
          checkpointTimer = window.setInterval(checkpoint, 1200);
          if (backup) {
            clearTimeout(timeout);
            patch({
              game: backup.game,
              iwing: backup.iwing,
              serial: backup.serial - 1,
              ready: true,
              linked: true,
              route: "server",
              seek: settings(backup.seek),
              status: "",
            });
            begin(backup.match.seeker);
            Object.assign(d, backup.position, {
              t: backup.match.time,
              fallen: backup.match.fallen,
              objects: backup.match.objects,
            });
            Object.assign(net, {
              match: backup.match,
              local: backup.local,
              remote: backup.remote,
            });
            net.local.crate = d.crate;
            resumePlay = backup.play;
            probeTimer = window.setInterval(
              () => send("probe", performance.now()),
              3500,
            );
            backup = undefined;
            restore();
            return;
          }
          paired(host, "server");
          return;
        }
        restore();
      },
      waiting,
      packet(msg) {
        if (id === epoch) incoming(msg.type, msg.data);
      },
      failed(reason) {
        if (id !== epoch || activeRoute === "direct") return;
        server = undefined;
        registered = false;
        if (reason === "replaced") {
          seatToken = "";
          dispose();
          patch({
            ...initial,
            page: "setup",
            error: "Pertandingan dilanjutkan di tab lain.",
          });
          return;
        }
        if (backup)
          return leave(
            "setup",
            "Room sebelumnya tidak ditemukan. Pilih room yang tersedia.",
          );
        if (reason === "left")
          return leave("setup", "Teman sudah keluar dari room.");
        if (reason === "busy")
          return leave("setup", "Room sudah penuh. Minta kode room baru.");
        if (activeRoute)
          return leave(
            "setup",
            "Sambungan terputus lebih dari 10 menit. Buka kembali daftar room.",
          );
        if (host && directReady) showHost();
        else direct();
      },
    },
    listed,
    seatToken,
    !!backup,
    recovery,
    listing,
  );
  if (host && !backup) direct();
}
function finishMatch() {
  discardSnapshot();
  if (!net.paid) {
    net.paid =
      20 +
      ((
        cooperative(net.game)
          ? winTeam()
          : net.match.points[net.slot] > net.match.points[1 - net.slot]
      )
        ? 10
        : 0);
    const victory = cooperative(net.game)
      ? winTeam()
      : net.match.points[net.slot] > net.match.points[1 - net.slot];
    const [a, b] = net.match.points;
    profile.duoHistory.unshift({
      game: net.game,
      cat:
        net.game === 23 && net.slot === net.match.seeker
          ? "Melati"
          : catName(net.slot),
      result: victory
        ? "Menang"
        : !cooperative(net.game) && a === b
          ? "Seri"
          : cooperative(net.game)
            ? "Gagal"
            : "Kalah",
      at: Date.now(),
    });
    profile.duoHistory.splice(10);
    profile.duoPlayed++;
    if (victory) profile.duoWins++;
    if (victory && !profile.duoCleared.includes(net.game)) {
      profile.duoCleared.push(net.game);
      net.paid += 20;
      if (net.game === 1) badge("Ahli petak umpet");
      if ([26, 27, 28, 29].every((g) => profile.duoCleared.includes(g)))
        badge("Penjaga taman lampion");
    }
    earn(net.paid);
    if (net.game === 25 && winTeam()) badge("Perencana kejutan");
    if (net.game === 15 && net.match.extra.winner === net.slot)
      badge("Ninja malam");
    if (net.game === 24 && net.match.extra.winner === net.slot)
      badge("Master parkour");
  }
  mode("finish");
}
export function tickRoom(dt: number, clear: boolean) {
  const m = net.match;
  if (!net.started || m.done) return;
  if (net.host) {
    m.time += dt;
    d.t = m.time;
    m.objects = d.objects;
    m.fallen = d.fallen;
    const close =
      searched ||
      (!net.remote.hide &&
        !net.local.hide &&
        Math.hypot(d.x - net.remote.x, d.z - net.remote.z) < 0.52 &&
        Math.abs(d.y - net.remote.y) < 0.34 &&
        clear);
    searched = false;
    if (net.game >= 12)
      playAdventure(net.game, m, [net.local, net.remote], close, alertBoth);
    else if (net.game === 0) {
      if (!close) m.apart = true;
      if (m.time >= m.until && close && m.apart) {
        m.apart = false;
        m.points[m.seeker]++;
        alertBoth(catName(m.seeker) + " berhasil menangkap!");
        m.seeker = 1 - m.seeker;
        m.until = m.time + 3;
      }
      m.done = m.time >= 120 || Math.max(...m.points) >= 5;
    } else if (net.game === 1) {
      const { hide, search, rounds, clues } = m.seek;
      const stop = (m.turn + 1) * (hide + search);
      if (
        clues &&
        m.time >= m.until + (m.clue + 1) * clues &&
        m.time < stop - 2
      ) {
        m.clue++;
        const p = m.seeker === 0 ? net.remote : d;
        alertBoth(
          "Petunjuk • " +
            (p.z > 49
              ? "Taman air mancur"
              : p.z > 34
                ? "Kampung Melati"
                : p.z > 25
                  ? "Taman lampion"
                  : p.z > 13
                    ? "Kebun belakang"
                    : p.z > 4
                      ? "Halaman"
                      : p.y > 2.7
                        ? "Lantai atas"
                        : "Lantai bawah"),
        );
      }
      if (m.time >= m.until && (close || m.time >= stop)) {
        const winner = close ? m.seeker : 1 - m.seeker;
        m.points[winner] += close
          ? Math.max(1, Math.ceil(stop - m.time))
          : search;
        alertBoth(
          catName(winner) +
            (close ? " menemukan temannya!" : " berhasil bersembunyi!"),
        );
        if (m.turn + 1 >= rounds) m.done = true;
        else {
          m.turn++;
          m.clue = 0;
          m.time = stop;
          m.seeker = 1 - m.seeker;
          m.until = stop + hide;
          d.t = stop;
          net.remote.hide = 0;
          net.local.hide = 0;
        }
      }
    } else if (net.game === 2) m.done = m.time >= 180 || winTeam();
    else {
      const players = [d, net.remote];
      if (net.game === 3 || (net.game === 9 && !red(m.time))) {
        players.forEach((p, i) =>
          coins.forEach((spot, j) => {
            if (!m.found.includes(j) && nearSpot(p, spot)) {
              m.found.push(j);
              m.points[i]++;
              tone(1080);
            }
          }),
        );
      } else if (net.game === 4) {
        players.forEach((p, i) => {
          const spot = trail[m.points[i]];
          if (spot && nearSpot(p, spot, 0.76)) {
            m.points[i]++;
            alertBoth(catName(i) + " • Pos " + m.points[i]);
          }
        });
      } else if (net.game === 5) {
        if (Math.floor(m.time) > m.zoneTick) {
          m.zoneTick = Math.floor(m.time);
          const inside = players.map((p) => nearSpot(p, zoneAt(m.time), 1.03));
          if (inside[0] !== inside[1]) m.points[inside[0] ? 0 : 1]++;
        }
      } else if (net.game === 6) {
        const p = m.objects[3];
        if (
          p &&
          Math.abs(p[2] - 8.55) < 0.99 &&
          p[1] < 0.77 &&
          (p[0] < -1.35 || p[0] > 2.93)
        ) {
          const i = +(net.iwing ? p[0] > 0 : p[0] < 0);
          m.points[i]++;
          m.goal++;
          alertBoth("Gol untuk " + catName(i) + "!");
        }
      }
      if (net.game === 7 && Math.floor(m.time * 2) > m.zoneTick) {
        m.zoneTick = Math.floor(m.time * 2);
        players.forEach((p, i) => {
          if (nearSpot(p, laser(m.time), 0.61)) m.points[i]++;
        });
      }
      if (net.game === 8) {
        const pair = pairs[m.points[0]];
        if (pair && players.every((p, i) => nearSpot(p, pair[i], 0.76))) {
          m.points[0]++;
          m.points[1]++;
          alertBoth("Kompak! • " + m.points[0] + "/4");
        }
      }
      if (net.game === 9 && Math.floor(m.time) > m.zoneTick) {
        m.zoneTick = Math.floor(m.time);
        if (red(m.time) && m.time % 10 > 7.5)
          [net.local, net.remote].forEach((p, i) => {
            if (p.v > 0.12 || p.air) m.points[i] = Math.max(0, m.points[i] - 1);
          });
      }
      if (net.game === 10)
        players.forEach((p, i) => {
          const target = deliveries[m.points[i]];
          if (target && p.crate[3] === 1 && nearSpot(p, target, 0.76)) {
            m.points[i]++;
            alertBoth(catName(i) + " • Kiriman " + m.points[i] + "/5");
          }
        });
      if (net.game === 11) {
        if (!close) m.apart = true;
        if (m.apart && close && m.time >= m.until) {
          m.seeker = 1 - m.seeker;
          m.until = m.time + 2;
          m.apart = false;
          alertBoth(catName(m.seeker) + " merebut mahkota!");
        }
        if (Math.floor(m.time) > m.zoneTick) {
          m.zoneTick = Math.floor(m.time);
          m.points[m.seeker]++;
        }
      }
      m.done =
        (net.game === 8 && winTeam()) ||
        (net.game === 9 && m.found.length === coins.length) ||
        (net.game === 10 && Math.max(...m.points) >= deliveries.length) ||
        m.time >= duration[net.game] ||
        (net.game === 3 && m.found.length === coins.length) ||
        (net.game === 4 && Math.max(...m.points) >= trail.length) ||
        (net.game === 6 && Math.max(...m.points) >= 3);
    }
  }
  net.sent += dt;
  if (net.sent >= 1 / 24 || m.done) {
    net.sent %= 1 / 24;
    send("frame", {
      serial: room.getState().serial,
      game: net.game,
      p: net.local,
      m: net.host ? m : undefined,
    });
  }
  if (m.done) finishMatch();
}
export function winTeam() {
  const m = net.match;
  if (net.game >= 12) return m.extra.winner === 0;
  if (net.game === 8) return m.points[0] >= pairs.length;
  return m.fallen.length === 3 && m.meow && m.actors === 3;
}
