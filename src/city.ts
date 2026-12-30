import * as T from "three";
import { box, egg, cyl, mesh, put, label } from "./model";

export const districtName = (s: number) =>
  s < 50
    ? "Alun-Alun Cimahi"
    : s < 138
      ? "Jend. Amir Machmud"
      : s < 216
        ? "Cimindi"
        : s < 286
          ? "Gunung Batu"
          : s < 328
            ? "Pasteur"
            : s < 476
              ? "Jembatan Pasupati"
              : s < 545
                ? "Surapati"
                : s < 602
                  ? "Gasibu"
                  : "Gedung Sate";

const ivory = "#fff6dd",
  roof = "#3e4550",
  windowBlue = "#395669",
  gold = "#e4aa4b";
export function buildCity(
  scene: T.Scene,
  at: (s: number, x: number) => T.Group,
  end: number,
) {
  function board(
    g: T.Group,
    name: string,
    y: number,
    z: number,
    width: number,
    bg = "#126451",
  ) {
    const o = label(g, name, 0, y, z, width, bg, "#fff8dc");
    o.scale.y = 0.66;
    // Keep lettered signs separate from the merged, repeating street pieces.
    scene.attach(o);
  }
  function tier(g: T.Group, y: number, w: number, h: number, color = roof) {
    const m = mesh(
      g,
      new T.CylinderGeometry(w * 0.36, w * 0.73, h, 4),
      color,
      0,
      y,
      0,
    );
    m.rotation.y = Math.PI / 4;
    box(g, color, 0, y - h / 2, 0, w * 1.04, 0.16, w * 1.04);
  }
  function pole(
    g: T.Group,
    x: number,
    y: number,
    z: number,
    tx: number,
    ty: number,
    tz: number,
    r: number,
    c: string,
  ) {
    const dir = new T.Vector3(tx - x, ty - y, tz - z);
    const m = cyl(
      g,
      c,
      (x + tx) / 2,
      (y + ty) / 2,
      (z + tz) / 2,
      r,
      dir.length(),
    );
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  }
  function tree(g: T.Group, i: number) {
    cyl(g, "#80503c", 0, 1.78, 0, 0.16, 3.55);
    egg(g, i % 5 ? "#45804e" : "#ee8d86", 0, 4.35, 0, 1.86, 2.07, 1.78);
    egg(g, "#77a852", 0.64, 3.45, 0.4, 1.22, 1.36, 1.28);
    egg(g, "#608651", 0, 0.012, 0, 2.4, 0.01, 1.55);
  }
  const masjid = at(32, -18);
  masjid.rotation.y += 0.64;
  box(masjid, ivory, 0, 3, 0, 18, 6, 13);
  for (let i = -4; i <= 4; i++) {
    box(masjid, "#266556", i * 1.88, 2.3, 6.6, 1.36, 4.4, 0.23);
    box(masjid, ivory, i * 1.88, 5, 6.72, 1.08, 0.36, 0.23);
  }
  for (let i = 0; i < 3; i++) {
    tier(masjid, 7 + i * 2.5, 17 - i * 5.2, 2.5, "#287466");
    if (i < 2)
      box(masjid, ivory, 0, 8.26 + 2.5 * i, 0, 11 - i * 5, 0.92, 10 - i * 5);
  }
  cyl(masjid, gold, 0, 13.6, 0, 0.08, 2.3);
  for (const i of [-1, 1]) {
    const tower = put(masjid, new T.Group(), i * 10.7, 0, 7);
    box(tower, ivory, 0, 6, 0, 2.1, 12, 2.1);
    box(tower, "#246a59", 0, 7, 1.06, 0.81, 7, 0.1);
    box(tower, ivory, 0, 12, 0, 3, 0.9, 3);
    tier(tower, 13.46, 3.15, 2.2, "#267367");
  }
  board(masjid, "MASJID AGUNG CIMAHI", 5.57, 6.96, 7.6);
  const park = at(17, 9);
  park.rotation.y -= 0.55;
  box(park, "#dbd3be", 0, 0.43, 0, 8, 0.86, 1);
  board(park, "ALUN-ALUN CIMAHI", 1.56, 0.51, 7.8, "#27605a");
  for (let i = 0; i < 6; i++) {
    const g = at(11 + i * 6.3, 6);
    box(g, "#995937", 0, 0.52, 0, 0.54, 0.13, 2);
    for (const z of [-0.77, 0.77]) box(g, roof, 0, 0.25, z, 0.28, 0.49, 0.11);
    tree(at(13 + i * 6.3, 13), i);
  }
  for (let s = 47, i = 0; s < 540; s += 10, i++) {
    for (const side of [-1, 1]) {
      if (side === 1 && Math.abs(s - 488) < 14) continue;
      const viaduct = s > 300 && s < 478;
      const g = at(s, side * (viaduct ? 17 : 10));
      g.position.y = 0;
      g.rotation.y -= (side * Math.PI) / 2;
      const floors = viaduct
        ? 3 + ((i * 7 + side + 1) % 5)
        : 1 + ((i + side + 2) % 3);
      const color = ["#ffc297", "#fef0c3", "#79c2ba", "#e9a69c", "#e8e4d5"][
        (i + side + 1) % 5
      ];
      box(g, color, 0, 1.63 * floors, 0, 8.7, 3.26 * floors, 6);
      for (let j = 0; j < floors; j++) {
        box(g, windowBlue, 0, 1.65 + 3.26 * j, 3.02, 7.36, 1.84, 0.12);
        for (const x of [-2, 0, 2])
          box(g, ivory, x, 1.65 + 3.26 * j, 3.13, 0.1, 1.87, 0.15);
        box(g, ivory, 0, 3.26 * j + 3.12, 3.3, 8.9, 0.22, 1.14);
      }
      if (!viaduct) {
        box(
          g,
          i % 2 ? "#ac4933" : "#2c806e",
          0,
          2.81,
          3.64,
          8.4,
          0.16,
          1.23,
        ).rotation.x = 0.27;
        if (i % 3 === 0)
          board(
            g,
            ["WARUNG NASI", "TOKO ROTI", "BASO TAHU", "ES CENDOL"][
              (i + side + 1) % 4
            ],
            3.45,
            3.53,
            5.7,
            "#ae4032",
          );
        tree(at(s + 4.5, side * 5.82), i);
      }
    }
  }
  for (const [s, name] of [
    [66, "Cimindi ↑"],
    [136, "Bandung ↑"],
    [247, "Pasteur ↑"],
    [313, "Pasupati ↑"],
    [493, "Gasibu ↑"],
    [545, "Gedung Sate ↑"],
  ] as const) {
    const sign = at(s, -2.08);
    cyl(sign, roof, -2.22, 2.7, 0, 0.079, 5.4);
    box(sign, roof, 0, 5.4, 0, 4.64, 0.12, 0.14);
    board(sign, name, 4.98, 0.1, 4.3);
  }
  for (let s = 145; s < 477; s += 4) {
    if (s > 212 && s < 310) continue;
    for (const side of [-1, 1]) {
      const g = at(s, side * 3.97);
      box(g, "#c5c3b8", 0, 0.03, 0, 0.34, 0.84, 4.14);
      box(g, "#636d76", 0, 0.56, 0, 0.1, 0.095, 4.14);
      cyl(g, roof, 0, 0.46, 0, 0.043, 0.27);
    }
  }
  // Single plane of stays beside the traffic lane.
  const bridge = at(394, 3.92);
  box(bridge, "#ededda", 0, 12, 0, 1.16, 24, 2.23);
  box(bridge, "#b34436", -0.59, 13, 0, 0.06, 19, 0.72);
  for (let i = 0; i < 10; i++)
    for (const side of [-1, 1])
      pole(
        bridge,
        0,
        22 - i * 1.26,
        0,
        0,
        0.39,
        side * (36 - i * 3.35),
        0.077,
        "#d24c34",
      );
  for (let s = 310; s < 480; s += 17) {
    const lamp = at(s, -4.14);
    pole(lamp, 0, 0, 0, 0, 6, 0, 0.067, roof);
    pole(lamp, 0, 6, 0, 1.8, 6.52, 0, 0.066, roof);
    box(lamp, ivory, 1.84, 6.5, 0, 0.85, 0.16, 0.32);
  }
  for (let i = 0; i < 12; i++)
    for (const side of [-1, 1]) {
      tree(at(end - i * 6, side * 7.6), i);
    }
  const field = at(end - 37, -21);
  box(field, "#ca7158", 0, 0.08, 0, 23, 0.16, 57);
  box(field, "#72ad57", 0, 0.18, 0, 18, 0.08, 52);
  board(field, "GASIBU", 2, 27, 8);
  for (const s of [58, 103, 128, 236, 268, 298, 515]) {
    const bus = at(s, s % 2 ? 5.88 : -5.88);
    if (s % 2) bus.rotation.y += Math.PI;
    box(bus, "#25785d", 0, 0.7, 0, 1.73, 0.95, 3.86);
    box(bus, "#ebcf70", 0, 1.43, 0, 1.68, 0.78, 3.63);
    box(bus, windowBlue, 0, 1.43, 0, 1.71, 0.6, 3.68);
    box(bus, "#205d49", 0, 1.86, 0, 1.76, 0.12, 3.76);
    for (const side of [-1, 1]) {
      for (const z of [-1.18, 1.18])
        cyl(bus, roof, side * 0.8, 0.33, z, 0.326, 0.21).rotation.z = 1.57;
      for (const z of [-1.77, -0.56, 0.51, 1.77])
        box(bus, "#ebcf70", side * 0.85, 1.43, z, 0.061, 0.79, 0.074);
      box(bus, "#f75c42", side * 0.61, 0.78, 1.94, 0.28, 0.21, 0.045);
      box(bus, ivory, side * 0.61, 0.78, -1.94, 0.33, 0.19, 0.045);
    }
    box(bus, "#ffd560", 0, 0.59, 1.94, 0.41, 0.141, 0.045);
    box(bus, roof, 0, 0.36, 1.95, 1.7, 0.12, 0.08);
  }
  const palace = at(end, 0);
  palace.position.z -= 32;
  box(palace, "#d5c3ac", 0, 0.014, 18, 5.6, 0.045, 28);
  for (const side of [-1, 1]) {
    box(palace, "#417840", side * 4, 0.34, 19, 1.19, 0.69, 20);
    for (let i = 0; i < 14; i++)
      egg(
        palace,
        i % 2 ? "#e85865" : "#fff3a2",
        side * 4,
        0.72,
        10 + i * 1.38,
        0.35,
        0.18,
        0.51,
      );
    cyl(palace, "#dddddf", side * 6, 5, 15, 0.046, 10);
    box(palace, "#ed2638", side * 6 + 0.9, 9.67, 15, 1.82, 0.57, 0.06);
    box(palace, ivory, side * 6 + 0.9, 9.11, 15, 1.82, 0.57, 0.06);
    for (let j = 0; j < 8; j++)
      box(palace, "#eef2da", side * (7.1 + 2.1 * j), 1, 20, 0.26, 2, 0.29);
    for (let j = 0; j < 3; j++)
      box(
        palace,
        "#303538",
        side * 14.48,
        0.41 + j * 0.55,
        20,
        14.6,
        0.07,
        0.09,
      );
  }
  box(palace, ivory, 0, 4, 0, 49, 8, 8);
  box(palace, roof, 0, 8.2, 0, 50, 0.51, 9);
  for (let j = -11; j <= 11; j++) {
    const x = j * 2;
    for (const y of [2.3, 5.8])
      box(palace, windowBlue, x, y, 4.07, 1.18, 2.43, 0.14);
    box(palace, "#f7e4c5", x + 0.86, 4, 4.24, 0.23, 8, 0.48);
  }
  for (const side of [-1, 1]) {
    const wing = put(palace, new T.Group(), side * 22, 0, 3);
    box(wing, ivory, 0, 4.45, 0, 6.8, 8.9, 10);
    tier(wing, 9.77, 8.72, 2);
    for (let i = -1; i <= 1; i++)
      box(wing, windowBlue, i * 1.83, 4.43, 5.09, 1.12, 5.8, 0.2);
    for (let i = 0; i < 4; i++) {
      const palm = put(palace, new T.Group(), side * (8 + i * 4.6), 0, 13);
      cyl(palm, "#765037", 0, 4, 0, 0.19, 8);
      for (let j = 0; j < 7; j++) {
        const leaf = put(palm, new T.Group(), 0, 8, 0);
        leaf.rotation.y = j * 0.9;
        egg(leaf, "#397449", 0, 0, 1.55, 0.44, 0.18, 1.92).rotation.x = 0.23;
      }
    }
  }
  box(palace, ivory, 0, 6.2, 2, 11, 12.4, 9);
  for (let j = -2; j <= 2; j++) {
    box(palace, windowBlue, j * 1.78, 4.4, 6.56, 1.17, 8, 0.18);
    box(palace, ivory, j * 1.78, 5.87, 6.72, 1.23, 0.49, 0.29);
  }
  board(palace, "GEDUNG SATE", 9.64, 6.64, 7, roof);
  for (let i = 0; i < 3; i++) {
    const w = 13 - 3 * i,
      y = 12 + 2.62 * i;
    box(palace, ivory, 0, y - 1.34, 1, w * 0.68, 2.73, w * 0.68);
    box(palace, windowBlue, 0, y - 1.38, 1 + w * 0.34, w * 0.63, 1.13, 0.08);
    const top = put(palace, new T.Group(), 0, y, 1);
    tier(top, 0, w, 2.1);
  }
  cyl(palace, gold, 0, 20.2, 1, 0.083, 4.8);
  for (let i = 0; i < 6; i++)
    egg(palace, gold, 0, 18.84 + i * 0.55, 1, 0.3, 0.215, 0.3);
}
