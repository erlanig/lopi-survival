import * as T from "three";
import { box, egg, cyl, label, put, kitten } from "./model";
import { d, tone, profile } from "./day";
import type { house } from "./house";

export function district(
  scene: T.Scene,
  walls: ReturnType<typeof house>["walls"],
) {
  const g = put(scene, new T.Group()),
    park = "#88b96a",
    cream = "#fff0cf",
    wood = "#87513a",
    teal = "#246566";
  function solid(
    color: string,
    x: number,
    z: number,
    w: number,
    l: number,
    h: number,
    b = 0,
  ) {
    walls.push({ x, z, w, l, b, h });
    return box(g, color, x, (h + b) / 2, z, w, h - b, l);
  }
  box(g, park, 2, -0.065, 45, 16, 0.12, 22);
  box(g, "#b0a498", 2, 0.002, 42, 4.2, 0.01, 16);
  box(g, "#e8ceaf", 5, 0.003, 35, 2, 0.014, 2);
  for (let i = 0; i < 12; i++)
    box(g, cream, 2, 0.012, 34.55 + i * 1.33, 0.095, 0.01, 0.68);
  for (const x of [-6, 10]) solid(teal, x, 45, 0.14, 22, 2);
  solid(teal, 2, 56, 16, 0.15, 2);
  label(g, "KAMPUNG MELATI", 5, 2.23, 33.96, 2.4, teal, cream).rotation.y =
    Math.PI;
  for (const x of [3.64, 6.36]) solid(wood, x, 34, 0.14, 0.17, 2.45);
  solid(wood, 5, 34, 3, 0.22, 2.57, 2.44);
  const names = [
    "Rumah Bu Sari",
    "Mini Mart",
    "Klinik Hewan",
    "Penitipan Kucing",
  ];
  const colors = ["#cf7047", "#18866d", "#418bad", "#ac5778"];
  const staff: T.Group[] = [];
  names.forEach((name, i) => {
    const side = i % 2 ? 1 : -1,
      x = 2 + side * 5.43,
      z = i < 2 ? 39 : 46,
      front = x - side * 2.3,
      c = colors[i];
    box(g, "#f3d5ac", x, 0.009, z, 5.08, 0.022, 5.48);
    solid(cream, x + side * 2.31, z, 0.13, 5.13, 2.7);
    for (const sign of [-1, 1]) {
      solid(cream, x, z + sign * 2.54, 4.6, 0.12, 2.7);
      solid(c, front, z + sign * 1.69, 0.15, 1.64, 0.83);
      solid("#b1dbde", front, z + sign * 1.69, 0.09, 1.59, 2.12, 0.83);
      for (const a of [1, 2.4])
        solid(c, front, z + sign * a, 0.15, 0.105, 2.31, 0.83);
    }
    solid(c, x, z, 5.04, 5.66, 2.91, 2.68);
    solid(c, front, z, 0.18, 5.2, 2.69, 2.11);
    label(g, name, front - side * 0.11, 2.4, z, 2.63, c, cream).rotation.y =
      (-side * Math.PI) / 2;
    for (let j = -5; j <= 5; j++)
      box(
        g,
        j % 2 ? cream : c,
        front - side * 0.38,
        2.09,
        z + j * 0.475,
        0.82,
        0.08,
        0.47,
      ).rotation.z = side * 0.18;
    if (i === 0) {
      solid("#de976d", x - 0.98, z, 1, 2.8, 0.49);
      box(g, "#ffdbad", x - 1.29, 0.74, z, 0.34, 0.62, 2.8, 0.1);
      for (const k of [-1, 1])
        box(g, teal, x - 0.77, 0.66, z + k * 0.85, 0.42, 0.37, 0.54, 0.08);
    } else if (i === 3) {
      for (const k of [-1, 1]) {
        cyl(g, wood, x + 1.2, 0.67, z + k * 1.29, 0.11, 1.34);
        solid("#ffc18a", x + 1.2, z + k * 1.29, 1, 1, 1.35, 1.26);
        egg(g, c, x, 0.15, z + k * 1.69, 0.62, 0.16, 0.54);
      }
    } else {
      solid(c, x + side * 0.94, z, 0.76, 3.37, 0.9);
      box(g, cream, x + side * 0.94, 0.914, z, 0.85, 0.05, 3.47, 0.022);
      if (i === 1) {
        for (let k = 0; k < 9; k++)
          cyl(
            g,
            ["#ec7856", "#ffc450", teal][k % 3],
            x + 0.9,
            1.09,
            z - 1.33 + k * 0.33,
            0.11,
            0.31,
          );
      } else {
        for (const a of [0, 1])
          box(
            g,
            "#da5255",
            x + side * 2.22,
            1.84,
            z,
            0.06,
            a ? 0.26 : 0.97,
            a ? 0.97 : 0.26,
          );
      }
    }
    // Neighbours turn to greet a passing cat.
    if (i === 0 || i === 1) {
      const person = put(g, new T.Group(), x + side * 0.32, 0, z - 1.88);
      staff.push(person);
      for (const s of [-1, 1]) {
        cyl(person, "#343654", s * 0.12, 0.39, 0, 0.092, 0.78);
        egg(person, "#493e40", s * 0.12, 0.07, -0.04, 0.107, 0.08, 0.156);
      }
      box(person, c, 0, 0.99, 0, 0.46, 0.69, 0.3, 0.12);
      egg(person, "#e4a375", 0, 1.5, 0, 0.17, 0.216, 0.17);
      egg(person, "#493329", 0, 1.61, 0.05, 0.187, 0.153, 0.184);
      for (const s of [-1, 1]) {
        egg(person, "#392928", s * 0.065, 1.52, -0.155, 0.017);
        const arm = put(person, new T.Group(), s * 0.252, 1.243, 0);
        cyl(arm, c, 0, -0.15, 0, 0.075, 0.31);
        cyl(arm, "#e4a375", 0, -0.419, 0, 0.055, 0.263);
      }
    }
  });
  for (const x of [-4.5, 8.5]) {
    for (const z of [35.4, 42.5, 51.3, 54.8]) {
      solid(wood, x, z, 0.31, 0.31, 2.45);
      egg(g, "#408456", x, 2.46, z, 1.19, 1.4, 1.23);
      egg(g, "#7bad4b", x + 0.42, 3.22, z, 0.95, 1, 0.95);
    }
  }
  label(g, "KOTA  ↑", 2, 2.06, 49.6, 2.03, teal, cream).rotation.y = Math.PI;
  for (const x of [0.73, 3.27]) cyl(g, teal, x, 1, 49.6, 0.052, 2.13);
  for (let k = -3; k <= 3; k++) {
    const x = 2 + k * 0.44;
    box(g, cream, x, 0.016, 49.6, 0.24, 0.018, 1.17);
  }
  for (const x of [-1.9, 5.9]) {
    solid(wood, x, 53, 2.32, 0.55, 0.48);
    solid(wood, x, 53.28, 2.32, 0.09, 0.94, 0.48);
  }
  cyl(g, cream, 2, 0.16, 53, 1.25, 0.32);
  cyl(g, "#5bc4cd", 2, 0.328, 53, 1.14, 0.02);
  cyl(g, cream, 2, 0.75, 53, 0.14, 1.14);
  walls.push(
    { x: 2, z: 53, w: 2.34, l: 2.34, b: 0, h: 0.34 },
    { x: 2, z: 53, w: 0.3, l: 0.3, b: 0, h: 1.32 },
  );
  // Reuse geometry for the paving, hedges and flowering borders.
  const tile = new T.BoxGeometry(),
    ball = new T.SphereGeometry(1, 10, 7);
  const batch = (
    geo: T.BufferGeometry,
    count: number,
    layout: (
      i: number,
    ) => [number, number, number, number, number, number, string],
  ) => {
    const inst = new T.InstancedMesh(geo, new T.MeshStandardMaterial(), count);
    const dummy = new T.Object3D();
    for (let i = 0; i < count; i++) {
      const [x, y, z, w, h, l, c] = layout(i);
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, l);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      inst.setColorAt(i, new T.Color(c));
    }
    inst.userData.dynamic = true;
    inst.receiveShadow = true;
    inst.castShadow = true;
    g.add(inst);
  };
  batch(tile, 64, (i) => [
    2 + (i % 2 ? 1 : -1) * 2.56,
    0.008,
    34.25 + Math.floor(i / 2) * 0.5,
    0.92,
    0.041,
    0.489,
    i % 3 ? "#e4c6a6" : "#f7d9af",
  ]);
  batch(ball, 39, (i) => [
    -5.65 + i * 0.407,
    0.27,
    55.36,
    0.49,
    0.63 + 0.19 * Math.sin(i * 2.6),
    0.47,
    ["#639348", "#7fac51", "#537b4d"][i % 3],
  ]);
  batch(ball, 120, (i) => [
    -5.74 + (i % 60) * 0.26,
    0.5 + 0.27 * Math.sin(3.52 * i),
    54.94 + 0.16 * Math.cos(i),
    0.084,
    0.069,
    0.072,
    ["#f399a1", "#ffc469", "#fff4d5"][i % 3],
  ]);
  walls.push({ x: 2, z: 55.4, w: 16, l: 0.84, h: 0.76, b: 0 });
  for (const side of [-1, 1]) {
    for (const z of [37, 41.8, 48.4, 53.8]) {
      const x = 2 + side * 2.35;
      cyl(g, teal, x, 1.18, z, 0.049, 2.36);
      cyl(g, teal, x, 0.21, z, 0.105, 0.42);
      cyl(g, wood, x, 2.22, z, 0.185, 0.064);
      const bulb = egg(g, "#fff8cf", x, 2.45, z, 0.203, 0.25, 0.203);
      bulb.material.emissive.set("#ffac45");
      cyl(g, teal, x, 2.7, z, 0.235, 0.064);
      walls.push({ x, z, w: 0.13, l: 0.13, b: 0, h: 2.7 });
    }
    for (const z of [37.7, 40.3, 44.7, 47.3]) {
      const x = 2 + side * 2.85;
      solid("#bb6348", x, z, 0.34, 0.84, 0.26);
      for (let j = -1; j <= 1; j++) {
        egg(g, "#5b934d", x, 0.35, z + j * 0.26, 0.21, 0.19, 0.18);
        egg(
          g,
          j ? "#ffbd88" : "#f57e92",
          x - 0.06 * side,
          0.5,
          z + j * 0.26,
          0.11,
          0.122,
          0.115,
        );
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const path = new T.QuadraticBezierCurve3(
      new T.Vector3(2, 1.31, 53),
      new T.Vector3(2 + 0.52 * Math.cos(a), 2.02, 53 + 0.52 * Math.sin(a)),
      new T.Vector3(2 + Math.cos(a), 0.34, 53 + Math.sin(a)),
    );
    const stream = new T.Mesh(
      new T.TubeGeometry(path, 18, 0.024, 6, false),
      new T.MeshStandardMaterial({
        color: "#7edcef",
        roughness: 0.15,
        transparent: true,
        opacity: 0.77,
      }),
    );
    g.add(stream);
  }
  const jets = Array.from({ length: 12 }, () =>
    egg(g, "#bfefff", 2, 1.4, 53, 0.039, 0.074, 0.039),
  );
  const stray = kitten(g, true, true);
  stray.root.scale.setScalar(0.68);
  stray.root.position.set(2, 0, 51);
  stray.root.traverse((o) => (o.userData.dynamic = true));
  if (d.saga === 15) scene.add(stray.root);
  const critters = Array.from({ length: 7 }, (_, i) => {
    const o = put(g, new T.Group());
    o.userData.dynamic = true;
    if (i === 6) {
      egg(o, "#87ad68", 0, 0.018, 0, 0.034, 0.028, 0.134);
      egg(o, "#6a9443", 0, 0.035, -0.117, 0.045, 0.032, 0.051);
      for (const k of [-1, 1])
        for (const a of [-1, 1])
          egg(o, "#729148", k * 0.04, 0.012, a * 0.065, 0.047, 0.011, 0.02);
      egg(o, "#87ad68", 0, 0.016, 0.16, 0.015, 0.012, 0.087);
    } else {
      egg(o, i < 3 ? "#513553" : "#745c51", 0, 0, 0, 0.028, 0.04, 0.083);
      if (i >= 3) {
        egg(o, "#f2b760", 0, 0.025, -0.09, 0.024, 0.021, 0.052);
        egg(o, "#85553f", 0, 0.035, -0.06, 0.048);
      }
      for (const s of [-1, 1])
        egg(
          o,
          i < 3 ? "#ff9d33" : "#ad8060",
          s * 0.07,
          0,
          0,
          0.081,
          0.012,
          0.056,
        );
    }
    return o;
  });
  const water = put(g, new T.Group());
  for (const z of [36, 41, 44, 48, 51])
    egg(water, "#87afb4", 2 + 1.24 * Math.sin(z), 0.017, z, 0.63, 0.007, 0.39);
  let last = -10;
  return (t: number, dt: number, wet: boolean) => {
    g.visible = d.z > 15;
    if (d.saga === 15 && !g.visible) {
      stray.root.position.set(-1.23, 0, 0.78);
      stray.root.rotation.y = Math.atan2(-1.23 - d.x, 0.78 - d.z);
      stray.animate(t, 0, dt, false, "", false);
      return;
    }
    if (!g.visible) return;
    water.visible = wet;
    jets.forEach((o, i) => {
      const u = (t * 0.95 + i / 12) % 1;
      const a = (i * Math.PI) / 3;
      o.position.set(
        2 + Math.cos(a) * u,
        1.31 + u * 1.42 - 2.39 * u * u,
        53 + Math.sin(a) * u,
      );
    });
    for (const p of staff) {
      const x = p.position.x - d.x,
        z = p.position.z - d.z;
      const near = Math.hypot(x, z) < 3.6;
      p.rotation.y = near ? Math.atan2(x, z) : (Math.sign(x) * Math.PI) / 2;
      p.children.at(-1)!.rotation.z = near
        ? 2.2 + 0.28 * Math.sin(t * 7)
        : 0.13;
    }
    const rescue = d.saga === 12 && d.chapter >= 2;
    const x =
      rescue && d.chapter === 2
        ? d.choice === 1
          ? 2.36
          : 5.7
        : rescue
          ? d.x + 0.36
          : 2 + 2.62 * Math.sin(t * 0.45);
    const z =
      rescue && d.chapter === 2
        ? d.choice === 1
          ? 51.2
          : 52.3
        : rescue
          ? d.z + 0.27
          : 51.02 + 0.41 * Math.cos(t * 0.9);
    const alert = Math.hypot(d.x - x, d.z - z) < 1.6;
    stray.root.position.set(x, rescue && d.chapter > 2 ? d.y : 0, z);
    stray.root.rotation.y = alert
      ? Math.atan2(x - d.x, z - d.z)
      : Math.cos(t * 0.45) > 0
        ? -1.57
        : 1.57;
    stray.animate(
      t,
      rescue ? 0 : Math.abs(Math.cos(t * 0.45)),
      dt,
      false,
      alert ? "Meong" : "",
      false,
    );
    if (alert && t - last > 6) {
      last = t;
      tone(660, 0.35, 370);
    }
    critters.forEach((o, i) => {
      const a = t * (i < 3 ? 0.94 : 0.59) + i * 2;
      o.visible = i === 6 || (!wet && profile.quality);
      if (i === 6) {
        o.position.set(4.68, 0.035, 42.5 + 0.62 * Math.sin(t * 2));
        o.rotation.y = Math.cos(t * 2) > 0 ? Math.PI : 0;
      } else {
        o.position.set(
          2 + Math.cos(a) * (i < 3 ? 2.46 : 4.6),
          i < 3 ? 0.78 + 0.21 * Math.sin(3 * a) : 3.7 + 0.44 * Math.sin(a),
          i < 3 ? 51.5 + Math.sin(a) : 43 + 4.6 * Math.sin(a),
        );
        o.rotation.y = Math.PI - a;
        for (const s of [-1, 1]) {
          const wing = o.children.at(s < 0 ? -2 : -1)!;
          wing.rotation.z = s * Math.sin(t * (i < 3 ? 24 : 13));
          wing.position.y = 0.064 * Math.sin(t * (i < 3 ? 24 : 13));
        }
      }
    });
  };
}
