import { openDB } from "idb";
import { create } from "zustand";
export const fresh = (day = 1) => ({
  day,
  saga: 0,
  choice: -1,
  clinicHide: 0,
  vet: 0,
  vetTime: 0,
  vetBeats: 0,
  free: false,
  mio: null as ReturnType<typeof import("./mio").newRide> | null,
  morning: false,
  meowAt: -10,
  minute: 0,
  snuggle: 0,
  phase: 0,
  cuddled: false,
  approach: [0, 0, 0, 0],
  t: 0,
  stats: [65, 60, 75, 70],
  x: -1.6,
  z: 2.66,
  y: 0.45,
  yaw: 0,
  food: -30,
  water: -30,
  keys: 0,
  mouse: 0,
  pranks: 0,
  biteAt: -99,
  carried: false,
  cuddles: 0,
  lanCalled: -999,
  lanLast: -999,
  carryAt: -999,
  lanSeen: false,
  lanGift: 0,
  lanOuting: false,
  newToy: false,
  drawerOpen: false,
  lampOn: false,
  curtainsClosed: false,
  cleaned: [] as number[],
  sweeping: -1,
  sweepProgress: 0,
  chore: "",
  fallen: [] as string[],
  objects: [] as number[][],
  help: false,
  empty: 0,
  sleep: 0,
  reward: 0,
  hidden: 0,
  doors: 0,
  found: [] as number[],
  crate: [-1.02, 0, 1.28, 0],
  chapter: 0,
  storyAt: -99,
  friend: "",
  reaction: "",
  reactionAt: -30,
  greeted: false,
  hit: -10,
});
export let d = fresh();
let solo: ReturnType<typeof fresh> | undefined;
export function enterOnline(iwing: boolean) {
  solo ??= d;
  d = fresh();
  d.x = iwing ? 1.32 : -1.3;
  d.y = 0;
  d.z = iwing ? 1 : 1.46;
  d.yaw = iwing ? 1.9 : -1.25;
  stick.pitch = 0.31;
  mode("play");
}
export function exitOnline() {
  if (solo) {
    d = solo;
    solo = undefined;
  }
  set({ ready: false });
  mode("menu");
}
export const profile = {
  schema: 1,
  serialRun: null as ReturnType<typeof fresh> | null,
  serialChoices: [] as number[],
  xp: 0,
  closet: [] as string[],
  wear: "",
  badges: [] as string[],
  lastGift: "",
  bond: [50, 50, 75],
  coins: 0,
  duoWins: 0,
  duoPlayed: 0,
  duoHistory: [] as { game: number; cat: string; result: string; at: number }[],
  duoCleared: [] as number[],
  paid: 0,
  owned: false,
  pink: false,
  music: true,
  sound: true,
  quality: true,
  graphics: 2,
  adaptive: true,
  invert: false,
  follow: true,
  vetDay: 0,
  steady: false,
  dof: false,
  fov: 54,
  sens: 1,
};
export const presets = [
  { name: "Low", dpr: 0.8, shadow: 0, fur: 0 },
  { name: "Medium", dpr: 1, shadow: 768, fur: 0.24 },
  { name: "High", dpr: 1.5, shadow: 1536, fur: 0.67 },
  { name: "Ultra", dpr: 2, shadow: 2048, fur: 1 },
];
export function setGraphics(level: number) {
  profile.graphics = level;
  profile.quality = level >= 2;
}
export function badge(name: string) {
  if (!profile.badges.includes(name)) {
    profile.badges.push(name);
    profile.xp += 25;
    save();
  }
}
export function relationship(i: number, n: number) {
  profile.bond[i] = Math.max(0, Math.min(100, profile.bond[i] + n));
  if (profile.bond[0] >= 90) badge("Kesayangan Melati");
}
import { dawn } from "./morning";
export function beginSerial(n?: number) {
  audio();
  solo ??= d;
  if (n === undefined && profile.serialRun) d = profile.serialRun;
  else {
    const i = n ?? 1;
    d = fresh(100 + i);
    d.saga = i;
    if (i === 1) dawn();
    if (i === 8) Object.assign(d, { vet: 5, x: 0, y: 0, z: 2.45 });
    if ([11, 12].includes(i))
      Object.assign(d, { x: 5, y: 0, z: 35, yaw: Math.PI });
    profile.serialRun = d;
  }
  set({ ready: false });
  mode(
    d.chapter === 4
      ? "serialEnd"
      : d.chapter === 2 && d.choice < 0
        ? "decision"
        : "play",
  );
  save();
}
export function roam() {
  audio();
  solo ??= d;
  d = fresh();
  d.free = true;
  dawn();
  mode("play");
  notify("Jelajahi rumah sesukamu. Melati masih tidur.");
}
export const ui = create(() => ({
  mode: "menu",
  loaded: false,
  engine: "loading" as "loading" | "ready" | "failed",
  error: false,
  tick: 0,
  notice: "",
  prompt: "",
  ready: false,
}));
export const set = ui.setState;
export const keys = new Set<string>();
export const stick = { x: 0, z: 0, manualUntil: 0, pitch: 0.32 };
let db: Awaited<ReturnType<typeof openDB>>;
export async function load() {
  try {
    db = await openDB("lopi-survival", 1, {
      upgrade: (b) => b.createObjectStore("save"),
    });
    const data = await db.get("save", "main");
    if (data?.profile.schema === 1) {
      Object.assign(profile, data.profile);
      const level = data.profile.graphics;
      setGraphics(
        Number.isInteger(level) && level >= 0 && level < 4
          ? level
          : data.profile.quality
            ? 2
            : 0,
      );
      d = { ...fresh(), ...data.d };
    }
  } catch {
    set({ error: true });
  }
}
export async function save() {
  if (!ui.getState().loaded) return;
  try {
    await db.put("save", { profile, d: solo ?? d }, "main");
  } catch {
    set({ error: true });
  }
}
let ac: AudioContext,
  timer = 0;
