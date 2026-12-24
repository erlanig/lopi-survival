import { serialJournal, takeStep } from "./serial";
import { episode, route } from "./episodes";
import { badge, profile, relationship } from "./day";
import * as T from "three";
import { d, notify, save, tone } from "./day";
import { nearSpot, type Spot } from "./activities";
import { put, egg, box, cyl } from "./model";

export function journal() {
  if (d.saga) return serialJournal();
  if (d.day <= 10) {
    const ep = episode(d.day);
    return {
      title: ep.title,
      action: ep.actions[d.chapter],
      place: route(d.day, d.chapter),
      line: ep.lines[d.chapter],
    };
  }
  const second = d.day % 2 === 0;
  const places: Spot[] = [
    [-0.83, 0, 0.56, "Karpet pink"],
    second
      ? [0.42, 0, 6.36, "Rumput dekat jalan taman"]
      : [3.43, 3, 1.05, "Karpet lantai dua"],
    second
      ? [-0.61, 3, -1.84, "Di samping kasur lantai dua"]
      : [-0.43, 0, 11.22, "Pondok kecil di taman"],
    [1.24, 0, 2.78, "Dekat pintu taman"],
  ];
  const actions = [
    "Baca surat",
    second ? "Ambil bunga" : "Ambil pita",
    second ? "Ambil foto" : "Ambil lonceng",
    "Bungkus hadiah",
  ];
  const lines = second
    ? [
        "Sepucuk surat jatuh dari tas Melati saat ia berangkat kerja.",
        "“Setahun lalu, kalian kutemukan di antara bunga-bunga kuning.” Petik satu bunga untuk Melati.",
        "Di balik kelopaknya ada sehelai bulu hitam. Rawing pasti tahu letak foto pertama kalian!",
        "Di foto itu, Lopi masih muat di telapak tangan Melati. Satukan bunga dan foto di dekat pintu.",
        "Bunga dan foto sudah siap. Sambut Melati mulai 16.45.",
      ]
    : [
        "Melati berangkat terburu-buru. Di karpet tertinggal surat dengan dua cap kaki.",
        "“Hari ini tepat setahun kita serumah!” Rawing menyeret ujung pita merah ke atas tangga.",
        "Pita ini milik kalung pertama Lopi. Dari pondok taman terdengar gemerincing loncengnya.",
        "Lonceng kecil itu masih berbunyi. Bawa pulang dan ikat dengan pita sebagai hadiah untuk Melati.",
        "Hadiah sudah siap. Sambut Melati mulai 16.45 di pintu taman.",
      ];
  return {
    place: places[d.chapter],
    action: actions[d.chapter],
    line: lines[d.chapter],
    title: second ? "Foto pertama" : "Lonceng yang hilang",
  };
}
export function storyPrompt() {
  const j = journal();
  return j.place && nearSpot(d, j.place, 0.62) ? j.action : "";
}
export function collectStory() {
  if (d.saga) return takeStep();
  d.chapter++;
  d.storyAt = d.t;
  if (d.day === 8 && d.chapter === 4) d.doors |= 1 << 3;
  if (d.day === 1 && d.chapter === 2)
    d.stats[0] = Math.min(100, d.stats[0] + 25);
  if (d.day === 2 && d.chapter === 3)
    d.stats[1] = Math.min(100, d.stats[1] + 20);
  if (d.chapter === 4) {
    relationship(1, 7);
    relationship(0, 5);
    badge("Episode " + d.day);
  }
  tone(784, 0.24, 1050);
  notify(journal().line);
  save();
}
export function endingLine() {
  if (d.chapter === 4) {
    if (d.day <= 10)
      return (
        episode(d.day).ending +
        (profile.bond[2] < 30
          ? " Besok jangan pecahkan apa-apa lagi, ya."
          : d.greeted
            ? " Senangnya disambut kalian!"
            : "")
      );
    const line =
      d.day % 2 === 0
        ? "Foto kita! Dulu kamu sekecil itu, Lopi."
        : "Lonceng pertamamu! Kukira sudah hilang waktu kita pindah.";
    return (
      line +
      (d.greeted
        ? " Sini, kalian berdua. Peluk dulu!"
        : d.friend === "Usil"
          ? " Rawing, kok kadonya basah?"
          : " Terima kasih, Lopi dan Rawing.")
    );
  }
  if (d.chapter >= 2)
    return "Besok kita cari sisanya bersama, ya? Sekarang waktunya makan malam.";
  return d.greeted
    ? "Terima kasih sudah menyambutku, Lopi!"
    : "Aku pulang, Lopi dan Rawing!";
}
export function tokens(scene: T.Scene) {
  const root = put(scene, new T.Group());
  const paper = put(root, new T.Group()),
    bow = put(root, new T.Group()),
    bell = put(root, new T.Group()),
    gift = put(root, new T.Group()),
    flower = put(root, new T.Group()),
    photo = put(root, new T.Group());
  box(paper, "#fff7db", 0, 0, 0, 0.29, 0.19, 0.022, 0.009);
  for (const s of [-1, 1])
    box(
      paper,
      "#d4a17a",
      s * 0.069,
      0.033,
      0.013,
      0.18,
      0.008,
      0.006,
    ).rotation.z = s * 0.68;
  egg(paper, "#de3553", 0, -0.02, 0.02, 0.032, 0.032, 0.014);
  for (const parent of [bow, gift]) {
    for (const s of [-1, 1]) {
      const loop = put(
        parent,
        new T.Mesh(
          new T.TorusGeometry(0.055, 0.016, 8, 24),
          new T.MeshStandardMaterial({ color: "#e52254" }),
        ),
        s * 0.071,
        parent === gift ? 0.158 : 0.02,
        0,
      );
      loop.scale.x = 1.4;
      loop.rotation.z = s * 0.47;
    }
    egg(parent, "#ff566a", 0, parent === gift ? 0.13 : 0, 0, 0.04);
  }
  egg(bell, "#ffb832", 0, 0, 0, 0.104);
  egg(bell, "#a46516", 0, 0.1, 0, 0.027);
  box(bell, "#65362a", 0, -0.027, 0.097, 0.082, 0.012, 0.01);
  box(gift, "#ffdb91", 0, 0, 0, 0.31, 0.23, 0.27, 0.014);
  box(gift, "#e12f62", 0, 0, 0, 0.052, 0.24, 0.28);
  box(gift, "#e12f62", 0, 0, 0, 0.32, 0.24, 0.044);
  for (let i = 0; i < 8; i++)
    egg(
      flower,
      "#ffce36",
      0.074 * Math.sin(i * 0.785),
      0.074 * Math.cos(i * 0.785),
      0,
      0.047,
    );
  egg(flower, "#a95a26", 0, 0, 0.019, 0.056);
  box(photo, "#fff9ec", 0, 0, 0, 0.295, 0.24, 0.016);
  box(photo, "#92d0c2", 0, 0.015, 0.011, 0.26, 0.17, 0.009);
  for (const s of [-1, 1]) {
    const c = s > 0 ? "#39353d" : "#fff0dc";
    egg(photo, c, s * 0.059, 0.01, 0.025, 0.05);
    for (const k of [-1, 1])
      box(
        photo,
        c,
        s * 0.059 + k * 0.033,
        0.05,
        0.025,
        0.028,
        0.03,
        0.014,
      ).rotation.z = 0.78;
  }
  const blanket = put(root, new T.Group()),
    bowl = put(root, new T.Group()),
    ball = put(root, new T.Group()),
    paw = put(root, new T.Group()),
    torch = put(root, new T.Group()),
    key = put(root, new T.Group()),
    battery = put(root, new T.Group());
  for (let i = 0; i < 3; i++)
    box(
      blanket,
      i === 1 ? "#ffeecc" : "#e1929b",
      0,
      i * 0.034,
      0,
      0.32,
      0.046,
      0.22,
      0.02,
    );
  cyl(bowl, "#77bbaa", 0, 0, 0, 0.126, 0.069);
  cyl(bowl, "#cbeffb", 0, 0.035, 0, 0.111, 0.006);
  egg(ball, "#e35a65", 0, 0, 0, 0.093);
  cyl(ball, "#fff3b8", 0, 0, 0, 0.094, 0.026);
  egg(paw, "#c87756", 0, -0.025, 0, 0.077, 0.064, 0.036);
  for (let j = 0; j < 4; j++)
    egg(
      paw,
      "#d89470",
      (j - 1.5) * 0.052,
      0.088 - 0.021 * Math.abs(j - 1.5),
      0,
      0.022,
      0.032,
      0.018,
    );
  cyl(torch, "#204951", 0, 0, 0, 0.045, 0.21);
  cyl(torch, "#edab4e", 0, 0.113, 0, 0.065, 0.064);
  cyl(torch, "#fffbd2", 0, 0.15, 0, 0.055, 0.01);
  torch.rotation.z = 0.72;
  cyl(battery, "#477e66", 0, 0, 0, 0.043, 0.18);
  cyl(battery, "#ffe296", 0, 0.088, 0, 0.044, 0.035);
  cyl(battery, "#ddddee", 0, 0.112, 0, 0.023, 0.018);
  box(key, "#394053", 0, 0.041, 0, 0.094, 0.136, 0.045, 0.016);
  box(key, "#e3b551", 0, -0.083, 0, 0.024, 0.124, 0.021);
  box(key, "#e3b551", 0.02, -0.13, 0, 0.058, 0.023, 0.021);
  return {
    root,
    paper,
    bow,
    bell,
    gift,
    flower,
    photo,
    blanket,
    bowl,
    ball,
    paw,
    torch,
    key,
    battery,
  };
}
export function keepsakes(scene: T.Scene) {
  const {
    root,
    paper,
    bow,
    bell,
    gift,
    flower,
    photo,
    blanket,
    bowl,
    ball,
    paw,
    torch,
    key,
    battery,
  } = tokens(scene);
  const feather = put(root, new T.Group());
  egg(feather, "#d6995c", 0, 0.022, 0, 0.05, 0.109, 0.018);
  cyl(feather, "#fff1cd", 0, 0, 0.018, 0.005, 0.265);
  feather.rotation.z = -0.48;
  const items = [...root.children];
  const clues = [
    [blanket, bowl, ball, paw],
    [paper, paper, bowl, paw],
    [bell, bell, gift, ball],
    [paw, paw, blanket, blanket],
    [paw, feather, bowl, bowl],
    [paw, paw, bowl, bowl],
    [paper, flower, bow, gift, gift],
    [paw, paw, key, key],
    [torch, torch, battery, torch],
    [photo, paw, bow, paw],
  ];
  const halo = put(
    root,
    new T.Mesh(
      new T.TorusGeometry(0.24, 0.009, 8, 40),
      new T.MeshBasicMaterial({ color: "#ffd369" }),
    ),
  );
  halo.rotation.x = Math.PI / 2;
  return (t: number) => {
    const [x, y, z] = journal().place || [1.24, 0, 2.78];
    if (d.day === 7 && d.chapter === 4) root.position.set(-1.55, 0.087, 0.43);
    else root.position.set(x, y + 0.055, z);
    root.visible = !d.vet && !d.morning && !d.free && Math.abs(d.y - y) < 1.4;
    const selected = d.saga
      ? [paw, paper, d.choice ? bow : flower, d.saga === 7 ? key : gift][
          d.chapter
        ]
      : d.day <= 10
        ? clues[d.day - 1][d.chapter]
        : [
            paper,
            d.day % 2 ? bow : flower,
            d.day % 2 ? bell : photo,
            gift,
            gift,
          ][d.chapter];
    if (!selected) {
      root.visible = false;
      return;
    }
    for (const obj of items) obj.visible = obj === selected;
    selected.rotation.y =
      d.chapter === 4 ? 0.35 : d.yaw + 0.23 * Math.sin(t * 2);
    selected.position.y =
      d.chapter === 4 ? 0.08 : 0.19 + 0.036 * Math.sin(3 * t);
    halo.visible = d.chapter !== 4;
    halo.scale.setScalar(1 + 0.08 * Math.cos(t * 4));
  };
}
