import { coins, type Spot } from "./activities";
type Episode = {
  title: string;
  spots: number[];
  actions: string[];
  lines: string[];
  ending: string;
};
export const episodes: Episode[] = [
  {
    title: "Hari pertama Lopi",
    spots: [7, 9, 12, 0],
    actions: [
      "Endus selimut",
      "Cicipi makanan",
      "Gulirkan bola",
      "Tunggu Melati",
    ],
    lines: [
      "Dulu, sebelum mengenal rumah ini, Lopi hanya mengenal bau selimutnya.",
      "Di ujung selimut ada remah ikan. Ikuti aromanya ke dapur.",
      "Ada dua mangkuk. Siapa penghuni satunya?",
      "Seekor kucing belang sapi membalas lemparanmu. Namanya Iwing.",
      "Hari pertama berakhir dengan dua sahabat menunggu di pintu.",
    ],
    ending: "Sudah kenal Iwing? Mulai malam ini, rumah ini juga rumahmu.",
  },
  {
    title: "Melati berangkat kerja",
    spots: [0, 10, 8, 7],
    actions: ["Dengar pesan", "Cari catatan", "Periksa air", "Jaga rumah"],
    lines: [
      "Melati bergegas keluar dan menitipkan rumah pada dua kucing.",
      "Ada pesan tertinggal di ruang kerja.",
      "“Jangan lupa air minum Iwing.” Periksa dapur.",
      "Mangkuknya penuh. Iwing sudah menunggu di karpet.",
      "Rumah aman. Tinggal menunggu bunyi kunci.",
    ],
    ending: "Terima kasih sudah menjaga rumah dan menemani Iwing.",
  },
  {
    title: "Misteri di loteng",
    spots: [14, 4, 19, 5],
    actions: ["Dengarkan", "Ikuti bunyi", "Buka kotak", "Bawa mainan"],
    lines: [
      "Tok, tok. Suara aneh datang dari lorong tangga.",
      "Suaranya makin keras di atas.",
      "Ada kotak bergerak di loteng.",
      "Ternyata mainan pegas! Bawa ke karpet atas.",
      "Iwing kini tahu siapa yang berisik setiap malam.",
    ],
    ending: "Kalian menemukan mainan lamaku di loteng!",
  },
  {
    title: "Hujan dan petir",
    spots: [25, 0, 15, 7],
    actions: ["Cek langit", "Panggil Iwing", "Cari kain", "Buat sarang"],
    lines: [
      "Langit gelap. Iwing masih di taman.",
      "Kilatan pertama! Panggil dia dari pintu.",
      "Iwing gemetar. Cari kain di balik gorden.",
      "Buat sarang hangat di karpet.",
      "Guntur tak terdengar sekeras tadi saat kalian bersama.",
    ],
    ending: "Kalian saling menjaga waktu hujan. Melati bangga.",
  },
  {
    title: "Burung yang hilang",
    spots: [28, 30, 29, 28],
    actions: ["Periksa sarang", "Cari bulu", "Ambil biji", "Pancing Pipit"],
    lines: [
      "Kandang Pipit kosong. Panjat pohon di kebun.",
      "Ada jejak bulu ke kebun bunga.",
      "Terdengar kicau lapar. Cari biji di kios apel.",
      "Bawa bijinya kembali ke pohon.",
      "Pipit pulang mengikuti aroma biji.",
    ],
    ending: "Pipit kembali! Kita periksa pengunci pintunya besok.",
  },
  {
    title: "Tamu tak diundang",
    spots: [23, 22, 8, 27],
    actions: ["Cium jejak", "Intip pondok", "Ambil bekal", "Bagikan bekal"],
    lines: [
      "Ada jejak kaki asing di dekat pagar.",
      "Jejak itu berakhir di pondok.",
      "Tamu kecil ini kelaparan. Ambil bekal di dapur.",
      "Letakkan bekal di gerbang kebun.",
      "Kucing asing itu pergi dengan perut kenyang.",
    ],
    ending: "Besok kita buat tempat makan untuk si tamu kecil.",
  },
  {
    title: "Ulang tahun Melati",
    spots: [10, 30, 5, 7],
    actions: ["Lihat kalender", "Petik bunga", "Ambil pita", "Rangkai hadiah"],
    lines: [
      "Kalender Melati bertanda hati.",
      "Hari ulang tahunnya! Cari bunga di kebun.",
      "Iwing menyimpan pita di karpet lantai dua.",
      "Satukan bunga dan pita di karpet bawah.",
      "Kejutan sudah siap.",
    ],
    ending: "Kalian ingat ulang tahunku? Sini, peluk dulu.",
  },
  {
    title: "Terkunci di Raize",
    spots: [24, 2, 0, 24],
    actions: [
      "Dengar ketukan",
      "Cek kaca",
      "Panggil bantuan",
      "Bebaskan Iwing",
    ],
    lines: [
      "Dari parkiran terdengar ketukan kecil.",
      "Ada bayangan kumis di kaca depan.",
      "Iwing terjebak. Cari bantuan di pintu rumah.",
      "Melati membuka kunci. Kembali ke sisi mobil.",
      "Iwing melompat keluar dan tak mau jauh darimu.",
    ],
    ending: "Mulai sekarang aku periksa semua kursi sebelum mengunci mobil.",
  },
  {
    title: "Listrik padam",
    spots: [7, 14, 5, 10],
    actions: ["Cari senter", "Ikuti cahaya", "Cari baterai", "Nyalakan lampu"],
    lines: [
      "Lampu mati mendadak. Lihat karpet pink.",
      "Ada cahaya redup di lorong tangga.",
      "Baterai cadangan ada di karpet atas.",
      "Kembali ke ruang kerja untuk menyalakan lampu.",
      "Cahaya hangat kembali memenuhi rumah.",
    ],
    ending: "Cerdas sekali! Kalian menemukan lampu darurat.",
  },
  {
    title: "Lopi menghilang",
    spots: [0, 20, 27, 28],
    actions: ["Cari Lopi", "Endus jejak", "Ikuti suara", "Temukan Lopi"],
    lines: [
      "Hari ini kamu jadi Iwing. Melati mencari Lopi dari tadi.",
      "Jejak kakinya menuju terowongan.",
      "Ada pita kecil dekat gerbang kebun.",
      "Dengar! Suara Lopi dari atas pohon.",
      "Lopi tertidur di dekat Pipit. Kalian bisa pulang bersama.",
    ],
    ending:
      "Akhirnya lengkap lagi. Terima kasih sudah membawa Lopi pulang, Iwing.",
  },
];
export const episode = (day: number) => episodes[(day - 1) % episodes.length];
export function route(day: number, stage: number): Spot | undefined {
  return coins[episode(day).spots[stage]];
}
