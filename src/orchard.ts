import * as T from "three";
import { box, cyl, egg, label, put } from "./model";
import { d, tone } from "./day";
import { texture, contact } from "./surfaces";
import { nearSpot, type Spot } from "./activities";

export const roost: Spot = [0.68, 3.15, 20.25, "Kandang burung"];
export const atRoost = (p: { x: number; y: number; z: number }) =>
  nearSpot(p, roost, 0.68);
export const fruit = [
  [5.62, 0.84, 17.1],
  [5.87, 0.84, 17.26],
  [6.12, 0.84, 17.11],
  [6.46, 0.84, 17.2],
  [-1.55, 0.19, 16.75],
  [-1.23, 0.22, 16.39],
];
export function treeClimb() {
  let roof = false;
  let elapsed = 0,
    dir = 0,
    from = new T.Vector3(),
    yaw = 0;
  function prompt() {
    if (dir) return "";
    if (d.y === 0 && Math.hypot(d.x - 7.39, d.z - 4.88) < 0.68)
      return "Naik atap";
    if (d.y === 6.28 && Math.hypot(d.x - 6.52, d.z - 4.98) < 0.65)
      return "Turun atap";
    if (d.y === 0 && Math.hypot(d.x - 1.97, d.z - 19.55) < 0.87 && d.z < 20)
      return "Panjat pohon";
    if (d.y === 3.15 && Math.hypot(d.x - 1.22, d.z - 19.68) < 0.56)
      return "Turun pohon";
    return "";
  }
  function begin(id: string) {
    if (!id || id !== prompt()) return false;
    roof = id.endsWith("atap");
    dir = d.y === 0 ? 1 : -1;
    elapsed = 0;
    from.set(d.x, d.y, d.z);
    yaw = d.yaw;
    tone(428, 0.18, 670);
    return true;
  }
  function step(dt: number) {
    if (!dir) return 0;
    if (roof) {
      if (d.x < 5 || d.z > 6 || d.z < 4) {
        dir = 0;
        return 0;
      }
      elapsed += dt;
      const u = Math.min(1, elapsed / 5),
        s = dir === 1 ? u : 1 - u;
      const align = T.MathUtils.smootherstep(u, 0, 0.09),
        land = T.MathUtils.smootherstep(s, 0.915, 1),
        rise = T.MathUtils.smootherstep(s, 0.03, 0.92);
      const tilt =
        T.MathUtils.smoothstep(s, 0, 0.1) *
        (1 - T.MathUtils.smoothstep(s, 0.88, 0.96));
      d.x = T.MathUtils.lerp(from.x, 7.39 - 0.87 * land, align);
      d.z = T.MathUtils.lerp(from.z, 4.98 - 0.36 * tilt, align);
      d.y = 6.28 * rise + 0.29 * Math.sin(land * Math.PI);
      d.yaw = yaw + Math.atan2(-Math.sin(yaw), Math.cos(yaw)) * align;
      if (u === 1) dir = 0;
      return tilt;
    }
    if (Math.abs(d.x - 1.97) > 1.65 || Math.abs(d.z - 19.65) > 1.3) {
      dir = 0;
      return 0;
    }
    elapsed += dt;
    // Both directions follow the same path. Clear the lip before moving sideways.
    const u = Math.min(1, elapsed / 3.35),
      s = dir > 0 ? u : 1 - u;
    const ease = (a: number, b: number) => T.MathUtils.smootherstep(s, a, b);
    const mount = ease(0.035, 0.17),
      land = ease(0.81, 0.97);
    const tilt = mount * (1 - land);
    const align = T.MathUtils.smootherstep(u, 0, 0.115);
    const rise = T.MathUtils.clamp((s - 0.17) / 0.62, 0, 1);
    const over = ease(0.77, 0.88);
    d.x = T.MathUtils.lerp(from.x, 1.97 - 0.75 * ease(0.855, 0.977), align);
    d.z = T.MathUtils.lerp(from.z, 19.59 + 0.535 * mount - 0.445 * land, align);
    d.y = 0.394 * mount + 9 * 0.254 * rise + 0.69 * over - 0.22 * ease(0.94, 1);
    if (s === 1) d.y = 3.15;
    d.yaw =
      yaw +
      Math.atan2(Math.sin(Math.PI - yaw), Math.cos(Math.PI - yaw)) *
        T.MathUtils.smoothstep(u, 0, 0.26);
    if (u === 1) dir = 0;
    return tilt;
  }
  return { prompt, begin, step, active: () => dir !== 0, roof: () => roof };
}
type Wall = {
  x: number;
  z: number;
  w: number;
  l: number;
  h: number;
  b: number;
};
export function orchard(g: T.Group, walls: Wall[]) {
  const bark = "#815035",
    oak = "#c18350",
    dark = "#654231",
    cream = "#fff0cc",
    red = "#b84e40",
    green = "#458779";
  function solid(
    c: string,
    x: number,
    z: number,
    w: number,
    l: number,
    b: number,
    h: number,
  ) {
    walls.push({ x, z, w, l, b, h });
    return box(g, c, x, (b + h) / 2, z, w, h - b, l);
  }
  function branch(a: number[], b: number[], radius: number) {
    const p = new T.Vector3(...a),
      q = new T.Vector3(...b),
      m = p.clone().lerp(q, 0.5);
    const o = cyl(g, bark, m.x, m.y, m.z, radius, p.distanceTo(q));
    o.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      q.sub(p).normalize(),
    );
  }
  // Passage through the original rear fence.
  for (const x of [0.65, 3.29]) solid(dark, x, 14, 0.16, 0.19, 0, 2.53);
  solid(oak, 1.97, 14, 3.19, 0.29, 2.24, 2.48);
  label(g, "KEBUN", 1.97, 2.34, 13.835, 1.03, green, cream).rotation.y =
    Math.PI;
  for (let j = 0; j < 8; j++)
    box(g, "#d4bda2", 1.97, 0.008, 13.45 + j * 0.72, 1.42, 0.029, 0.68, 0.014);
  solid(cream, 10, 19.5, 0.14, 11.14, 0, 2);
  solid(cream, -6, 15.13, 0.14, 2.28, 0, 2);
  solid(cream, -6, 21.67, 0.14, 6.67, 0, 2);
  box(g, "#c8b9a7", -9, -0.06, 19.5, 6, 0.12, 11);
  solid(cream, -12, 19.5, 0.14, 11.1, 0, 2);
  for (const z of [14, 25]) solid(cream, -9, z, 6, 0.16, 0, 2);
  solid(bark, -10.96, 16, 0.94, 3.4, 0, 0.77);
  for (let j = 0; j < 8; j++)
    egg(
      g,
      j % 2 ? "#86b3b8" : "#b8d0de",
      -10.96,
      0.81,
      14.7 + 0.36 * j,
      0.24,
      0.062,
      0.097,
    );
  for (let j = 0; j < 10; j++)
    box(
      g,
      j % 2 ? red : cream,
      -10.9,
      2.28,
      14.45 + j * 0.37,
      2.2,
      0.1,
      0.37,
    ).rotation.z = -0.137;
  label(g, "IKAN SEGAR", -9.81, 2.04, 16, 1.24, green, cream).rotation.y =
    Math.PI / 2;
  for (const z of [14.52, 17.76]) solid(dark, -11.51, z, 0.12, 0.12, 0, 2.38);
  for (let j = 0; j < 6; j++)
    solid(
      oak,
      -11 + (j % 2) * 0.83,
      21.1 + Math.floor(j / 2) * 0.92,
      0.78,
      0.87,
      0,
      0.49 + (j % 2) * 0.47,
    );
  solid(cream, -10.45, 22, 0.14, 4.7, 2.37, 2.54);
  box(g, red, -10.43, 2.53, 22, 3.28, 0.17, 4.81);
  for (const z of [19.71, 24.31])
    for (const x of [-11.77, -8.96]) solid(bark, x, z, 0.14, 0.14, 0, 2.53);
  // Raised pond and circling koi
  solid("#599fa6", -3.48, 18.1, 2.79, 2.04, 0, 0.23);
  for (const x of [-4.89, -2.07]) solid(dark, x, 18.1, 0.092, 2.19, 0, 0.34);
  for (const z of [17.04, 19.16]) solid(dark, -3.48, z, 2.84, 0.091, 0, 0.34);
  const koi = Array.from({ length: 5 }, (_, i) => {
    const f = put(g, new T.Group());
    f.userData.dynamic = true;
    egg(f, cream, 0, 0, 0, 0.072, 0.029, 0.186);
    egg(f, i % 2 ? red : "#f59b31", 0, 0.009, -0.055, 0.071, 0.026, 0.061);
    egg(f, cream, 0, 0, 0.191, 0.089, 0.015, 0.059);
    return f;
  });
  // Rooftop catwalk, ladder and railings
  solid(oak, 1.43, 5.04, 10.97, 1.13, 6.14, 6.28);
  for (const z of [4.51, 5.56])
    solid(dark, 1.43, z, 10.94, 0.058, 6.28, 7.4).visible = false;
  for (const z of [4.51, 5.56])
    box(g, dark, 1.43, 6.65, z, 10.94, 0.062, 0.058);
  for (let i = 0; i < 22; i++)
    box(g, cream, -3.89 + i * 0.5, 6.46, 5.56, 0.033, 0.38, 0.033);
  for (const x of [-4.03, 6.88])
    solid(dark, x, 5, 0.066, 1.06, 6.28, 7.4).visible = false;
  for (const x of [7.12, 7.66]) solid(green, x, 4.49, 0.06, 0.06, 0, 6.27);
  for (let j = 0; j < 24; j++)
    box(g, oak, 7.39, 0.24 + 0.254 * j, 4.57, 0.57, 0.056, 0.097);
  label(g, "ATAP", 7.39, 1.51, 4.64, 0.53, green, cream);

  // The lantern garden continues beyond the north orchard gate.
  solid(cream, -1, 25, 10, 0.15, 0, 2);
  solid(cream, 8, 25, 4, 0.15, 0, 2);
  solid(cream, -1, 34, 10, 0.18, 0, 2.4);
  solid(cream, 8, 34, 4, 0.18, 0, 2.4);
  for (const x of [-6, 10]) solid(cream, x, 29.5, 0.18, 9.15, 0, 2.4);
  box(g, "#7ba766", 2, -0.064, 29.5, 16, 0.12, 9);
  label(g, "TAMAN LAMPION", 5, 2.19, 24.88, 1.82, red, cream).rotation.y =
    Math.PI;
  for (let j = 0; j < 11; j++)
    box(g, "#ebca98", 5, 0.012, 25.14 + j * 0.67, 1.66, 0.024, 0.62);
  for (const z of [25, 28, 32]) {
    for (const x of [3.98, 6.02]) solid(red, x, z, 0.16, 0.18, 0, 2.45);
    solid(bark, 5, z, 2.82, 0.2, 2.35, 2.52);
    for (const x of [3.72, 6.28]) {
      const lamp = egg(g, "#ff9b42", x, 1.99, z, 0.21, 0.32, 0.21);
      lamp.material.emissive.set("#f57623");
      for (const y of [1.69, 2.29]) cyl(g, red, x, y, z, 0.105, 0.087);
      cyl(g, "#ffcc56", x, 1.55, z, 0.034, 0.24);
    }
  }
  for (const x of [-4, 0, 8]) {
    for (const z of [26.8, 32.8]) {
      solid(bark, x, z, 0.27, 0.27, 0, 2.18);
      for (let j = -1; j <= 1; j++)
        egg(
          g,
          j ? "#ec97a1" : "#f8c1c4",
          x + j * 0.62,
          2.59 - 0.39 * Math.abs(j),
          z,
          1.04,
          1.03,
          1.27,
        );
    }
  }
  for (const x of [1, 8]) {
    solid(oak, x, 29.6, 1.9, 0.55, 0.38, 0.49);
    for (const i of [-1, 1])
      solid(bark, x + i * 0.72, 29.6, 0.14, 0.47, 0, 0.38);
  }
  solid(red, 5, 31.85, 1.08, 0.62, 0, 0.55);
  for (const x of [4.66, 5.34])
    box(g, "#fec060", x, 0.282, 31.85, 0.076, 0.568, 0.647);
  box(g, "#ffe398", 5, 0.34, 31.51, 0.18, 0.16, 0.055);
  solid("#589fad", -2, 29.55, 4.5, 2.7, 0, 0.1);
  for (const z of [28.18, 30.92]) solid(oak, -2, z, 4.8, 0.15, 0, 0.18);
  for (const x of [-4.32, 0.32]) solid(oak, x, 29.55, 0.16, 2.78, 0, 0.18);
  for (let j = 0; j < 9; j++)
    solid(oak, -2, 28.22 + j * 0.335, 1.16, 0.316, 0.18, 0.26);
  for (let j = 0; j < 7; j++)
    cyl(
      g,
      "#409767",
      -2 + 1.45 * (j % 2 ? 1 : -1),
      0.111,
      28.55 + j * 0.32,
      0.21,
      0.018,
    );

  for (const x of [-5.89, 9.89]) box(g, dark, x, 2, 19.5, 0.26, 0.12, 11.14);
  box(g, dark, 2, 2, 25, 16, 0.12, 0.31);
  for (let i = 0; i < 20; i++) {
    if (i === 2 || i === 3) continue;
    const x = i < 10 ? -5.48 : 9.48,
      z = 14.52 + (i % 10) * 1.07;
    egg(g, i % 2 ? "#579150" : "#85a849", x, 0.62, z, 0.69, 0.93, 0.84);
    box(g, bark, x, 1.02, z, 0.116, 2, 0.116);
  }
  // Lookout around an old tree, with a clear climbing slot on its south face.
  function grain(
    obj: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>,
    vertical = false,
  ) {
    const wood = texture("wood").clone();
    wood.repeat.set(2, vertical ? 3 : 4);
    wood.rotation = vertical ? Math.PI / 2 : 0;
    wood.needsUpdate = true;
    obj.material = obj.material.clone();
    obj.material.map = wood;
    obj.material.bumpMap = wood;
    obj.material.bumpScale = 0.045;
  }
  grain(cyl(g, bark, 1.97, 2.76, 20.52, 0.35, 5.52), true);
  for (let k = 0; k < 19; k++) {
    const a = (k * 2 * Math.PI) / 19;
    cyl(
      g,
      k % 2 ? "#75442e" : "#925a38",
      1.97 + 0.341 * Math.cos(a),
      2.5,
      20.52 + 0.341 * Math.sin(a),
      0.015 + 0.008 * Math.sin(k * 6.8),
      4.9,
    );
  }
  walls.push({ x: 1.97, z: 20.52, w: 0.67, l: 0.67, b: 0, h: 5.5 });
  contact(g, 1.97, 0.002, 20.52, 4.8, 4.9, 0.75);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      x = Math.sin(a),
      z = Math.cos(a);
    branch(
      [1.97, 3.98 + (i % 3) * 0.29, 20.52],
      [1.97 + x * 1.84, 5.56, 20.52 + z * 1.84],
      0.112,
    );
    branch(
      [1.97, 0.49, 20.52],
      [1.97 + x * 0.8, 0.018, 20.52 + z * 0.8],
      0.089,
    );
    for (let j = 0; j < 3; j++)
      egg(
        g,
        ["#508348", "#789943", "#8eaf59"][j],
        1.97 + x * (2.1 - j * 0.68),
        5.69 + j * 0.44 + 0.23 * Math.sin(i * 7),
        20.52 + z * (2.1 - j * 0.68),
        1.04,
        0.89,
        1.08,
      );
  }
  for (let j = 0; j < 11; j++)
    box(g, oak, 1.97, 0.24 + j * 0.254, 20.16, 0.49, 0.055, 0.105);
  for (const x of [0.87, 3.07])
    grain(solid(oak, x, 20.56, 1.48, 2.74, 2.99, 3.15));
  grain(solid(oak, 1.97, 21.14, 0.72, 1.58, 2.99, 3.15));
  for (const x of [0.22, 3.72]) {
    for (const z of [19.3, 21.83]) solid(dark, x, z, 0.095, 0.095, 3.15, 3.71);
    solid(bark, x, 20.56, 0.08, 2.64, 3.57, 3.68);
    branch([1.97, 1.65, 20.52], [x, 3.04, 20.57], 0.1);
  }
  for (let i = 0; i < 11; i++)
    box(g, "#985d39", 0.27 + i * 0.34, 3.152, 21.13, 0.012, 0.006, 1.55);
  solid(dark, 1.97, 21.87, 3.56, 0.074, 3.55, 3.66);
  // Aviary with a framed entrance, perches and a pitched canopy.
  for (const x of [0.23, 1.13]) {
    solid(green, x, 21.18, 0.084, 1.16, 3.15, 4.12);
    for (const z of [20.61, 21.74])
      box(g, cream, x, 3.66, z, 0.114, 1.03, 0.108);
  }
  solid(green, 0.68, 21.74, 0.96, 0.086, 3.15, 4.1);
  solid(cream, 0.68, 20.61, 0.94, 0.08, 3.8, 4.1);
  for (const side of [-1, 1]) {
    box(g, red, 0.68 + side * 0.31, 4.19, 21.18, 0.73, 0.084, 1.56).rotation.z =
      -side * 0.46;
    for (let i = 0; i < 3; i++)
      box(
        g,
        oak,
        0.68 + side * (0.33 + i * 0.043),
        3.48,
        20.603,
        0.022,
        0.67,
        0.026,
      );
  }
  // The threshold is crossed only by the enter/exit action.
  walls.push({ x: 0.68, z: 20.59, w: 0.91, l: 0.075, b: 3.15, h: 3.8 });
  solid(bark, 0.68, 20.56, 0.94, 0.119, 3.15, 3.24);
  const door = put(g, new T.Group(), 0.339, 3.24, 20.515);
  door.userData.dynamic = true;
  for (let i = 0; i < 6; i++)
    box(
      door,
      i % 2 ? "#458578" : "#387568",
      0.056 + i * 0.113,
      0.276,
      0,
      0.112,
      0.55,
      0.034,
      0.005,
    );
  for (const y of [0.057, 0.494])
    box(door, cream, 0.337, y, -0.024, 0.682, 0.056, 0.035, 0.005);
  box(
    door,
    cream,
    0.338,
    0.273,
    -0.025,
    0.715,
    0.039,
    0.024,
    0.004,
  ).rotation.z = 0.548;
  for (const y of [0.08, 0.474]) cyl(door, dark, 0, y, 0, 0.024, 0.094);
  egg(door, "#f3b74f", 0.61, 0.261, -0.048, 0.036);
  box(g, "#a97148", 0.68, 3.163, 21.13, 0.84, 0.024, 1.06);
  box(g, "#eb9487", 0.68, 3.192, 21.14, 0.77, 0.047, 0.87, 0.022);
  let swing = 0;
  label(g, "PIPIT", 0.68, 3.942, 20.55, 0.56, green, cream).rotation.y =
    Math.PI;
  const bird = put(g, new T.Group(), 0.68, 4.5, 20.6);
  bird.userData.dynamic = true;
  egg(bird, "#c89058", 0, 0, 0, 0.092, 0.095, 0.133);
  egg(bird, dark, 0, 0.083, -0.083, 0.071);
  egg(bird, "#eba32f", 0, 0.066, -0.164, 0.027, 0.024, 0.042);
  const wings = [-1, 1].map((s) => {
    egg(bird, "#1e1b1b", 0.055 * s, 0.098, -0.123, 0.014);
    const pivot = put(bird, new T.Group(), 0.06 * s, 0.02, 0);
    egg(pivot, bark, s * 0.081, 0, 0, 0.119, 0.019, 0.079);
    return pivot;
  });
  let fly = 0;
  // Orchard stall, a low table, pergola and flower beds.
  solid(oak, 6.05, 17.2, 2.22, 0.82, 0.64, 0.74);
  for (const x of [5.1, 7])
    for (const z of [16.94, 17.47]) solid(dark, x, z, 0.11, 0.11, 0, 0.65);
  for (const x of [4.81, 7.32])
    for (const z of [16.4, 18.1]) solid(bark, x, z, 0.112, 0.112, 0, 2.31);
  for (let j = 0; j < 13; j++)
    box(
      g,
      j % 2 ? cream : green,
      4.65 + j * 0.226,
      2.23,
      17.18,
      0.228,
      0.084,
      2.4,
    ).rotation.x = -0.16;
  label(g, "APEL", 6.04, 1.976, 16, 0.86, red, cream).rotation.y = Math.PI;
  for (const x of [-3.97, -2.24, 5.63, 7.49]) {
    solid(bark, x, 22.28, 1.34, 3.11, 0, 0.26);
    box(g, "#5c402c", x, 0.263, 22.28, 1.22, 0.02, 2.99);
    for (let k = 0; k < 9; k++) {
      const z = 21 + k * 0.315,
        xx = x + Math.sin(k * 4) * 0.37;
      cyl(g, green, xx, 0.49, z, 0.022, 0.45);
      for (let j = 0; j < 5; j++)
        egg(
          g,
          k % 3 ? "#ffbb36" : "#ec8194",
          xx + Math.cos(j * 1.257) * 0.092,
          0.712 + Math.sin(j * 1.257) * 0.092,
          z,
          0.071,
        );
      egg(g, bark, xx, 0.712, z - 0.052, 0.06);
    }
  }
  // Layered tree line and distant houses beyond the fence.
  const backdrop = put(g, new T.Group());
  backdrop.userData.dynamic = true;
  backdrop.position.z = 31;
  const distant = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 7),
    new T.MeshStandardMaterial(),
    126,
  );
  const dummy = new T.Object3D();
  for (let j = 0; j < 126; j++) {
    const row = Math.floor(j / 42),
      k = j % 42,
      u = (k % 21) * 1.4 - 3.2;
    dummy.position.set(
      row === 0 ? u - 9 : row === 1 ? -10 - (k % 6) : 14 + (k % 6),
      2.85 + Math.sin(k * 2.73) + 0.61 * Math.sin(j * 54),
      row === 0 ? 29 + (k % 6) : u + 3,
    );
    dummy.scale.set(1.9, 2.3 + 0.56 * Math.sin(j * 1.7), 1.98);
    dummy.updateMatrix();
    distant.setMatrixAt(j, dummy.matrix);
    distant.setColorAt(
      j,
      new T.Color(["#72985a", "#598764", "#8dac69", "#426c57"][j % 4]),
    );
  }
  backdrop.add(distant);
  for (let k = 0; k < 3; k++) {
    const x = k * 8 - 6;
    box(backdrop, k === 1 ? "#f2dfc2" : "#ebb391", x, 2.3, 28, 6.65, 4.6, 3.22);
    for (const s of [-1, 1]) {
      box(
        backdrop,
        "#924838",
        x,
        4.96,
        28 + s * 0.97,
        7.13,
        0.13,
        2.38,
      ).rotation.x = s * 0.42;
      box(backdrop, "#598493", x + s * 1.43, 3.33, 26.36, 1.43, 1.29, 0.102);
      box(backdrop, cream, x + s * 1.43, 3.33, 26.272, 0.072, 1.31, 0.069);
      box(backdrop, cream, x + s * 1.43, 3.33, 26.272, 1.46, 0.069, 0.069);
    }
  }
  // Main house roof, ridge, rows of terracotta tiles and rain gutters.
  for (const s of [-1, 1]) {
    const roof = box(
      g,
      "#9b4435",
      2,
      7.01,
      -0.49 + s * 2.52,
      12.98,
      0.164,
      5.43,
    );
    roof.rotation.x = s * 0.339;
    for (let j = 0; j < 15; j++) {
      const z = 0.18 + j * 0.35;
      box(
        g,
        j % 2 ? "#b65440" : "#aa4e39",
        2,
        8.02 - z * 0.352,
        -0.49 + s * z,
        13,
        0.095,
        0.43,
      ).rotation.x = s * 0.39;
    }
    box(g, dark, 2, 6.17, -0.49 + s * 5.13, 13.08, 0.18, 0.2);
  }
  box(g, "#7f3830", 2, 8.035, -0.49, 13.11, 0.21, 0.29, 0.099);
  for (const x of [-3.79, 7.79]) cyl(g, dark, x, 3.14, 4.33, 0.068, 6.2);
  return (t: number, dt: number, open: boolean) => {
    koi.forEach((f, i) => {
      const a = t * (0.53 + i * 0.103) + i * 1.68;
      f.position.set(
        -3.48 + Math.cos(a) * (1 - i * 0.115),
        0.243,
        18.1 + 0.73 * Math.sin(a),
      );
      f.rotation.y = -a + Math.PI + 0.14 * Math.sin(6 * t + i);
    });
    swing = T.MathUtils.clamp(swing + (open ? 1 : -1) * dt * 3.25, 0, 1);
    door.rotation.y = T.MathUtils.smootherstep(swing, 0, 1) * 1.69;
    const rescue = !d.free && d.day === 5;
    bird.visible = !rescue || d.chapter === 4;
    const lift = +(Math.hypot(d.x - 0.68, d.z - 20.61) < 1.77 && d.y > 1.71);
    fly += (lift - fly) * (1 - Math.exp(-dt * 2));
    bird.position.set(
      0.68 + 2.9 * fly,
      4.49 +
        1.28 * Math.sin(fly * Math.PI) -
        0.67 * fly +
        0.012 * Math.sin(4 * t),
      20.6 + 1.24 * fly,
    );
    if (rescue && bird.visible) {
      const home = T.MathUtils.smootherstep(t - d.storyAt, 0, 2.75);
      bird.position.set(
        5.98 - 2.85 * home,
        1.24 + 2.14 * home + 1.28 * Math.sin(home * Math.PI),
        17.24 + 3.47 * home,
      );
      bird.rotation.y = -0.4 + home * 1.83;
      fly = home;
    }
    wings.forEach(
      (wing, i) =>
        (wing.rotation.z =
          (i ? 1 : -1) *
          (-0.66 + Math.sin(t * 36) * Math.min(1, fly * (1 - fly) * 14))),
    );
  };
}

// Keep the entry position as the network anchor so a seeker can inspect the door.
export function roostMotion() {
  let progress = 0;
  return (root: T.Group, inside: boolean, dt: number) => {
    if (root.position.z < 18 || root.position.y < 2.6) progress = 0;
    progress = T.MathUtils.clamp(
      progress + ((inside ? 1 : -1) * Math.min(0.1, dt)) / 1.12,
      0,
      1,
    );
    if (!progress) return 0;
    const travel = T.MathUtils.smoothstep(progress, 0.23, 0.83);
    const align = T.MathUtils.smoothstep(progress, 0, 0.38);
    const turn = Math.atan2(
      Math.sin(Math.PI - root.rotation.y),
      Math.cos(Math.PI - root.rotation.y),
    );
    if (inside)
      root.rotation.y +=
        turn * align - Math.PI * T.MathUtils.smootherstep(progress, 0.72, 1);
    else root.rotation.y *= 1 - align;
    root.position.x = T.MathUtils.lerp(root.position.x, 0.68, align);
    root.position.y += 0.067 * travel + 0.128 * Math.sin(travel * Math.PI);
    root.position.z = T.MathUtils.lerp(root.position.z, 21.1, travel);
    return progress;
  };
}
