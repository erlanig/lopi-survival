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
      "Melati berbisik sebelum pergi, “Kalau takut, cari selimut merah mudamu.” Dari sofa, Lopi melihat ujungnya di karpet.",
      "Ada remah ikan di lipatan selimut. Jejaknya mengarah ke dua mangkuk di dapur.",
      "Perut sudah hangat. Sebuah bola menggelinding dari ruang keluarga. Siapa yang mengirimnya?",
      "Kucing belang sapi membalas lemparan Lopi. Di kalungnya tertulis Rawing. Melati memanggilnya Iwing. Ajak dia menunggu di pintu taman.",
      "Hari pertama berakhir dengan dua sahabat menunggu di pintu.",
    ],
    ending: "Sudah kenal Iwing? Mulai malam ini, rumah ini juga rumahmu.",
  },
  {
    title: "Melati berangkat kerja",
    spots: [0, 10, 8, 7],
    actions: ["Dengar pesan", "Cari catatan", "Periksa air", "Jaga rumah"],
    lines: [
      "Iwing mondar-mandir dekat pintu taman. Di balik pintu, suara Melati makin jauh. Apa pesannya tadi?",
      "Ada pesan tertinggal di ruang kerja.",
      "“Jangan lupa air minum Iwing.” Periksa dapur.",
      "Setelah minum, Iwing kembali ke selimut Lopi. Temani dia di karpet.",
      "Iwing tertidur. Di sela dengkurnya terdengar tiga ketukan dari lantai atas.",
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
      "Seekor tikus pegas melompat keluar. Bawa ke karpet atas sebelum rodanya tersangkut.",
      "Tikus itu akhirnya diam. Di luar jendela, awan mulai menutupi kebun.",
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
      "Di bawah selimut, Iwing akhirnya tenang. Saat hujan reda, biasanya Pipit berkicau. Kali ini kebun senyap.",
    ],
    ending: "Kalian saling menjaga waktu hujan. Melati bangga.",
  },
  {
    title: "Burung yang hilang",
    spots: [28, 30, 29, 28],
    actions: ["Periksa sarang", "Cari bulu", "Ambil biji", "Pancing Pipit"],
    lines: [
      "Tak ada kicau pagi ini. Periksa dek sebelah kanan kandang Pipit di atas pohon.",
      "Sehelai bulu tersangkut di engsel. Bulu berikutnya menempel pada bunga kuning di sisi barat kebun.",
      "Terdengar kicau lapar. Cari biji di kios apel.",
      "Bawa bijinya kembali ke pohon.",
      "Pipit kembali mematuk biji. Dari atas, Lopi melihat jejak kaki basah melewati pagar.",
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
      "Si kecil habis makan dan meringkuk di pondok. Di dekatnya tumbuh bunga kuning kesukaan Melati.",
    ],
    ending: "Besok kita buat tempat makan untuk si tamu kecil.",
  },
  {
    title: "Ulang tahun Melati",
    spots: [10, 30, 5, 7],
    actions: ["Lihat kalender", "Petik bunga", "Ambil pita", "Rangkai hadiah"],
    lines: [
      "Di meja kerja, Lan melingkari tanggal hari ini dengan gambar hati. Coba lihat lebih dekat.",
      "“Ulang tahun Melati. Jangan sampai dia tahu!” tulis Lan. Petik bunga kuning di kebun sebelah barat pohon Pipit.",
      "Iwing menyimpan pita di karpet lantai dua.",
      "Satukan bunga dan pita di karpet bawah.",
      "Lan menaruh kartu di samping hadiah. Di bawah tulisan tangannya, ada dua cap kaki kecil.",
    ],
    ending: "Kalian ingat ulang tahunku? Sini, peluk dulu.",
  },
  {
    title: "Terkunci di Raize",
    spots: [24, 2, 0, 31],
    actions: [
      "Dengar ketukan",
      "Cek kaca",
      "Panggil bantuan",
      "Bebaskan Iwing",
    ],
    lines: [
      "Sejak Lan membawa kardus hadiah ke mobil, Iwing tak kelihatan. Ada ketukan di sisi kanan Raize.",
      "Ada bayangan kumis di kaca depan.",
      "Iwing terjebak. Cari bantuan di pintu rumah.",
      "Lan mendengar panggilanmu dan membuka kunci dari rumah. Kembali ke pintu kanan belakang.",
      "Iwing melompat turun. Di dalam mobil tertinggal seutas pita merah dari hadiah kemarin.",
    ],
    ending: "Mulai sekarang aku periksa semua kursi sebelum mengunci mobil.",
  },
  {
    title: "Listrik padam",
    spots: [7, 14, 5, 10],
    actions: ["Cari senter", "Ikuti cahaya", "Cari baterai", "Nyalakan lampu"],
    lines: [
      "Lampu padam. Lan biasanya menyimpan senter di bawah selimut di karpet pink.",
      "Ada cahaya redup di lorong tangga.",
      "Baterai cadangan ada di karpet atas.",
      "Kembali ke ruang kerja untuk menyalakan lampu.",
      "Lampu menyala. Di lantai, Lopi mengejar ujung pita merah yang tertiup ke arah taman.",
    ],
    ending: "Cerdas sekali! Kalian menemukan lampu darurat.",
  },
  {
    title: "Lopi menghilang",
    spots: [0, 20, 27, 28],
    actions: ["Cari Lopi", "Endus jejak", "Ikuti suara", "Temukan Lopi"],
    lines: [
      "Sekarang kamu Iwing. Biasanya Lopi sudah mengajakmu bermain bola. Pagi ini hanya ada foto kalian dekat pintu taman.",
      "Jejak kakinya menuju terowongan.",
      "Pita merah kemarin tersangkut di gerbang kebun. Ujungnya bergerak tiap kali terdengar kicau.",
      "Pipit menjawab suara kecil dari dek kanan rumah pohon. Panjat batang dan susuri dek itu.",
      "Lopi terbangun mendengar langkah Iwing. Kini giliran Iwing menuntun adiknya pulang ke selimut merah muda mereka.",
    ],
    ending:
      "Akhirnya lengkap lagi. Terima kasih sudah membawa Lopi pulang, Iwing.",
  },
];
export const episode = (day: number) => episodes[(day - 1) % episodes.length];
export function route(day: number, stage: number): Spot | undefined {
  const index = episode(day).spots[stage];
  return index === 31
    ? [7.06, 0, 9.34, "Pintu kanan belakang Raize"]
    : coins[index];
}
