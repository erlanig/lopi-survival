import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { box, cyl, put, mesh } from "./model";
import type { house } from "./house";

export const vases = Array.from({ length: 6 }, (_, i) => ({
  x: 0.31,
  y: 3.46 + Math.floor(i / 2) * 0.51,
  z: -1.98 - Math.floor(i / 2) * 1.04 - (i % 2) * 0.46,
  color: ["#f3ebde", "#68a397", "#e9a4a1", "#8fa6cc", "#e5bf88", "#fbede3"][i],
}));
export const nudge = "Senggol vas";
export const vaseKey = (i: number) => nudge + " " + (i + 1);

// Each bouquet moves as one mesh, including its stems and petals.
function combine(root: T.Group) {
  root.updateMatrixWorld(true);
  const parts: T.BufferGeometry[] = [];
  root.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const colors = new Float32Array(3 * geo.attributes.position.count);
    for (let i = 0; i < colors.length; i += 3)
      o.material.color.toArray(colors, i);
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    parts.push(geo);
  });
  root.clear();
  const shape = mergeGeometries(parts)!;
  const m = put(
    root,
    new T.Mesh(
      shape,
      new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.53 }),
    ),
  );
  m.castShadow = m.receiveShadow = true;
  parts.forEach((g) => g.dispose());
}
export function flowerRack(room: ReturnType<typeof house>) {
  const parent = room.ball.parent!;
  for (let i = 0; i < 3; i++) {
    const { y, z } = vases[i * 2],
      x = 0.52;
    room.walls.push({ x, z: z - 0.23, w: 0.77, l: 1.04, b: 3, h: y });
    box(parent, "#c48a61", x, y - 0.036, z - 0.23, 0.77, 0.072, 1.04, 0.015);
    box(
      parent,
      "#855638",
      x,
      (y + 3) / 2 - 0.036,
      z - 0.23,
      0.715,
      y - 3.072,
      1,
    );
    box(
      parent,
      "#d39c6d",
      0.155,
      (y + 3) / 2 - 0.034,
      z - 0.23,
      0.028,
      y - 3.13,
      0.9,
      0.013,
    );
    box(
      parent,
      "#efce89",
      0.115,
      y - 0.174,
      z - 0.23,
      0.065,
      0.026,
      0.19,
      0.01,
    );
  }
  const bud = new T.SphereGeometry(1, 8, 6);
  return vases.map(({ x, y, z, color }, i) => {
    const root = new T.Group(),
      pieces = new T.Group();
    const petal = [
      "#f96a85",
      "#ffc854",
      "#fff7e4",
      "#ee889f",
      "#c091ee",
      "#ee455b",
    ][i];
    const profile = [
      [0, -0.13],
      [0.074, -0.13],
      [0.091, -0.1],
      [0.105, -0.018],
      [0.098, 0.032],
      [0.059, 0.089],
      [0.061, 0.12],
      [0.066, 0.132],
      [0.05, 0.132],
      [0.049, 0.09],
    ];
    mesh(
      root,
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        24,
      ),
      color,
      0,
      0,
      0,
    );
    cyl(root, "#c9954b", 0, 0.112, 0, 0.064, 0.014);
    const bouquet = new T.Group();
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        r = 0.047 * Math.sqrt(j),
        h = 0.34 - r * 0.63 + 0.023 * Math.sin(j + i);
      const stem = put(bouquet, new T.Group());
      stem.rotation.y = a;
      stem.rotation.z = -Math.atan2(r, h);
      cyl(stem, "#518054", 0, h / 2 + 0.033, 0, 0.004, h - 0.066);
      mesh(
        stem,
        bud,
        "#648e56",
        0.031,
        0.2,
        0,
        0.022,
        0.063,
        0.014,
      ).rotation.z = -0.73;
      const bloom = put(stem, new T.Group(), 0, h, 0);
      bloom.rotation.z = -0.51;
      for (let k = 0; k < 6; k++) {
        const b = (k * Math.PI) / 3;
        mesh(
          bloom,
          bud,
          j % 4 ? petal : "#fff4df",
          0.027 * Math.cos(b),
          0,
          0.027 * Math.sin(b),
          0.032,
          0.025,
          0.022,
        ).rotation.y = -b;
      }
      mesh(bloom, bud, "#ecac3b", 0, 0.02, 0, 0.022, 0.019, 0.022);
      const radius = 0.14 + j * 0.034;
      mesh(
        pieces,
        bud,
        petal,
        radius * Math.sin(a),
        0.022,
        radius * Math.cos(a),
        0.051,
        0.026,
        0.044,
      );
      cyl(
        pieces,
        "#66945c",
        radius * Math.sin(a) * 0.65,
        0.01,
        radius * Math.cos(a) * 0.65,
        0.004,
        radius * 0.72,
      ).rotation.set(Math.PI / 2, a, 0, "YXZ");
      mesh(
        pieces,
        new T.CylinderGeometry(0.04, 0.055, 0.024, 4),
        color,
        0.16 * Math.cos(a),
        0.018,
        0.16 * Math.sin(a),
      ).rotation.y = a;
    }
    combine(root);
    combine(bouquet);
    root.add(bouquet);
    combine(pieces);
    parent.add(root, pieces);
    root.userData.dynamic = pieces.userData.dynamic = true;
    root.position.set(x, y + 0.13, z);
    pieces.visible = false;
    return { root, pieces, bouquet };
  });
}
