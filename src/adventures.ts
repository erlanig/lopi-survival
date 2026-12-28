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
    "Satu pemain menyamar sebagai pot, bantal atau kardus dengan E. Pencari mulai setelah 15 detik. Sentuh penyamar untuk menang.",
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
    "Satu pemain memerankan Melati. Sentuh kucing tiga kali sebelum waktu habis. Kucing menang jika lolos.",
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
  [
    "Operasi Tengah Malam",
    150,
    "Melati tertidur. Ambil dua bekal dari dapur, lalu antar ke taman. Berlari, melompat dan mengeong membuatnya terbangun.",
  ],
  [
    "Selamatkan Teman",
    180,
    "Pagar terkunci! Cari dua bagian kunci di sisi berbeda, lalu tekan dua pelat di gerbang kebun bersama selama dua detik.",
  ],
  [
    "Banjir di Rumah",
    120,
    "Air naik! Ambil dua tas darurat, naik ke lantai atas dan tunggu bersama di perpustakaan. Jangan sampai napas habis.",
  ],
  [
    "Estafet Harta",
    240,
    "Ikuti peta Lan. Bergantian cari jejak sampai ke taman lampion. Kumpul di bawah gapura untuk membuka peti.",
  ],
  [
    "Olimpiade Kucing",
    180,
    "Balapan ke kebun, naik ke rumah pohon, turun dan kejar cahaya di taman. Menangkan sprint terakhir ke lampion.",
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
  v: number;
};
export const adventure = () => ({
  stage: 0,
  episode: 1,
  caught: 0,
  meter: 0,
  hold: 0,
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
  seeker: number;
  time: number;
  extra: ReturnType<typeof adventure>;
  points: number[];
  zoneTick: number;
  done: boolean;
  objects: number[][];
  found: number[];
};
export const teamGame = (g: number) =>
  [13, 14, 17, 21, 25, 26, 27, 28, 29].includes(g);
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
const arch: Spot = [5, 0, 26.5, "Gapura lampion"];
const treasure: Spot[] = [
  coins[10],
  coins[6],
  coins[2],
  coins[27],
  coins[30],
  [5, 0, 31, "Peti di taman lampion"],
  arch,
];
export const floodHeight = (t: number) =>
  Math.min(2.86, Math.max(0, (t - 30) * 0.036));
export function objective(g: number, m: Match, i: number): Spot | undefined {
  const e = m.extra,
    t = m.time;
  switch (g) {
    case 26:
      return e.delivered[i]
        ? undefined
        : coins[e.carrying[i] ? (i ? 25 : 1) : i ? 9 : 8];
    case 27:
      return coins[e.carrying[i] ? (i ? 27 : 23) : i ? 2 : 15];
    case 28:
      return coins[e.carrying[i] ? 17 : i ? 14 : 7];
    case 29:
      return e.stage === 6 || e.stage % 2 === i ? treasure[e.stage] : undefined;
    case 30:
      return [
        coins[23],
        coins[28],
        coins[27],
        [
          1 + 1.8 * Math.cos(t),
          0,
          8 + 1.8 * Math.sin(t),
          "Cahaya taman",
        ] as Spot,
        arch,
      ][m.points[i]];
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
    case 26:
      return e.delivered[i]
        ? "Bekal aman · tunggu teman"
        : (e.carrying[i] ? "Antar ke " : "Ambil bekal · ") + name;
    case 27:
      return (e.carrying[i] ? "Tahan posisi · " : "Cari kunci · ") + name;
    case 28:
      return (e.carrying[i] ? "Berlindung · " : "Ambil tas · ") + name;
    case 29:
      return e.stage === 6
        ? "Buka bersama · " + name
        : e.stage % 2 === i
          ? "Giliranmu · " + name
          : "Giliran teman · " + treasure[e.stage]?.[3];
    case 30:
      return "Pos " + Math.min(5, m.points[i] + 1) + "/5 · " + name;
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
      return i !== m.seeker
        ? "E • Ganti penyamaran"
        : "Temukan benda yang menyamar";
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
      return i !== m.seeker
        ? "Hindari Melati"
        : "Sentuh kucing • " + m.points[m.seeker] + "/3";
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
  const goal = g === 29 ? treasure[e.stage] : objective(g, m, 0);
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
  if (g >= 26 && g <= 28) {
    const dt =
      t - e.wrapped > 0 && e.wrapped >= 0 ? Math.min(0.12, t - e.wrapped) : 0;
    e.wrapped = t;
    if (g === 26) {
      const noisy = players.filter(
        (p) => p.air || p.v > 1.45 || p.act === "Meong",
      ).length;
      e.meter = Math.min(
        100,
        Math.max(0, e.meter + dt * (noisy ? noisy * 12 : -4)),
      );
      if (e.meter >= 100) {
        announce("Melati terbangun!");
        win(1);
        return;
      }
    }
    if (g === 28) {
      const wet = players.some((p) => p.y + 0.18 < floodHeight(t));
      e.meter = Math.max(0, Math.min(100, e.meter + dt * (wet ? 4 : -6)));
      if (e.meter >= 100) {
        announce("Melati menjemput kalian dengan perahu.");
        win(1);
        return;
      }
    }
    const present = players.map((p, i) => {
      const target = objective(g, m, i);
      if (!target || !nearSpot(p, target, 0.69) || p.air) return false;
      if (!e.carrying[i]) {
        e.carrying[i] = true;
        announce(["Bekal", "Kunci", "Tas"][g - 26] + " ditemukan!");
        return false;
      }
      if (g === 26) e.delivered[i] = true;
      return true;
    });
    e.stage = e.carrying.filter(Boolean).length;
    if (g === 26 && e.delivered.every(Boolean)) win(0);
    if (g !== 26) {
      e.hold = present.every(Boolean) ? e.hold + dt : 0;
      if (e.hold >= 2) win(0);
    }
  }
  if (g === 29) {
    if (e.stage === 6) {
      if (reached.every(Boolean)) win(0);
    } else if (reached[e.stage % 2]) {
      m.points[e.stage % 2]++;
      advance();
    }
  }
  if (g === 30)
    players.forEach((p, i) => {
      const target = objective(g, m, i);
      if (!m.done && target && nearSpot(p, target, 0.78) && !p.air) {
        m.points[i]++;
        if (m.points[i] === 5) win(i);
        else announce("Pos " + m.points[i] + " terlewati!");
      }
    });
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
    m.points[m.seeker]++;
    win(m.seeker);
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
    m.points[m.seeker]++;
    announce("Tertangkap • " + m.points[m.seeker] + "/3");
    if (m.points[m.seeker] === 3) win(m.seeker);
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
      m.points[1 - m.seeker] = g === 15 ? 1 : 3;
      win(1 - m.seeker);
    } else m.done = true;
  }
}
