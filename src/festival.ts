import * as T from "three";
import type { Round } from "./party";
import { put, box, egg, label } from "./model";
import { d } from "./day";

export const modes = {
  heist: [
    "Polisi dan Pencuri",
    "Polisi menyentuh pembawa ikan sebelum sampai ke karpet. Pencuri mengambil ikan di dapur dan mengantarnya ke karpet. Tim pertama dengan tiga poin menang.",
  ],
  quiet: [
    "Jangan Bangunkan Melati",
    "Dua kucing mengambil bekal berbeda di dapur dan kamar atas. Semua berkumpul di taman. Lari, lompat dan meong menambah suara.",
  ],
  lava: [
    "Lantai Adalah Lava",
    "Saat lantai memerah, bertahan di perabot selama mungkin. Ada lima detik untuk naik setiap siklus.",
  ],
  lan: [
    "Sembunyi dari Lan",
    "Cari persembunyian di halaman dalam 12 detik. Bertahan di luar rumah atau bersembunyi di mobil dan kardus. Jika tertangkap, poin berhenti selama empat detik.",
  ],
  pillow: [
    "Perang Bantal",
    "Berlari dan senggol lawan di kasur atas. Setiap dorongan memberi satu poin. Raih lima poin dulu.",
  ],
  escape: [
    "Misi Kabur",
    "Injak dua pelat di teras dan kebun secara bersamaan selama dua detik. Setelah terbuka, berkumpul di gerbang taman.",
  ],
  box: [
    "Raja Kardus",
    "Kuasai kardus sendirian. Setiap 30 detik kardus berpindah dari karpet bawah ke taman lalu lantai atas.",
  ],
  statue: [
    "Manekin",
    "Lewati tiga penanda di jalan taman. Berhenti saat Melati menoleh. Bergerak saat merah menghapus satu penanda.",
  ],
};
export type Festival = keyof typeof modes;
export function festivalHint(s: Round, i: number, names: string[]) {
  const score = (s.score[i] / 1000).toFixed(1) + " dtk";
  switch (s.mode) {
    case "heist":
      return (
        (s.players.indexOf(i) % 2 ? "Pencuri" : "Polisi") +
        " · " +
        (s.carrier < 0
          ? "Ikan di dapur"
          : s.carrier === i
            ? "Bawa ke karpet"
            : "Kejar " + names[s.carrier]) +
        " · " +
        s.score[i] +
        "/3"
      );
    case "quiet":
      return (
        (s.items.includes(i) || (s.items[0] >= 0 && s.items[1] >= 0)
          ? "Taman " + s.together + "/" + s.players.length
          : s.items[0] < 0
            ? "Bekal dapur"
            : "Bekal kamar atas") +
        " · Suara " +
        Math.floor(s.noise) +
        "%"
      );
    case "lava":
      return (
        (s.alarm
          ? "Lava! Naik!"
          : "Aman " +
            Math.ceil(5 - (((90000 - s.left) / 1000) % 12)) +
            " dtk") +
        " · " +
        score
      );
    case "lan":
      return s.left > 78000
        ? "Ke halaman · " + Math.ceil((s.left - 78000) / 1000)
        : s.delay[i]
          ? "Tertangkap!"
          : (d.z < 4 ? "Keluar rumah" : "Hindari Lan") + " · " + score;
    case "pillow":
      return (
        (s.delay[i] ? "Pulihkan tenaga" : "Senggol di kasur") +
        " · " +
        s.score[i] +
        "/5"
      );
    case "escape":
      return s.stage
        ? "Gerbang · " + s.together + "/" + s.players.length
        : "Pelat taman · " +
            s.together +
            "/2 · " +
            (s.still / 1000).toFixed(1) +
            " dtk";
    case "box":
      return (
        s.marks[s.stage][3] + " · " + (s.holder === i ? "Kuasai! " : "") + score
      );
    case "statue":
      return (s.alarm ? "DIAM!" : "Jalan") + " · " + s.score[i] + "/3";
  }
}
export function festivalModels(scene: T.Scene) {
  const ring = new T.RingGeometry(0.76, 0.85, 48);
  const pads = [0, 1, 2].map(() => {
    const o = put(
      scene,
      new T.Mesh(
        ring,
        new T.MeshBasicMaterial({ color: "#ffcc55", side: T.DoubleSide }),
      ),
    );
    o.rotation.x = -Math.PI / 2;
    return o;
  });
  const crate = put(scene, new T.Group());
  for (const i of [-1, 1]) {
    box(crate, "#b77442", i * 0.46, 0.16, 0, 0.025, 0.32, 0.92);
    box(crate, "#de9e63", 0, 0.16, i * 0.46, 0.92, 0.32, 0.025);
  }
  const fish = put(scene, new T.Group());
  egg(fish, "#55b6c4", 0, 0, 0, 0.16, 0.077, 0.045);
  box(fish, "#ff9464", -0.17, 0, 0, 0.1, 0.1, 0.04).rotation.z = 0.78;
  egg(fish, "#19121b", 0.092, 0.02, 0.043, 0.014);
  const pad = put(scene, new T.Group());
  box(pad, "#f99baf", 0, 0, 0, 0.56, 0.16, 0.41, 0.07);
  const danger = put(
    scene,
    new T.Mesh(
      new T.PlaneGeometry(7.9, 8.85),
      new T.MeshBasicMaterial({
        color: "#ff5117",
        transparent: true,
        opacity: 0.56,
        depthWrite: false,
      }),
    ),
  );
  danger.rotation.x = -Math.PI / 2;
  const caption = label(scene, "FINIS", 1.97, 0.7, 16.5, 0.77);
  return (
    s: Round | null,
    i: number,
    cat: T.Group,
    remote: (i: number) => T.Group | undefined,
    camera: T.Camera,
  ) => {
    for (const o of [...pads, crate, fish, pad, danger, caption])
      o.visible = false;
    if (!s || s.phase !== "play" || !s.marks) return;
    const kind = s.mode;
    if (kind === "pillow") {
      pad.visible = true;
      pad.position.copy(cat.position);
      pad.position.y += 0.54;
    }
    if (kind === "lava" && s.alarm) {
      danger.visible = true;
      danger.position.set(0, d.y >= 2.8 ? 3.04 : 0.045, -0.5);
    }
    if (kind === "statue") {
      caption.visible = true;
      caption.quaternion.copy(camera.quaternion);
    }
    s.marks.forEach(([x, y, z], j) => {
      if (
        (kind === "box" && j !== s.stage) ||
        (kind === "quiet" && j < 2 && s.items[j] >= 0) ||
        (kind === "escape" && (j === 2) !== !!s.stage) ||
        (kind === "statue" && j !== s.score[i])
      )
        return;
      const o = pads[j];
      o.visible = true;
      o.position.set(x, y + 0.061, z);
      o.material.color.set(
        s.alarm ? "#ff2b48" : j === 1 ? "#4bdef4" : "#ffc34a",
      );
      if (kind === "box") {
        crate.visible = true;
        crate.position.set(x, y + 0.035, z);
      }
    });
    if (kind === "heist") {
      fish.visible = true;
      const carrier = s.carrier === i ? cat : remote(s.carrier);
      if (carrier) fish.position.copy(carrier.position).y += 0.65;
      else fish.position.set(-1.32, 0.36, -2.21);
      fish.rotation.y += 0.03;
    }
  };
}
