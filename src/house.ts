import * as T from "three";
import { box, cyl, egg, label, put } from "./model";
import { d, tone, notify } from "./day";
export function house(s: T.Scene, interactive = d.free) {
  const walls: {
    x: number;
    z: number;
    w: number;
    l: number;
    b: number;
    h: number;
  }[] = [];
  const wood = "#bd7853",
    cream = "#fff1d7",
    sage = "#87b2a0",
    rose = "#ef89a0",
    dark = "#6b4340";
  function solid(
    c: string,
    x: number,
    z: number,
    w: number,
    l: number,
    h: number,
    b = 0,
    r = 0,
  ) {
    walls.push({ x, z, w, l, b, h });
    return box(s, c, x, (h + b) / 2, z, w, h - b, l, r);
  }
  solid("#f5dcc3", -4.05, -0.5, 0.12, 9, 3);
  solid("#f5dcc3", 4.05, -1.565, 0.12, 6.87, 3);
  solid("#f5dcc3", 4.05, 3.715, 0.12, 0.57, 3);
  solid("#f5dcc3", 4.05, 2.65, 0.12, 1.56, 3, 2.22);
  solid("#ffdfba", 0, -5, 8, 0.12, 3);
  solid("#ffdfba", -1.41, 4, 5.18, 0.12, 3);
  solid("#ffdfba", 3.38, 4, 1.24, 0.12, 3);
  solid("#ffdfba", 1.97, 4, 1.58, 0.12, 3, 2.22);
  solid("#e9c7aa", 0, -2.8, 0.13, 4.4, 3);
  for (const x of [-3.58, 0, 3.58])
    solid("#ebc5a7", x, -0.65, x ? 0.85 : 2.36, 0.14, 3);
  for (const i of [-1, 1]) {
    solid("#ebc5a7", i * 2.17, -0.65, 2, 0.15, 3, 2.1);
    for (const x of [1.18, 3.14])
      box(s, wood, i * x, 1.05, -0.65, 0.09, 2.1, 0.22);
    box(s, wood, i * 2.16, 2.08, -0.65, 2.05, 0.1, 0.22);
    box(s, dark, i * 2.16, 2.26, -0.544, 0.72, 0.255, 0.064, 0.03);
    label(
      s,
      i < 0 ? "DAPUR" : "RUANG KERJA",
      i * 2.16,
      2.26,
      -0.509,
      0.67,
      "#754633",
      "#fff4db",
    );
  }
  // A recessed continuous base closes the reveals between floorboards.
  const base = box(s, "#865435", 2, -0.05, -0.5, 12, 0.088, 9);
  base.castShadow = false;
  base.userData.dynamic = true;
  for (let i = 0; i < 40; i++) {
    const plank = box(
      s,
      ["#dc9e70", "#dfa675", "#e3aa7c", "#d99c6a"][i % 4],
      0,
      -0.04,
      -4.8875 + i * 0.225,
      8,
      0.08,
      0.222,
    );
    plank.castShadow = false;
  }
  box(s, "#efdcc4", -2, 0.003, -2.84, 3.91, 0.006, 4.26);
  for (let j = 1; j < 8; j++) {
    box(s, "#cfb7a7", -4 + j * 0.5, 0.007, -2.84, 0.009, 0.002, 4.22);
    box(s, "#cfb7a7", -2, 0.007, -4.92 + j * 0.53, 3.9, 0.002, 0.009);
  }
  // Framed botanical prints and timber trim
  for (const i of [-1, 1]) {
    if (i === -1) box(s, wood, -3.91, 0.06, -0.5, 0.06, 0.12, 9);
    box(s, wood, i * 2, 0.06, -4.895, 4, 0.12, 0.065);
    if (i === -1) box(s, wood, -2, 0.06, 3.89, 4, 0.12, 0.065);
  }
  function print(x: number, y: number, z: number, ry: number) {
    const frame = put(s, new T.Group(), x, y, z);
    frame.rotation.y = ry;
    box(frame, wood, 0, 0, 0, 0.61, 0.8, 0.05, 0.02);
    box(frame, cream, 0, 0, 0.03, 0.55, 0.74, 0.01);
    box(frame, "#f9d4af", 0, 0, 0.04, 0.47, 0.66, 0.006);
    egg(frame, "#ef785a", 0.074, 0.15, 0.05, 0.116, 0.116, 0.01);
    for (let k = 0; k < 5; k++)
      egg(
        frame,
        k % 2 ? "#598669" : sage,
        (k % 2 ? 1 : -1) * 0.07,
        -0.21 + 0.069 * k,
        0.06,
        0.052,
        0.114,
        0.01,
      ).rotation.z = k % 2 ? -0.88 : 0.88;
  }
  print(-0.49, 1.31, -0.55, 0);
  print(0.36, 1.56, -0.55, 0);
  print(-1.58, 1.72, 3.88, Math.PI);
  print(-3.9, 1.38, 0.52, Math.PI / 2);
  const drawer = put(s, new T.Group(), -3.64, 0.4, 2);
  drawer.userData.dynamic = true;
  const slider = { x: -3.64, z: 2, w: 0.52, l: 0.91, b: 0.32, h: 0.48 };
  if (interactive) {
    walls.push(slider);
    box(drawer, wood, 0, 0, 0, 0.52, 0.16, 0.91, 0.014);
    box(drawer, "#e6aa70", 0.247, 0, 0, 0.04, 0.16, 0.93, 0.01);
    box(drawer, dark, 0.29, 0, 0, 0.055, 0.032, 0.23, 0.012);
    for (const z of [1.54, 2.46]) solid(wood, -3.64, z, 0.49, 0.04, 0.69, 0.48);
  }
  const shade = cyl(s, "#ffb66f", 3.32, 1.25, -3.65, 0.143, 0.19);
  shade.material = shade.material.clone();
  cyl(s, dark, 3.32, 0.98, -3.65, 0.019, 0.45);
  cyl(s, dark, 3.32, 0.77, -3.65, 0.129, 0.036);
  const lamp = interactive
    ? put(s, new T.PointLight("#ffb565", 0, 3.3), 3.29, 1.13, -3.55)
    : null;
  function household() {
    if (
      !interactive ||
      d.morning ||
      d.carried ||
      d.hidden ||
      d.sleep ||
      d.crate[3] === 1
    )
      return "";
    if (d.y < 0.55 && Math.hypot(d.x + 3.12, d.z - 2) < 0.71)
      return d.drawerOpen ? "Tutup laci" : "Tarik laci";
    if (Math.hypot(d.x - 3.32, d.y - 0.75, d.z + 3.65) < 0.62)
      return d.lampOn ? "Matikan lampu" : "Nyalakan lampu";
    if (d.y < 0.52 && Math.hypot(d.x - 3.62, d.z - 0.36) < 0.94)
      return d.curtainsClosed ? "Buka gorden" : "Tutup gorden";
    return "";
  }
  function useHouse(id: string) {
    if (!id || id !== household()) return false;
    if (id.includes("laci")) {
      if (
        !d.drawerOpen &&
        d.x < -2.81 &&
        Math.abs(d.z - 2) < 0.59 &&
        d.y < 0.475
      ) {
        notify("Mundur sedikit agar laci bisa terbuka.");
        return true;
      }
      d.drawerOpen = !d.drawerOpen;
      tone(145, 0.26, 85);
    } else if (id.includes("lampu")) {
      d.lampOn = !d.lampOn;
      tone(820, 0.045, 375);
    } else {
      d.curtainsClosed = !d.curtainsClosed;
      tone(170, 0.24, 112);
    }
    return true;
  }
  const curtains: T.Object3D[] = [];
  function windowAt(x: number, z: number, rot: number) {
    const g = put(s, new T.Group(), x, 1.52, z);
    g.rotation.y = rot;
    const glass = box(g, "#ffeab3", 0, 0, 0, 1.96, 1.48, 0.04);
    glass.material.emissive.set("#ffe3aa");
    for (let j = -1; j <= 1; j++) {
      box(g, cream, j * 0.97, 0, 0.04, 0.066, 1.52, 0.1);
      box(g, cream, 0, j * 0.73, 0.04, 2, 0.064, 0.1);
    }
    box(g, wood, 0, -0.78, 0.06, 2.16, 0.09, 0.25);
    for (const i of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const hook = put(g, new T.Group(), i * (0.94 + k * 0.073), 0.965, 0.1);
        curtains.push(hook);
        cyl(hook, k % 2 ? "#efa08b" : "#ffc0a4", 0, -0.965, 0, 0.066, 1.93);
      }
  }
  windowAt(-2, -4.9, 0);
  windowAt(2, -4.9, 0);
  windowAt(3.92, 0.36, -Math.PI / 2);
  const plants: T.Group[] = [];
  function plant(x: number, y: number, z: number, r: number) {
    if (!y) walls.push({ x, z, w: r * 1.22, l: r * 1.22, b: 0, h: r });
    const pot = new T.Mesh(
      new T.CylinderGeometry(r * 0.71, r * 0.5, r, 40),
      new T.MeshStandardMaterial({ color: "#d37e59" }),
    );
    pot.castShadow = true;
    put(s, pot, x, y + r * 0.5, z);
    cyl(s, "#583525", x, y + r * 1.09, z, r * 0.63, 0.02);
    cyl(s, cream, x, y + r, z, r * 0.74, 0.16 * r);
    const leaves = put(s, new T.Group(), x, y + r, z);
    plants.push(leaves);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      egg(
        leaves,
        ["#528062", "#78a769", "#8fba76"][i % 3],
        Math.cos(a) * r * 0.44,
        r * (0.57 + (i % 3) * 0.22),
        Math.sin(a) * r * 0.44,
        0.177 * r,
        r,
        0.33 * r,
      ).rotation.set(Math.sin(a) * 0.96, -a, -Math.cos(a) * 0.9);
    }
  }
  plant(-3.49, 0, 3.35, 0.4);
  plant(3.45, 0, 3.37, 0.39);
  plant(0.58, 0, -0.12, 0.27);
  const door = put(s, new T.Group(), 1.18, 0, 4);
  door.userData.dynamic = true;
  let opened = false;
  label(
    door,
    "TAMAN",
    0.79,
    1.66,
    -0.09,
    0.87,
    "#416e5d",
    "#fff6dd",
  ).rotation.y = Math.PI;
  box(door, wood, 0.79, 1.1, 0, 1.58, 2.2, 0.088, 0.035);
  for (const i of [-1, 1]) {
    box(door, dark, 0.79, 1.14, i * 0.048, 1.31, 1.92, 0.023, 0.01);
    egg(door, "#eda946", 1.37, 1, i * 0.101, 0.066);
  }
  for (let j = 0; j < 3; j++)
    box(
      s,
      ["#da607d", "#ffbbbe", "#f98ea4"][j],
      0,
      0.009 + j * 0.006,
      1.35,
      3.95 - j * 0.15,
      0.02,
      2.25 - j * 0.15,
      0.01,
    );
  for (let j = -18; j <= 18; j++)
    for (const i of [-1, 1])
      box(s, "#ffbcbd", j * 0.1, 0.012, 1.35 + i * 1.16, 0.055, 0.012, 0.13);
  solid(sage, -1.6, 2.92, 2.45, 1, 0.45, 0.29, 0.078);
  solid(sage, -1.6, 3.36, 2.47, 0.26, 1, 0.33, 0.11);
  for (const i of [-1, 1]) {
    solid(sage, -1.6 + i * 1.16, 2.92, 0.23, 1, 0.69, 0.23, 0.095);
    for (const z of [2.54, 3.25])
      solid(wood, -1.6 + i * 1.12, z, 0.115, 0.115, 0.33);
    box(
      s,
      i < 0 ? cream : rose,
      -1.6 + i * 0.78,
      0.68,
      3.08,
      0.48,
      0.48,
      0.18,
      0.08,
    ).rotation.z = i * 0.27;
  }
  solid(rose, -1.6, 2.12, 0.7, 0.51, 0.18, 0, 0.08);
  solid(wood, -3.64, 2, 0.6, 1.55, 0.78, 0.69);
  for (const z of [1.32, 2.68]) solid(wood, -3.64, z, 0.55, 0.09, 0.69);
  for (let j = 0; j < 9; j++)
    box(
      s,
      [rose, cream, sage, dark][j % 4],
      -3.66,
      0.95,
      1.43 + j * 0.073,
      0.28,
      0.34,
      0.068,
    );
  plant(-3.6, 0.78, 2.45, 0.175);
  for (const x of [-2.91, -2.02]) {
    cyl(s, x < -2.5 ? rose : sage, x, 0.075, -4.21, 0.226, 0.145);
    cyl(s, x < -2.5 ? "#894330" : "#72d9ff", x, 0.151, -4.21, 0.192, 0.012);
    if (x < -2.5)
      for (let i = 0; i < 27; i++)
        egg(
          s,
          i % 2 ? wood : dark,
          x + Math.cos(i * 2.4) * 0.03 * Math.sqrt(i),
          0.16,
          -4.21 + Math.sin(i * 2.4) * 0.03 * Math.sqrt(i),
          0.026,
        );
    label(s, x < -2.5 ? "Makan" : "Minum", x, 0.38, -4.8, 0.64);
  }
  function desk(x: number, z: number, w: number, l: number, h: number) {
    solid(wood, x, z, w, l, h, h - 0.08, 0.028);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        solid(
          dark,
          x + a * (w / 2 - 0.08),
          z + b * (l / 2 - 0.08),
          0.068,
          0.068,
          h - 0.07,
        );
  }
  desk(-0.86, -3.36, 1.15, 1.37, 0.75);
  desk(2.34, -3.99, 2.45, 1, 0.75);
  for (const [x, z] of [
    [-0.87, -2.25],
    [2.34, -3.04],
  ]) {
    desk(x, z, 0.57, 0.58, 0.43);
    solid(sage, x, z + 0.26, 0.56, 0.07, 0.83, 0.43, 0.03);
  }
  solid("#f3be88", -1.65, -2.32, 0.43, 0.46, 0.24, 0, 0.04);
  for (const [x, z] of [
    [1.54, -2.82],
    [2.94, 1.05],
  ]) {
    solid("#d3995b", x, z, 0.68, 0.64, 0.41, 0, 0.016);
    box(s, "#f6cd90", x, 0.412, z, 0.16, 0.01, 0.64);
    egg(s, "#653e32", x, 0.166, z + 0.32, 0.144, 0.15, 0.006);
    for (const i of [-1, 1])
      box(
        s,
        "#653e32",
        x + i * 0.091,
        0.29,
        z + 0.322,
        0.068,
        0.07,
        0.009,
      ).rotation.z = 0.75;
  }
  solid(sage, 0.67, -4.33, 0.84, 0.98, 0.86);
  plant(0.61, 0.86, -4.27, 0.185);
  box(s, "#463e55", 2.34, 0.767, -3.86, 0.86, 0.035, 0.53, 0.015);
  box(s, "#4c4150", 2.34, 1.04, -4.126, 0.86, 0.55, 0.043, 0.02);
  const screens = ["♡", "m", "mmm", "mmmmiawww"].map((t) =>
    label(s, t, 2.34, 1.044, -4.097, 0.76, "#ffb5ce", "#963462"),
  );
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 11; i++)
      box(
        s,
        "#ded1db",
        2.01 + i * 0.066,
        0.788,
        -4.04 + j * 0.064,
        0.058,
        0.008,
        0.05,
      );
  for (let i = 0; i < 4; i++) {
    const x = 1.27 + i * 0.194;
    box(
      s,
      [rose, sage, cream, wood][i],
      x,
      0.88,
      -4.31,
      0.183,
      0.255,
      0.22,
      0.008,
    );
    box(s, cream, x, 0.904, -4.192, 0.114, 0.039, 0.012);
  }
  plant(3.29, 0.75, -4.21, 0.153);
  cyl(s, cream, -0.75, 0.768, -3.62, 0.24, 0.033);
  for (let j = 0; j < 4; j++)
    egg(
      s,
      j % 2 ? "#df5941" : "#eeb440",
      -0.75 + 0.1 * Math.sin(j * 1.57),
      0.852,
      -3.62 + 0.1 * Math.cos(j * 1.57),
      0.084,
    );
  const ball = egg(s, "#e62b62", 0.93, 0.145, 1.7, 0.135);
  for (let j = 0; j < 6; j++) meshRing(ball, j);
  function meshRing(p: T.Object3D, i: number) {
    put(
      p,
      new T.Mesh(
        new T.TorusGeometry(0.988, 0.035, 6, 28),
        new T.MeshStandardMaterial({ color: "#ff9bbb" }),
      ),
    ).rotation.set(i * 1.6, i * 0.4, 0.36);
  }
  const robot = put(s, new T.Group());
  cyl(robot, dark, 0, 0.064, 0, 0.225, 0.095);
  cyl(robot, cream, 0, 0.121, 0, 0.226, 0.065);
  cyl(robot, "#90d7d3", 0, 0.168, 0, 0.06, 0.033);
  box(robot, "cyan", 0, 0.081, 0.223, 0.126, 0.022, 0.008);
  const mouse = put(s, new T.Group(), 2.24, 0.055, -3.05);
  egg(mouse, "#9c8991", 0, 0, 0, 0.071, 0.049, 0.106);
  for (const i of [-1, 1]) egg(mouse, rose, i * 0.046, 0.046, 0.048, 0.03);
  const items = [
    ["Makan", -2.91, 0, -4.21],
    ["Minum", -2.02, 0, -4.21],
    ["Main", 0.93, 0, 1.7],
    ["Ketik", 2.34, 0.75, -3.86],
    ["Ambil", 2.24, 0, -3.05],
    ["Tidur", -1.6, 0.45, 2.8],
    ["gelas", -1.23, 0.75, -3.04],
    ["pulpen", 3, 0.75, -3.73],
    ["tisu", -3.55, 0.78, 2.15],
  ] as [string, number, number, number][];
  const props = [
    cyl(s, "#ef8983", -1.23, 0.87, -3.04, 0.082, 0.24),
    box(s, "#553872", 3, 0.765, -3.73, 0.026, 0.026, 0.24),
    box(s, cream, -3.55, 0.855, 2.15, 0.234, 0.15, 0.17),
  ];
  const cup = props[0];
  cup.geometry = new T.CylinderGeometry(1, 0.76, 1, 36, 1, true);
  cup.material = cup.material.clone();
  cup.material.side = T.DoubleSide;
  cyl(cup, "#c15c5b", 0, -0.489, 0, 0.77, 0.021);
  const rim = put(
    cup,
    new T.Mesh(
      new T.TorusGeometry(1, 0.043, 8, 36),
      new T.MeshStandardMaterial({ color: "#ffceaa" }),
    ),
    0,
    0.49,
    0,
  );
  rim.rotation.x = Math.PI / 2;
  rim.scale.z = 0.36;
  const drops = new T.Group();
  s.add(drops);
  for (let i = 0; i < 72; i++)
    box(
      drops,
      "#cbdbe7",
      (i % 2 ? 2 : -2) + Math.sin(i * 549) * 0.83,
      0,
      -4.84,
      0.008,
      0.089,
      0.008,
    );
  const paper = box(s, "white", -3.55, 0.951, 2.15, 0.113, 0.087, 0.009);
  paper.rotation.x = 0.25;
  props[2].attach(paper);
  props.forEach((o) => (o.userData.dynamic = true));
  ball.userData.dynamic = true;
  robot.userData.dynamic = true;
  return {
    props,
    slider,
    interactive,
    household,
    useHouse,
    walls,
    items,
    robot,
    ball,
    mouse,
    slide(dt: number) {
      if (!interactive) return;
      const x = T.MathUtils.damp(slider.x, d.drawerOpen ? -3.22 : -3.64, 8, dt);
      if (
        x > slider.x &&
        Math.abs(d.z - 2) < 0.59 &&
        d.y < 0.475 &&
        d.x < x + 0.39 &&
        d.x > slider.x
      ) {
        d.drawerOpen = false;
        return;
      }
      slider.x = drawer.position.x = x;
    },
    update(dt: number, doorDistance: number) {
      for (const o of plants) {
        const dx = d.x - o.position.x,
          dz = d.z - o.position.z;
        const hit =
          1 -
          T.MathUtils.smoothstep(
            Math.hypot(dx, dz, d.y + 0.24 - o.position.y),
            0.2,
            0.63,
          );
        o.rotation.x = T.MathUtils.damp(o.rotation.x, -dz * hit * 1.25, 9, dt);
        o.rotation.z = T.MathUtils.damp(o.rotation.z, dx * hit * 1.25, 9, dt);
      }
      if (lamp) {
        lamp.intensity = T.MathUtils.damp(
          lamp.intensity,
          d.lampOn ? 2.2 : 0,
          16,
          dt,
        );
        shade.material.emissive
          .setRGB(1, 0.44, 0.13)
          .multiplyScalar(lamp.intensity * 0.51);
      }
      curtains.forEach((o, i) => {
        if (i >= 16) {
          const side = i < 20 ? -1 : 1,
            k = i % 4;
          o.position.x = T.MathUtils.damp(
            o.position.x,
            side * (d.curtainsClosed ? 0.135 + k * 0.269 : 0.94 + k * 0.073),
            6,
            dt,
          );
          o.scale.x = T.MathUtils.damp(
            o.scale.x,
            d.curtainsClosed ? 2.14 : 1,
            6,
            dt,
          );
          const offset = d.z - (0.36 + o.position.x);
          const contact = Math.max(0, 1 - Math.hypot(d.x - 3.8, offset) / 0.41);
          o.rotation.z = T.MathUtils.damp(
            o.rotation.z,
            -offset * contact * 1.9,
            10,
            dt,
          );
        }
        o.rotation.x =
          -0.032 -
          0.022 * Math.sin(1.5 * d.t + i * 0.23) -
          0.01 * Math.sin(2.6 * d.t + i * 0.17);
      });
      opened = doorDistance < (opened ? 2.08 : 1.85);
      door.rotation.y = T.MathUtils.damp(
        door.rotation.y,
        opened ? -1.53 : 0,
        12,
        dt,
      );
      drops.visible = d.t >= 360;
      if (drops.visible)
        drops.children.forEach(
          (o, i) => (o.position.y = 2.18 - ((d.t * 1.7 + i * 0.731) % 1.26)),
        );
      paper.visible = !d.fallen.includes("tisu");
      screens.forEach((o, i) => (o.visible = i === d.keys));
      mouse.visible = d.t >= 240 && !d.mouse;
    },
  };
}
