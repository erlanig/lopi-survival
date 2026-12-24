import * as T from "three";
import { put, box, egg } from "./model";
import type { house } from "./house";

export const shelters: [number, number, number, string][] = [
  [2.7, 3, -4.27, "lemari pakaian"],
  [4.8, 3, 1.48, "koper Lan"],
  [5.55, 0, 0, "keranjang cucian"],
];

export function furniture(
  scene: T.Scene,
  walls: ReturnType<typeof house>["walls"],
  first: number,
) {
  const updates = shelters.map(([x, y, z], i) => {
    const g = put(scene, new T.Group(), x, y, z);
    const w = [1.38, 1.06, 0.86][i],
      h = [1.89, 0.51, 0.74][i],
      l = 0.69;
    const c = ["#b77550", "#508e91", "#c89156"][i],
      trim = ["#f0c08a", "#22494f", "#ffdda0"][i];
    walls.push({ x, z, b: y, h: y + h, w, l });
    box(g, c, 0, h / 2, -0.32, w, h, 0.05);
    box(g, trim, 0, 0.045, 0, w, 0.09, l);
    const doors: T.Group[] = [];
    for (const sign of [-1, 1]) {
      box(g, c, sign * (w / 2 - 0.03), h / 2, 0, 0.06, h, l);
      if (!i) {
        const pivot = put(g, new T.Group(), (sign * w) / 2, 0.07, 0.35);
        doors.push(pivot);
        box(pivot, c, -sign * 0.341, 0.87, 0, 0.677, 1.74, 0.055, 0.02);
        box(pivot, trim, -sign * 0.34, 0.87, 0.027, 0.55, 1.59, 0.018, 0.008);
        egg(pivot, "#714328", -sign * 0.59, 0.8, 0.075, 0.037);
      } else {
        box(g, trim, sign * w * 0.33, h * 0.48, 0.336, 0.056, h * 0.92, 0.03);
      }
    }
    const lid = put(g, new T.Group(), 0, h - 0.04, -0.345);
    box(lid, trim, 0, 0, 0.345, w + 0.03, 0.082, 0.71, 0.03);
    if (i) {
      box(g, c, 0, h / 2, 0.3, w, h - 0.09, 0.06, 0.026);
      if (i === 2) {
        for (let j = 0; j < 6; j++)
          box(g, trim, 0, 0.12 + j * 0.092, 0.333, w, 0.018, 0.014);
      } else {
        box(g, trim, 0, 0.25, 0.36, 0.26, 0.047, 0.06, 0.02);
        for (const s of [-1, 1])
          box(g, "#f3bb67", s * 0.35, 0.41, 0.357, 0.075, 0.101, 0.027, 0.01);
      }
    } else {
      box(g, trim, 0, 0.58, 0, w, 0.04, l);
      for (let j = 0; j < 3; j++)
        box(
          g,
          ["#ffe7ca", "#f5988d", "#8ab3af"][j],
          0,
          0.66 + j * 0.115,
          0,
          0.91,
          0.115,
          0.48,
          0.05,
        );
    }
    let inside = false,
      elapsed = 1;
    return (dt: number, spot: number, root: T.Group) => {
      const active = spot === first + i;
      if (active !== inside) {
        inside = active;
        elapsed = 0;
      }
      elapsed = Math.min(1, elapsed + dt * 1.42);
      const open = Math.sin(elapsed * Math.PI);
      if (i) lid.rotation.x = -1.29 * open;
      else
        doors.forEach(
          (door, k) => (door.rotation.y = (k ? 1 : -1) * open * 1.15),
        );
      const u = T.MathUtils.smootherstep(elapsed, 0.1, 0.9);
      const amount = active ? u : 1 - u;
      if (amount > 0) {
        root.position.x += (x - root.position.x) * amount;
        root.position.y +=
          (y + 0.1 - root.position.y) * amount + (i ? h + 0.12 : 0.05) * open;
        root.position.z += (z - root.position.z) * amount;
      }
    };
  });
  return (dt: number, spot: number, root: T.Group) =>
    updates.forEach((fn) => fn(dt, spot, root));
}
