import { coins, type Spot } from "./activities";
import {
  d,
  profile,
  mode,
  save,
  relationship,
  badge,
  tone,
  notify,
  stick,
} from "./day";

const places: Spot[] = [
  ...coins,
  [5, 0, 35, "Gerbang kompleks"],
  [-2.5, 0, 39, "Rumah Bu Sari"],
  [7.05, 0, 39, "Mini Mart"],
  [-3.1, 0, 46, "Klinik kampung"],
  [5.72, 0, 46, "Penitipan kucing"],
  [2, 0, 51, "Air mancur"],
  [5.7, 0, 52.3, "Bangku taman"],
  [4.35, 0, 9.34, "Pintu Raize"],
  [1.15, 0, 2.43, "Dekat Lan"],
  [5, 0, 30, "Taman Lampion"],
  [2, 0, 42.5, "Simpang kampung"],
];
type Scene = [
  title: string,
  opening: string,
  first: string,
  second: string,
  question: string,
  kind: string,
  playful: string,
  final: string,
  closing: string,
];
// Each branch specifies a different destination and the action performed there.
export const scenes: Scene[] = [
  [
    "Jam lima pagi",
    "Melati berbisik, “Lima menit lagi, Pi.” Sebuah pita biru terselip di selimut.",
    "6 Cari ujung pita",
    "5 Tarik perlahan",
    "Di ujungnya ada lonceng. Siapa yang harus mendengarnya dulu?",
    "6 Kembalikan ke Melati",
    "12 Ajak Iwing mengejarnya",
    "7 Simpan di selimut",
    "Melati tertawa. “Itu lonceng sarapan kalian. Kok bunyinya dari sofa?”",
  ],
  [
    "Sarapan hilang",
    "Mangkuk kosong. Di lantai ada remah ikan dan sehelai bulu hitam.",
    "9 Endus mangkuk",
    "8 Ikuti remah",
    "Iwing menatap pintu. Di luar ada bekas kaki kecil.",
    "0 Bukakan pintu untuk Iwing",
    "25 Selidiki sendiri",
    "22 Sisihkan ikan",
    "Iwing menjilat hidung. Ia rupanya membawa sarapan ke pondok untuk seekor anak kucing.",
  ],
  [
    "Dua ekor, satu bola",
    "Lopi masih kesal soal sarapan. Iwing malah menyodorkan bola kesukaan mereka.",
    "12 Rebut bola",
    "7 Periksa bekas gigitan",
    "Ada bekas gigi kecil di bola itu. Iwing menunggu jawabanmu.",
    "12 Ajak Iwing berdamai",
    "14 Gelindingkan ke tangga",
    "5 Tangkap bola",
    "Bola memantul di lantai atas. Terdengar denting kaca dari kamar Melati.",
  ],
  [
    "Rak bunga",
    "Bola mengganjal kaki rak. Air merembes dari vas ke karpet.",
    "6 Periksa rak",
    "5 Tarik bola",
    "Vas mulai miring. Bagaimana memberi tahu Melati?",
    "6 Panggil Melati",
    "3 Kejar bola sampai bawah",
    "7 Ambil kain lap",
    "Melati mengangkat vasnya. “Untung ketahuan. Lan mau membawakan bunga sore ini.”",
  ],
  [
    "Tamu berjaket cokelat",
    "Suara sepatu bot berhenti di depan pintu. Lopi mengenal bau jaket itu.",
    "0 Sambut Lan",
    "39 Endus buket",
    "Ada kartu kecil terikat di tangkai bunga.",
    "10 Bawa kartu ke meja",
    "12 Sembunyikan di bawah bola",
    "39 Minta pelukan",
    "Lan berbisik, “Jangan kasih tahu Melati soal piknik nanti malam.”",
  ],
  [
    "Piknik berdua",
    "Lan menata dua piring di taman. Lopi menghitung lagi. Hanya dua?",
    "39 Intip keranjang",
    "1 Ikuti aroma ikan",
    "Iwing sudah siap menyelinap ke tikar.",
    "25 Duduk manis di rumput",
    "20 Ajak Iwing menyergap",
    "22 Buka keranjang",
    "Lan mengeluarkan dua mangkuk kecil. Lopi bersin tiga kali. Besok Melati akan membawanya periksa.",
  ],
  [
    "Naik Raize",
    "Melati menyiapkan tas. “Iwing ikut supaya kamu tidak takut, ya.”",
    "7 Ambil selimut",
    "0 Tunggu Iwing",
    "Apa yang akan membuat perjalanan lebih tenang?",
    "12 Ambil bola Iwing",
    "10 Ambil kartu Lan",
    "38 Siap naik mobil",
    "Di kaca Raize terpantul tulisan Klinik Hewan. Iwing menyentuhkan hidungnya ke telinga Lopi.",
  ],
  [
    "Kabur dari pemeriksaan",
    "Lopi mengintip dari balik tas. Di sebelah kiri ada bangku untuk bersembunyi. Melati memanggil, “Pi, aku tunggu di meja daftar.”",
    "7 Letakkan selimut",
    "12 Cari Iwing",
    "Ada stiker pasien berani di tas. Di mana menempelkannya?",
    "10 Simpan di jurnal",
    "5 Tempel di kotak mainan",
    "0 Dengarkan gemuruh",
    "Melati menutup jendela. “Tadi kamu hampir lolos dari pelukanku. Sekarang jangan keluar dulu, hujan!”",
  ],
  [
    "Terjebak hujan",
    "Iwing lupa membawa pulang mainannya. Titik hujan membuat jejak di jalan taman.",
    "1 Periksa genangan",
    "22 Berteduh",
    "Dari kejauhan ada suara meong yang sangat kecil.",
    "23 Cari sumber suara",
    "20 Lihat dari terowongan",
    "0 Kibaskan air",
    "Saat petir berhenti, hanya satu kucing yang masuk. Iwing masih di luar.",
  ],
  [
    "Iwing menghilang",
    "Tak ada dengkuran di karpet. Kalung Iwing tertinggal di depan pintu.",
    "0 Endus kalung",
    "27 Ikuti jejak",
    "Jejak bercabang dekat pohon Pipit.",
    "30 Periksa semak bunga",
    "40 Ikuti cahaya lampion",
    "31 Lewati gerbang",
    "Bu Sari melambaikan tangan. “Kucing hitam putih tadi lewat sini membawa pita biru.”",
  ],
  [
    "Saksi di kampung",
    "Bu Sari membuka pintu. “Ia mengejar suara dari seberang jalan.”",
    "32 Tanya Bu Sari",
    "41 Periksa simpang",
    "Ada jejak lumpur dan bungkus makanan.",
    "34 Tanya petugas klinik",
    "33 Endus bungkus ikan",
    "35 Temukan Iwing",
    "Iwing aman. Ia menarik pita ke arah taman. Dari sana terdengar suara yang sama seperti saat hujan.",
  ],
  [
    "Di bawah bangku",
    "Iwing menunggu di tempat penitipan. Pita biru itu milik si kecil yang biasa makan di pondok.",
    "35 Ikuti Iwing",
    "41 Cari jejak basah",
    "Anak kucing menggigil di bawah bangku. Cari sesuatu untuk membujuknya.",
    "37 Dekati dengan lembut",
    "36 Pancing dengan pita",
    "34 Antar ke klinik",
    "Dokter memeriksa kaki kecil itu. “Besok dia boleh pulang. Siapa namanya?”",
  ],
  [
    "Melati demam",
    "Pagi ini Melati tidak berangkat kerja. Di meja ada pesan Lan agar Lopi menemaninya.",
    "10 Baca pesan",
    "6 Periksa Melati",
    "Melati meraih selimut sambil memanggil Lopi.",
    "5 Ambil bantal",
    "7 Bawa selimut kesayangan",
    "6 Temani Melati",
    "Melati mengusap kepala Lopi. “Sekarang giliranku yang dirawat, ya?” Di kalender, Lan menggambar hati.",
  ],
  [
    "Rahasia ulang tahun",
    "Lan sudah membawa bunga. Iwing bertugas menjaga pintu kamar.",
    "39 Ambil kartu Lan",
    "30 Petik bunga kuning",
    "Hadiah masih perlu satu sentuhan terakhir.",
    "33 Cari pita di Mini Mart",
    "32 Minta bantuan Bu Sari",
    "7 Bungkus buket",
    "Lan mematikan lampu. Ada satu tamu lagi yang ingin ikut memberi kejutan.",
  ],
  [
    "Keluarga kecil Lopi",
    "Melati membuka pintu dan melihat tiga pasang mata. Si kecil dari pondok akhirnya pulang.",
    "0 Sambut Melati",
    "7 Serahkan buket",
    "Melati menunjukkan pita biru. “Siapa yang mau memperkenalkan adik baru?”",
    "39 Ajak Lan berfoto",
    "12 Ajak Iwing bermain",
    "7 Berpelukan",
    "Melati menamai si kecil Embun. Kini tiga mangkuk berjajar di dapur. Besok pagi, siapa yang akan membangunkan Melati?",
  ],
];
export function scene() {
  return scenes[d.saga - 1];
}
export function serialJournal() {
  const s = scene(),
    step = [s[2], s[3], s[5 + Math.max(0, d.choice)], s[7]][d.chapter];
  const [id, ...words] = (step || "").split(" ");
  const place = step ? places[+id] : undefined;
  const line =
    d.chapter === 4
      ? s[8]
      : d.chapter === 0
        ? s[1]
        : d.chapter === 1
          ? s[2].slice(s[2].indexOf(" ") + 1) +
            " selesai. " +
            words.join(" ") +
            " di " +
            place?.[3] +
            "."
          : d.chapter === 2
            ? s[4]
            : s[7].slice(s[7].indexOf(" ") + 1) + " di " + place?.[3] + ".";
  return { place, action: words.join(" "), line, title: d.saga + " · " + s[0] };
}
export function decide(i: number) {
  if (d.chapter !== 2 || d.choice !== -1) return;
  d.choice = i;
  mode("play");
  notify(serialJournal().action + " · " + serialJournal().place?.[3]);
  save();
}
export function finishSerial() {
  d.chapter = 4;
  if (profile.serialChoices.length < d.saga) {
    profile.serialChoices.push(d.choice);
    profile.coins += 30;
    relationship(d.choice ? 1 : 0, 6);
    badge("Kisah " + d.saga + " · " + scene()[0]);
  }
  tone(880, 0.42, 1320);
  mode("serialEnd");
  save();
}
export function takeStep() {
  if (d.chapter >= 4) return;
  d.storyAt = d.t;
  tone(640, 0.22, 900);
  if (d.saga === 7 && d.chapter === 3) {
    d.vet = 2;
    d.vetTime = 0;
    notify("Melati • Buka pintu belakang, Pi.");
    save();
    return;
  }
  d.chapter++;
  if (d.chapter === 4) return finishSerial();
  if (d.chapter === 2) mode("decision");
  else notify(serialJournal().line);
  save();
}
export function guidePoint(): [number, number, number, string?] | undefined {
  const p = serialJournal().place;
  if (!p) return;
  const [x, y, z] = p;
  if (y >= 3 && d.y < 2.9 && d.z < 4 && d.x < 6.1) return coins[3];
  if (y < 3 && d.y >= 2.9 && d.z < 4 && d.x < 6.1) return coins[4];
  // Route around the treasure chest between the lampion arches and the village.
  if ((d.z < 31.85 && z > 34) || (d.z > 31.85 && d.z < 34 && z < 31.85)) {
    if (d.z > 25) return [5.81, 0, 31.85, "sisi peti taman"];
  }
  for (const [x, z0] of z > d.z
    ? [
        [1.97, 4],
        [1.97, 14],
        [5, 25],
        [5, 34],
      ]
    : [
        [5, 34],
        [5, 25],
        [1.97, 14],
        [1.97, 4],
      ]) {
    if ((z > z0 && d.z < z0 - 0.25) || (z < z0 && d.z > z0 + 0.25))
      return [
        x,
        0,
        z0,
        z0 === 4
          ? "pintu taman"
          : z0 === 14
            ? "gerbang kebun"
            : z0 === 25
              ? "Taman Lampion"
              : "gerbang kompleks",
      ];
  }
  return [x, y, z];
}
export function faceStory() {
  const p = guidePoint();
  if (!p) return;
  d.yaw = Math.atan2(d.x - p[0], d.z - p[2]);
  stick.manualUntil = performance.now() + 1800;
  stick.pitch = 0.28;
  notify(
    p[3]
      ? "Lewat " + p[3]
      : serialJournal().action + " · " + serialJournal().place?.[3],
  );
}