export function motorSound() {
  if (!ac || !profile.sound) return;
  const ctx = ac,
    motor = ctx.createOscillator(),
    gain = ctx.createGain(),
    filter = ctx.createBiquadFilter();
  motor.type = "triangle";
  motor.frequency.value = 48;
  filter.frequency.value = 210;
  gain.gain.value = 0;
  motor.connect(filter).connect(gain).connect(ctx.destination);
  motor.start();
  return {
    update(speed: number, gas: boolean) {
      const now = ctx.currentTime;
      motor.frequency.setTargetAtTime(
        48 + speed * 6 + (gas ? 16 : 0),
        now,
        0.12,
      );
      filter.frequency.setTargetAtTime(190 + speed * 31, now, 0.2);
      gain.gain.setTargetAtTime(
        profile.sound ? 0.023 + (gas ? 0.021 : 0) + speed * 0.001 : 0,
        now,
        0.08,
      );
    },
    stop() {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.025);
      motor.stop(ctx.currentTime + 0.15);
      motor.onended = () => {
        motor.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
    },
  };
}
export function tone(
  hz = 550,
  len = 0.16,
  end = hz,
  vol = 0.05,
  music = false,
) {
  if (!ac || !(music ? profile.music : profile.sound)) return;
  const osc = ac.createOscillator(),
    g = ac.createGain(),
    t = ac.currentTime;
  osc.type = hz === 425 ? "triangle" : "sine";
  osc.frequency.value = hz;
  osc.frequency.exponentialRampToValueAtTime(end, t + len * 0.75);
  g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(t + len);
}
export function audio() {
  if (window.AudioContext) {
    try {
      ac ??= new AudioContext();
      void ac.resume().catch(() => {});
      tone(760, 0.28, 1120);
    } catch {
      /* Audio may be unavailable on this device. */
    }
  }
}
export function notify(notice: string) {
  set({ notice });
  clearTimeout(timer);
  timer = window.setTimeout(() => set({ notice: "" }), 3200);
}
export function mode(mode: string) {
  if (mode === "play") ac?.resume();
  else if (mode !== "result") ac?.suspend();
  keys.clear();
  keys.add("CancelHold");
  stick.x = stick.z = 0;
  set({ mode, notice: "", prompt: "" });
  if (mode !== "menu" || d.t > 0) save();
}
export function start(reset = false) {
  if (reset) {
    d = fresh(d.day + Number(d.t >= 480));
    if (d.day !== 10) dawn();
  }
  audio();
  mode("play");
  notify(
    d.morning
      ? "Jam lima pagi. Naik ke kasur dan temani Melati tidur."
      : d.t
        ? "Selamat datang kembali, Lopi!"
        : "Sebelum pergi, Melati meninggalkan surat di karpet pink…",
  );
}
export function sofa() {
  d.carried = false;
  if (d.morning) {
    d.snuggle = 0;
    d.sleep = 0;
    dawn();
    return;
  }
  Object.assign(d, { x: -1.6, z: 2.66, y: 0.45, yaw: 0, sleep: 0, hidden: 0 });
  stick.pitch = 0.32;
}
export function earn(amount: number) {
  profile.xp += amount;
  profile.coins += amount;
  save();
  tone(980, 0.24, 1520);
}
export const breakfast = () => d.food >= 0 && d.water >= 0;
export const bonus = () =>
  30 * +(d.chapter === 4) +
  15 * +([8, 10].includes(d.day) ? d.chapter === 4 : !!d.friend) +
  15 * +d.greeted +
  15 * +breakfast() +
  10 * +(d.keys === 3) +
  20 * +(d.mouse === 2) +
  10 * +!d.help +
  10 * +(d.pranks < 20);
