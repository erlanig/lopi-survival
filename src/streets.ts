import * as T from "three";
import { box, cyl, egg, label, put } from "./model";
import { districtName } from "./city";
export const fork = 488;
export const districtAt = (s: number, old: boolean) =>
  !old || s < fork
    ? districtName(s)
    : s < 545
      ? "Braga"
      : s < 606
        ? "Asia Afrika"
        : "Alun-Alun Bandung";
export const signals = [112, 276, fork, 574];
export const red = (s: number, t: number) =>
  (t + signals.indexOf(s) * 3) % 12 < 4;
export const vehicles = Array.from({ length: 16 }, (_, i) => ({
  lane: i % 2 ? 2 : -2,
  kind: i % 3,
  phase: i * 39,
}));
export function trafficAt(i: number, t: number) {
  const { lane, phase } = vehicles[i];
  // Project the scheduled crossing time onto each light's green interval.
  const speed = 624 / 84,
    travel = (phase + speed * t) % 624,
    dir = lane > 0 ? -1 : 1;
  const raw = lane > 0 ? 628 - travel : travel + 4;
  for (const light of signals) {
    const stop = light - dir * 3,
      delta = (raw - stop) * dir;
    if (delta < 0 || delta > 54) continue;
    const arrival = t - delta / speed,
      cycle = (((arrival + signals.indexOf(light) * 3) % 12) + 12) % 12;
    if (cycle >= 4) continue;
    const wait = (4 - cycle) * speed;
    return stop + dir * Math.max(0, ((delta - wait) * 54) / (54 - wait));
  }
  return raw;
}
type Point = (
  s: number,
  x?: number,
  old?: boolean,
) => { pos: T.Vector3; yaw: number };
export function streetLife(
  scene: T.Scene,
  point: Point,
  end: number,
  scenery: T.Group,
) {
  const place = (s: number, x: number, old: boolean) => {
    const { pos, yaw } = point(s, x, old);
    const g = put(scene, new T.Group(), pos.x, pos.y, pos.z);
    g.rotation.y = yaw;
    return g;
  };
  const shade = "#283542",
    cream = "#fff3d5",
    green = "#277464";
  const lamps = signals.flatMap((s) =>
    (s > fork ? [false, true] : [false]).map((old) => {
      const g = place(s, -3.62, old);
      cyl(g, shade, 0, 2.15, 0, 0.076, 4.3);
      box(g, shade, 1.2, 4.27, 0, 2.56, 0.108, 0.1);
      box(g, shade, 2.25, 3.69, 0, 0.58, 1.42, 0.33, 0.08);
      const lights = ["#ff3334", "#56fd91"].map((c, i) => {
        const m = egg(g, c, 2.25, 4 - i * 0.63, 0.18, 0.22, 0.22, 0.085);
        m.material = m.material.clone();
        m.material.emissive.set(c);
        return m;
      });
      for (let j = 0; j < 10; j++)
        box(g, cream, 0.38 + 0.72 * j, 0.027, 0.6, 0.39, 0.018, 1);
      return { s, lights };
    }),
  );
  const sign = place(fork - 14, -3.72, false);
  cyl(sign, shade, 0, 2.6, 0, 0.09, 5.2);
  label(sign, "↑ Gedung Sate", 1.5, 5, 0, 3.34, green, cream);
  label(sign, "Braga →", 4.92, 5, 0, 3.34, "#905438", cream);
  const branch = place(fork, 0, false);
  box(branch, "#505463", 6, 0.006, 0, 13, 0.022, 8);
  const mall = place(end, 0, true);
  box(mall, "#81b851", 0, 0.02, -12, 45, 0.08, 24);
  box(mall, cream, 0, 5, -28, 35, 10, 12);
  egg(mall, "#407778", 0, 10, -28, 8, 6, 5.85);
  for (const k of [-1, 1]) {
    box(mall, cream, k * 16, 12, -24, 3, 24, 3);
    for (const y of [8, 16, 23])
      box(mall, "#b09970", k * 16, y, -24, 3.6, 0.88, 3.6);
    egg(mall, "#407778", 16 * k, 24.6, -24, 1.7, 2, 1.7);
  }
  for (let i = -6; i <= 6; i++)
    box(mall, green, i * 2.34, 3.8, -21.93, 1.54, 6.6, 0.16);
  label(mall, "ALUN-ALUN BANDUNG", 0, 2, -7, 8.5, green, cream);
  for (let j = 0; j < 13; j++)
    for (const k of [-1, 1]) {
      const s = fork + 20 + j * 10,
        g = place(s, k * 9.8, true);
      g.rotation.y -= (k * Math.PI) / 2;
      const h = j % 3 === 1 ? 9 : 6.5;
      box(g, j % 2 ? cream : "#f0dcc1", 0, h / 2, 0, 9.87, h, 7);
      scenery.attach(g);
      box(g, shade, 0, 1.65, 3.53, 8.8, 2.82, 0.14);
      // Recessed display bays with brass door pulls and striped awnings.
      for (const side of [-1, 1]) {
        box(g, "#395669", side * 2.63, 1.7, 3.61, 3.26, 2.36, 0.05);
        box(g, "#497084", side * 0.45, 1.56, 3.61, 0.76, 2.58, 0.05);
        box(g, "#e1ab64", side * 0.16, 1.34, 3.7, 0.05, 0.5, 0.09);
        box(g, cream, side * 2.63, 0.5, 3.74, 3.47, 0.14, 0.38);
        box(g, shade, side * 2.63, 2.39, 3.67, 3.38, 0.07, 0.09);
        box(g, shade, side * 2.63, 1.67, 3.67, 0.08, 2.35, 0.09);
        for (let b = 0; b < 6; b++) {
          const x = side * (1.32 + b * 0.52);
          const height = 0.26 + ((j + b * 3) % 5) * 0.085;
          box(
            g,
            ["#c36b47", "#edc47b", green][(j + b) % 3],
            x,
            0.57 + height / 2,
            3.73,
            0.38,
            height,
            0.15,
          );
        }
      }
      for (let stripe = -4; stripe <= 4; stripe++)
        box(g, cream, stripe * 1.07, 3.04, 4.59, 0.53, 0.23, 0.08);
      box(
        g,
        j % 2 ? "#a64e41" : green,
        0,
        3.2,
        3.88,
        9.8,
        0.21,
        1.45,
      ).rotation.x = 0.22;
      box(g, cream, 0, h, 3.6, 10, 0.48, 0.76);
      for (const x of [-3, 0, 3])
        box(g, "#4d686e", x, 4.88, 3.54, 2, 1.93, 0.16);
      if (j === 6 && k === 1) {
        label(g, "GEDUNG MERDEKA", 0, 6.5, 4.1, 9, cream, shade);
        for (const x of [-4, -2, 2, 4]) cyl(g, cream, x, 2.6, 4, 0.33, 5.2);
      } else
        label(
          g,
          ["KOPI BRAGA", "GALERI SENI", "ROTI", "TOKO BUKU"][(j + k + 1) % 4],
          0,
          3.85,
          3.69,
          5.6,
          shade,
          cream,
        );
      const lamp = place(s, k * 5.29, true);
      scenery.attach(lamp);
      cyl(lamp, shade, 0, 1.48, 0, 0.071, 3);
      egg(lamp, cream, 0, 3, 0, 0.24, 0.33, 0.24);
    }
  const cars = vehicles.map(({ kind, lane }) => {
    const g = put(scene, new T.Group()),
      paint = ["#238767", "#efe6d6", "#cc3446"][kind];
    if (kind === 2) {
      box(g, paint, 0, 0.57, 0, 0.46, 0.46, 1.33, 0.13);
      egg(g, shade, 0, 1.11, 0, 0.24, 0.47, 0.29);
      egg(g, "#eb984d", 0, 1.68, 0, 0.24, 0.26, 0.24);
      for (const z of [-0.61, 0.61])
        cyl(g, shade, 0, 0.27, z, 0.27, 0.15).rotation.z = 1.57;
    } else {
      box(g, paint, 0, 0.63, 0, 1.58, 0.74, 3.57, 0.11);
      box(
        g,
        "#385269",
        0,
        1.24,
        0.1,
        1.5,
        kind ? 0.61 : 0.88,
        kind ? 2.36 : 3.28,
        0.17,
      );
      box(
        g,
        paint,
        0,
        kind ? 1.52 : 1.69,
        0.1,
        1.49,
        0.13,
        kind ? 2.03 : 3.07,
        0.053,
      );
      for (const side of [-1, 1]) {
        for (const z of [-1.12, 1.12])
          cyl(g, shade, side * 0.74, 0.31, z, 0.31, 0.19).rotation.z = 1.57;
        box(g, cream, side * 0.52, 0.71, -1.79, 0.34, 0.18, 0.045);
        box(g, "#f23330", side * 0.52, 0.71, 1.79, 0.34, 0.18, 0.045);
      }
    }
    return { g, lane };
  });
  return (t: number, at: number, old: boolean) => {
    for (const { s, lights } of lamps)
      lights.forEach((o, i) => {
        o.material.emissiveIntensity = Number(red(s, t) === (i === 0));
        o.material.color.setScalar(0.025);
      });
    cars.forEach(({ g, lane }, i) => {
      const s = trafficAt(i, t);
      g.visible = Math.abs(s - at) < 68;
      if (!g.visible) return;
      const { pos, yaw } = point(s, lane, old);
      g.position.copy(pos);
      g.rotation.y = yaw + (lane > 0 ? Math.PI : 0);
    });
  };
}
