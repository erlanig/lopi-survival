import { nearSpot, coins, type Spot } from "./activities";
import { episode, route } from "./episodes";
export const catalog: [string, number, string][] = [
  [
    "Free Roam",
    0,
    "Jelajahi rumah bersama tanpa batas waktu. Pembuat room bisa memilih permainan langsung dari menu jeda.",
  ],
  [
    "Cerita bersama",
    270,
    "Bergantian mencapai empat lokasi sesuai petunjuk Melati. Ikuti cincin saat giliranmu.",
  ],
  [
    "Jangan ketahuan",
    150,
    "Sentuh tiga penanda bersama tanpa tertangkap Melati. Jauhi lingkaran merah. Tiga kali tertangkap, kalian kalah.",
  ],
  [
    "Prop Hunt",
    100,
    "Pemain kedua menyamar sebagai pot, bantal atau kardus dengan E. Pencari mulai setelah 15 detik. Sentuh penyamar untuk menang.",
  ],
  [
    "Lantai lava",
    90,
    "Saat lantai memerah, naik ke perabot. Setiap detik bertahan di atasnya memberi poin.",
  ],
  [
    "Escape Room",
    150,
    "Temukan tiga kunci berurutan di rumah. Berdiri bersama di dekat pintu untuk membuka jalan keluar.",
  ],
  [
    "Pencuri ikan",
    100,
    "Ambil ikan di dapur dan bawa ke karpet. Jika Melati menangkapmu, ikannya hilang. Pertama tiga kiriman menang.",
  ],
  [
    "Perang bantal",
    90,
    "Bertarung di kasur lantai dua. Tekan E di dekat lawan untuk mendorongnya. Jatuhkan lawan tiga kali.",
  ],
  [
    "Tikus malam",
    100,
    "Kejar tikus yang berlari di taman pada malam hari. Sentuh tujuh kali untuk menang.",
  ],
  [
    "Lindungi rumah",
    110,
    "Usir enam kucing liar di taman bersama. Dekati lalu tekan F atau tombol meong.",
  ],
  [
    "Bencana rumah",
    100,
    "Jatuhkan gelas, pulpen, tisu dan empat apel dari kios. Benda yang jatuh menghasilkan poin.",
  ],
  [
    "Kucing vs Melati",
    100,
    "Pembuat room memerankan Melati. Sentuh kucing tiga kali sebelum waktu habis. Kucing menang jika lolos.",
  ],
  [
    "Parkour",
    180,
    "Lompati sofa, meja dan bangku. Naik pohon lalu finis di atap rumah lewat jalur panjat.",
  ],
  [
    "Kejutan untuk Melati",
    240,
    "Pembuat room mencari bunga di kebun, teman mengambil pita di kamar lantai dua. Bawa keduanya ke Lan di dekat sofa. Berkumpul di pintu taman dan mengeong berdua dalam tiga detik.",
  ],
];
type Player = {
  x: number;
  y: number;
  z: number;
  act: string;
  air: boolean;
  hide: number;
  wantsLift: boolean;
};
export const adventure = () => ({
  stage: 0,
  episode: 1,
  caught: 0,
  until: 0,
  carrying: [false, false],
  cool: [0, 0],
  push: [0, 0],
  direction: [0, 0],
  winner: -1,
  held: -1,
  celebration: -1,
  wrapped: -1,
  delivered: [false, false],
  calls: [-10, -10],
});
type Match = {
  time: number;
  extra: ReturnType<typeof adventure>;
  points: number[];
  zoneTick: number;
  done: boolean;
  objects: number[][];
  found: number[];
};
export const teamGame = (g: number) => [13, 14, 17, 21, 25].includes(g);
export const lava = (t: number) => t % 12 >= 5;
export const propNames = ["Kardus", "Bantal", "Pot"];
export const roof: Spot = [6.52, 6.28, 4.98, "Atap"];
const course: Spot[] = [
  [-1.61, 0.45, 2.63, "Sofa"],
  coins[11],
  coins[21],
  coins[28],
  roof,
];
export const supplies: Spot[] = [coins[30], coins[6]];
export const handoff: Spot = [0.69, 0, 2.18, "Lan di dekat sofa"];
const sneak = [coins[12], coins[10], coins[8]];
const escape = [coins[8], coins[10], coins[15], coins[0]];
export function patrol(t: number): Spot {
  return [
    -0.68 + 1.41 * Math.sin(t * 0.74),
    0,
    -0.72 + 1.9 * Math.sin(t * 0.37),
    "Melati",
  ];
}
export function objective(g: number, m: Match, i: number): Spot | undefined {
  const e = m.extra,
    t = m.time;
  switch (g) {
    case 13:
      return route(e.episode, e.stage);
    case 14:
      return sneak[e.stage];
    case 17:
      return escape[e.stage];
    case 18:
      return coins[e.carrying[i] ? 7 : 8];
    case 20:
      return [
        1.15 + 1.4 * Math.cos(t * 1.13),
        0,
        8.3 + 2.68 * Math.sin(t * 0.86),
        "Taman",
      ];
    case 21:
      return [
        1 + 1.91 * Math.sin(t * 0.58 + e.stage * 4),
        0,
        8.41 + 2.74 * Math.cos(t * 0.44 + e.stage),
        "Taman",
      ];
    case 25:
      if (e.celebration >= 0) return;
      return e.delivered[i] ? coins[0] : e.carrying[i] ? handoff : supplies[i];
    case 24:
      return course[m.points[i]];
  }
}
export function hint(g: number, m: Match, i: number) {
  const e = m.extra,
    t = m.time,
    name = objective(g, m, i)?.[3] || "Selesai";
  switch (g) {
    case 12:
      return e.held === i
        ? "Dalam gendongan Lan"
        : e.held >= 0
          ? "Temanmu sedang digendong Lan"
          : "Temui Lan di dekat sofa • Jeda untuk berganti mode";
    case 25:
      if (e.celebration >= 0) return "Selamat ulang tahun, Melati!";
      if (e.stage === 2)
        return t - e.calls[i] < 3
          ? "Tunggu meong temanmu"
          : "Meong berdua di pintu taman • F";
      return e.delivered[i]
        ? "Tunggu teman di pintu taman"
        : e.carrying[i]
          ? "Antar ke " + name
          : i
            ? "Ambil pita • Kamar lantai dua"
            : "Petik bunga • Kebun lewat gerbang";
    case 13:
      return (e.stage % 2 === i ? "Giliranmu" : "Tunggu teman") + " • " + name;
    case 14:
      return name + " • Tertangkap " + e.caught + "/3";
    case 15:
      return i ? "E • Ganti penyamaran" : "Temukan benda yang menyamar";
    case 16:
      return lava(t)
        ? "Lava! Tetap di atas perabot"
        : "Naik dalam " + Math.ceil(5 - (t % 12)) + " detik";
    case 17:
      return e.stage === 3
        ? "Berkumpul di pintu taman"
        : "Kunci " + (e.stage + 1) + " • " + name;
    case 18:
      return (e.carrying[i] ? "Antar ke " : "Ambil ikan di ") + name;
    case 19:
      return "E • Pukul dengan bantal";
    case 20:
      return "Tangkap tikus di taman";
    case 21:
      return "Meong dekat kucing liar di taman";
    case 22:
      return "Gelas • pulpen • tisu • apel";
    case 23:
      return i ? "Hindari Melati" : "Sentuh kucing • " + m.points[0] + "/3";
    case 24:
      return "Pos • " + name;
  }
  return "";
}
export function playAdventure(
  g: number,
  m: Match,
  players: Player[],
  close: boolean,
  announce: (s: string) => void,
) {
  const e = m.extra,
    t = m.time,
    limit = catalog[g - 12][1];
  if (g === 12) {
    const wants = (p: Player) =>
      p.wantsLift === true &&
      !p.hide &&
      !p.air &&
      p.y < 0.18 &&
      Math.hypot(p.x - 0.69, p.z - 2.53) < 0.95;
    if (e.held >= 0 && !wants(players[e.held])) e.held = -1;
    if (e.held < 0 && t > 2) e.held = players.findIndex(wants);
    return;
  }
  const goal = objective(g, m, 0);
  const reached = players.map((p) => !!goal && nearSpot(p, goal, 0.63));
  const detected = players.map((p) => nearSpot(p, patrol(t), 0.89));
  const win = (i: number) => {
    m.done = true;
    e.winner = i;
  };
  const advance = () => {
    e.stage++;
    announce(
      g === 13 ? episode(e.episode).lines[e.stage] : "Berhasil • " + e.stage,
    );
  };
  if (g === 25) {
    if (e.celebration >= 0) {
      if (t - e.celebration >= 4.5) win(0);
      return;
    }
    players.forEach((p, i) => {
      if (p.hide || p.air || !nearSpot(p, objective(g, m, i)!, 0.74)) return;
      if (e.delivered[i]) {
        if (e.stage === 2 && p.act === "Meong") e.calls[i] = t;
      } else if (e.carrying[i]) {
        e.delivered[i] = true;
        e.carrying[i] = false;
        e.stage++;
        if (e.stage === 2) e.wrapped = t;
        announce(
          e.stage === 2
            ? "Lan • Sudah kubungkus! Panggil Melati di pintu taman."
            : "Lan • Satu lagi, ya!",
        );
      } else {
        e.carrying[i] = true;
        announce(i ? "Pita ditemukan!" : "Bunga dipetik!");
      }
    });
    if (
      e.stage === 2 &&
      e.calls.every((c) => t - c < 3) &&
      players.every((p) => !p.hide && nearSpot(p, coins[0], 0.78))
    ) {
      e.celebration = t;
      announce("Melati • Untukku?");
      return;
    }
  }
  if (g === 13 && reached[e.stage % 2]) {
    advance();
    if (e.stage === 4) win(0);
  }
  if (g === 14) {
    if (detected.some(Boolean) && t >= e.until) {
      e.caught++;
      e.until = t + 3;
      announce("Melati melihatmu!");
    }
    if (e.caught >= 3) win(1);
    else if (reached.some(Boolean) && t >= e.until) {
      advance();
      if (e.stage === 3) win(0);
    }
  }
  if (g === 15 && t >= 15 && close) {
    m.points[0]++;
    win(0);
  }
  if (g === 16 && m.zoneTick < Math.floor(t)) {
    m.zoneTick = Math.floor(t);
    if (lava(t))
      players.forEach((p, i) => {
        if (!p.air && p.y > 0.19 && Math.abs(p.y - 3) > 0.1) m.points[i]++;
      });
  }
  if (
    g === 17 &&
    (e.stage === 3 ? reached.every(Boolean) : reached.some(Boolean))
  ) {
    advance();
    if (e.stage === 4) win(0);
  }
  if (g === 18)
    players.forEach((p, i) => {
      if (detected[i]) {
        if (e.carrying[i]) announce("Ikan direbut Melati!");
        e.carrying[i] = false;
        return;
      }
      if (nearSpot(p, objective(g, m, i)!, 0.62)) {
        if (e.carrying[i]) {
          m.points[i]++;
          if (m.points[i] >= 3) win(i);
        }
        e.carrying[i] = !e.carrying[i];
      }
    });
  if (g === 19)
    players.forEach((p, i) => {
      const q = players[1 - i];
      if (
        p.act === "Pukul bantal" &&
        t > e.cool[i] &&
        Math.hypot(p.x - q.x, p.z - q.z, p.y - q.y) < 1.17
      ) {
        e.cool[i] = t + 1.1;
        e.push[1 - i]++;
        e.direction[1 - i] = Math.atan2(q.x - p.x, q.z - p.z);
      }
      if (t > 1 && p.y < 3.45 && t > e.until) {
        e.until = t + 1.4;
        m.points[1 - i]++;
        announce("Jatuh!");
        if (m.points[1 - i] === 3) win(1);
      }
    });
  if (g === 20 || g === 21)
    players.forEach((p, i) => {
      if (t < e.until || !reached[i] || (g === 21 && p.act !== "Meong")) return;
      e.until = t + 1.08;
      m.points[i]++;
      if (g === 20 && m.points[i] === 7) win(i);
      if (g === 21) {
        advance();
        if (e.stage === 6) win(0);
      }
    });
  if (g === 22) {
    m.objects.slice(0, 8).forEach((o, j) => {
      if (j === 3 || m.found.includes(j) || o[1] > 0.49) return;
      m.found.push(j);
      const dist = players.map((p) => Math.hypot(p.x - o[0], p.z - o[2]));
      m.points[+(dist[1] < dist[0])]++;
    });
    if (m.found.length === 7) m.done = true;
  }
  if (g === 23 && close && t > e.until) {
    e.until = t + 4;
    m.points[0]++;
    announce("Tertangkap • " + m.points[0] + "/3");
    if (m.points[0] === 3) win(0);
  }
  if (g === 24)
    players.forEach((p, i) => {
      const spot = objective(g, m, i);
      if (spot && nearSpot(p, spot, 0.72) && !p.air) {
        m.points[i]++;
        if (m.points[i] === course.length) win(i);
      }
    });
  if (t >= limit && !m.done) {
    if (g === 15 || g === 23) {
      m.points[1] = g === 15 ? 1 : 3;
      win(1);
    } else m.done = true;
  }
}