const events: [[number, string], ...Array<[number, string]>] = [
  [8, "Temui Rawing di karpet pink lantai satu!"],
  [120, "Robot mulai bergerak!"],
  [240, "Ada boneka tikus di bawah kursi kerja!"],
  [360, "Hujan turun di luar…"],
  [465, "Sambut pemilik di pintu cokelat dekat sofa!"],
];
export function advance(
  dt: number,
  run: boolean,
  robotX: number,
  robotZ: number,
) {
  if (d.free || d.saga) {
    const prev = d.t;
    d.t += dt;
    if (d.saga && Math.floor(prev / 12) !== Math.floor(d.t / 12)) save();
    if (d.sleep && d.sleep <= d.t) d.sleep = 0;
    return;
  }
  const old = d.t;
  d.t = Math.min(d.vet ? 479.99 : 480, d.t + dt);
  for (const [t, msg] of events)
    if (old < t && d.t >= t) {
      if (t === 8 && [8, 10].includes(d.day)) continue;
      notify(msg);
      tone(900, 0.5, 1400);
    }
  if (Math.floor(old * 2) !== Math.floor(d.t * 2)) {
    const n = Math.floor(d.t * 2),
      notes = [
        392, 494, 587, 740, 659, 587, 494, 440, 330, 392, 494, 587, 523, 494,
        440, 392,
      ];
    if (n % 3 !== 2) tone(notes[n % 16], 1.3, notes[n % 16], 0.023, true);
    if (n % 4 === 0) tone(notes[n % 16] / 2, 2, notes[n % 16] / 2, 0.026, true);
    if (d.t > 465) tone(135, 0.22, 50);
  }
  if (d.t > 360 && Math.random() < dt * 14)
    tone(300 + Math.random() * 900, 0.075, 120, 0.009);
  d.stats = d.stats.map((v, i) =>
    Math.max(0, v - dt * ([9, 10, 5, 4][i] / 60 + (i === 2 && run ? 2 : 0))),
  );
  if (d.sleep && d.t >= d.sleep) {
    d.sleep = 0;
    gain(2, 45);
    notify("Segar lagi! Energi +45");
  }
  d.empty = Math.min(...d.stats.slice(0, 2)) === 0 ? d.empty + dt : 0;
  if (d.empty >= 15) {
    d.help = true;
    d.empty = 0;
    d.carried = false;
    d.x = -2.4;
    d.z = -3.5;
    d.y = 0;
    d.yaw = 0;
    d.sleep = 0;
    for (let i = 0; i < 2; i++) if (!d.stats[i]) d.stats[i] = 30;
    notify("Lopi dibantu kembali ke mangkuk.");
  }
  if (
    d.t >= 120 &&
    d.t - d.hit >= 5 &&
    d.y < 0.12 &&
    Math.hypot(d.x - robotX, d.z - robotZ) < 0.4
  ) {
    d.hit = d.t;
    gain(3, -10);
    notify("Tersenggol robot! Suasana hati −10");
    tone(240, 0.4, 80);
  }
  if (d.mouse === 1 && Math.abs(d.x) < 1.9 && Math.abs(d.z - 1.35) < 1.05) {
    d.mouse = 2;
    notify("Pemburu kecil selesai! +20 koin");
    tone();
  }
  if (d.t === 480) {
    d.carried = false;
    if (profile.paid < d.day) {
      d.reward = bonus();
      profile.xp += d.reward;
      profile.coins += d.reward;
      profile.paid = d.day;
    }
    tone(523, 1.5);
    tone(659, 1.5);
    tone(784, 1.5);
    mode("home");
  } else if (Math.floor(old / 30) !== Math.floor(d.t / 30)) save();
}
export function mischief(n: number, msg: string) {
  d.pranks += n;
  profile.xp += n;
  if (d.pranks >= 30) badge("Raja kenakalan");
  notify(msg + " • +" + n + " poin usil");
  save();
}
export function gain(i: number, v: number) {
  d.stats[i] = Math.max(0, Math.min(100, d.stats[i] + v));
}
export function interact(id: string) {
  tone();
  if (id === "Sambut") {
    relationship(0, 8);
    relationship(1, 4);
  }
  if (id === "Main bareng") {
    badge("Sahabat sejati");
    relationship(0, 2);
  }
  switch (id) {
    case "Sambut":
      if (!d.greeted && d.t >= 465) {
        d.greeted = true;
        notify("Lopi menunggu di pintu! +15 koin");
      }
      break;
    case "Main bareng":
    case "Usil": {
      if (d.t - d.reactionAt < 6) return;
      const first = !d.friend;
      if (first) d.friend = id;
      d.reaction = id;
      d.reactionAt = d.t;
      if (id === "Usil") {
        d.pranks += 5;
        tone(510, 0.51, 210);
        notify("Rawing kabur! Kenakalan +5" + (first ? " • +15 koin" : ""));
      } else {
        gain(3, 20);
        tone(425, 0.51, 720);
        notify("Rawing mengejar bola! Hati +20" + (first ? " • +15 koin" : ""));
      }
      break;
    }
    case "Makan":
    case "Minum": {
      const key = id === "Makan" ? "food" : "water",
        was = breakfast();
      if (d.t - d[key] < 20)
        return notify("Tunggu " + Math.ceil(20 - d.t + d[key]) + " detik");
      d[key] = d.t;
      gain(key === "food" ? 0 : 1, key === "food" ? 45 : 50);
      notify(
        !was && breakfast()
          ? "Sarapan dulu selesai! +15 koin"
          : id === "Makan"
            ? "Kenyang +45"
            : "Cairan +50",
      );
      break;
    }
    case "Tidur":
      d.sleep = d.t + 8;
      break;
    case "Main":
      gain(3, 20);
      notify("Suasana hati +20");
      break;
    case "Ambil":
      d.mouse = 1;
      notify("Bawa tikus ke karpet pink!");
      break;
    case "Ketik":
      d.keys = Math.min(3, d.keys + 1);
      notify(
        d.keys === 3
          ? "mmmmiawww • +10 koin"
          : "Asisten kantor • " + d.keys + "/3",
      );
      break;
    default:
      if (!d.fallen.includes(id)) {
        d.fallen.push(id);
        const n = id === "pulpen" ? 5 : id === "tisu" ? 15 : 25;
        d.pranks += n;
        relationship(2, -5);
        relationship(1, -2);
        if (d.pranks >= 30) badge("Raja kenakalan");
        notify("Kenakalan +" + n + (d.pranks >= 30 ? " • Si Usil!" : ""));
      }
  }
}
