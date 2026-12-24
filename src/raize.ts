import { doors, hidden } from "./online";
import * as T from "three";
import { box, cyl, egg, label, mesh, put } from "./model";
import { contact } from "./surfaces";

// Body stations run from the grille to the rear hatch, in metres.
export function raize(scene: T.Group) {
  const wheels: T.Group[] = [];
  const car = put(scene, new T.Group(), 5.65, 0, 8.6);
  const ivory = "#f8f9fa",
    glass = "#233745",
    black = "#24262b",
    trim = "#bfcbd0";
  contact(car, 0, 0.03, 0, 3.1, 5.9, 0.78);
  function panel(points: number[][], color: string) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points.flat(), 3));
    const indices: number[] = [];
    for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
    g.setIndex(indices);
    g.computeVertexNormals();
    const p = mesh(car, g, color, 0, 0, 0);
    p.material = p.material.clone();
    p.material.side = T.DoubleSide;
    p.material.roughness = 0.29;
    if (color === glass) {
      p.material.transparent = true;
      p.material.opacity = 0.42;
      p.material.depthWrite = false;
    }
  }
  function beam(from: number[], to: number[], r: number, color: string) {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...to),
      mid = a.clone().lerp(b, 0.5);
    const m = cyl(car, color, mid.x, mid.y, mid.z, r, a.distanceTo(b));
    m.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      b.sub(a).normalize(),
    );
  }
  box(car, black, 0, 0.397, 0, 1.73, 0.35, 3.94, 0.11);
  box(car, ivory, 0, 0.419, 0, 1.73, 0.166, 3.96, 0.076);
  box(car, ivory, 0, 0.7, -1.496, 1.72, 0.593, 0.98, 0.114);
  for (const side of [-1, 1])
    box(car, ivory, side * 0.793, 0.7, 1.625, 0.14, 0.59, 0.646, 0.058);
  box(car, black, 0, 0.493, 0.184, 1.57, 0.09, 2.44);
  box(car, black, 0, 0.879, -0.94, 1.62, 0.23, 0.31, 0.081);
  const steering = put(
    car,
    new T.Mesh(
      new T.TorusGeometry(0.151, 0.018, 8, 31),
      new T.MeshStandardMaterial({ color: black }),
    ),
    0.397,
    1.02,
    -0.68,
  );
  steering.rotation.x = 0.28;
  for (const i of [-1, 1])
    for (const z of [-0.24, 0.79]) {
      box(car, "#424049", i * 0.39, 0.635, z, 0.609, 0.18, 0.58, 0.076);
      box(
        car,
        black,
        i * 0.39,
        0.858,
        z + 0.21,
        0.587,
        0.57,
        0.16,
        0.07,
      ).rotation.x = 0.12;
      box(car, black, i * 0.39, 1.205, z + 0.22, 0.338, 0.204, 0.139, 0.053);
    }
  box(car, black, 0, 0.732, 1.34, 1.537, 0.48, 0.077, 0.03);
  box(car, "#494954", 0, 0.624, 1.642, 1.547, 0.063, 0.727);
  box(car, ivory, 0, 0.949, -1.336, 1.64, 0.149, 1.2, 0.069).rotation.x =
    -0.087;
  box(car, black, 0, 1.587, 0.539, 1.48, 0.115, 2.269, 0.055);
  panel(
    [
      [-0.78, 0.985, -1.14],
      [0.78, 0.985, -1.14],
      [0.679, 1.56, -0.548],
      [-0.679, 1.56, -0.548],
    ],
    glass,
  );
  const hatch = put(car, new T.Group(), 0, 1.584, 1.63),
    wings: T.Group[] = [];
  box(hatch, black, 0, -0.026, 0.096, 1.49, 0.066, 0.291, 0.03);
  box(hatch, glass, 0, -0.294, 0.155, 1.481, 0.644, 0.05, 0.021).rotation.x =
    -0.493;
  box(hatch, ivory, 0, -0.823, 0.348, 1.56, 0.53, 0.073, 0.035);
  box(hatch, black, 0, -0.591, 0.387, 1.5, 0.056, 0.029);
  box(hatch, "#e73135", 0, -0.031, 0.25, 0.608, 0.024, 0.018);
  box(hatch, black, 0, -0.814, 0.399, 0.5, 0.134, 0.021, 0.008);
  label(hatch, "RAIZE GR", 0, -0.812, 0.416, 0.415, "#1d2429", "#f8f1e8");
  box(hatch, black, 0, -0.497, 0.313, 0.561, 0.018, 0.026, 0.006).rotation.z =
    -0.053;
  box(hatch, black, 0, -0.59, 0.404, 0.196, 0.086, 0.022, 0.01);
  for (const [w, h] of [
    [0.071, 0.043],
    [0.022, 0.039],
    [0.057, 0.016],
  ]) {
    const badge = put(
      hatch,
      new T.Mesh(
        new T.TorusGeometry(1, 0.09, 6, 28),
        new T.MeshStandardMaterial({ color: trim }),
      ),
      0,
      -0.59,
      0.425,
    );
    badge.scale.set(w, h, 0.05);
  }
  box(car, black, 0, 1.704, 1.365, 0.057, 0.125, 0.121, 0.022);
  for (const i of [-1, 1]) {
    const x = (a: number) => a * i;
    panel(
      [
        [x(0.83), 0.99, 1.26],
        [x(0.71), 1.58, 1.29],
        [x(0.7), 1.58, 1.672],
        [x(0.825), 0.987, 1.928],
      ],
      glass,
    );
    for (let j = 0; j < 2; j++) {
      const door = put(car, new T.Group(), x(0.84), 0, -1.046 + j * 1.174);
      wings.push(door);
      box(door, ivory, 0, 0.747, 0.587, 0.091, 0.528, 1.16, 0.044);
      box(door, black, x(-0.057), 0.719, 0.584, 0.038, 0.383, 0.97, 0.017);
      box(door, black, x(0.047), 0.548, 0.587, 0.015, 0.059, 1.114);
      box(door, trim, x(0.06), 0.858, 0.961, 0.035, 0.04, 0.2, 0.019);
      const g = new T.BufferGeometry();
      g.setAttribute(
        "position",
        new T.Float32BufferAttribute(
          [
            0,
            0.96,
            0.004,
            x(-0.136),
            1.576,
            j ? 0.039 : 0.5,
            x(-0.136),
            1.576,
            1.151,
            0,
            0.96,
            1.161,
          ],
          3,
        ),
      );
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.computeVertexNormals();
      const pane = mesh(door, g, glass, 0, 0, 0);
      pane.material = pane.material.clone();
      pane.material.side = T.DoubleSide;
      pane.material.roughness = 0.21;
      box(door, black, x(-0.067), 1.277, 1.134, 0.052, 0.63, 0.071).rotation.z =
        i * 0.21;
      box(door, black, 0, 0.991, 0.581, 0.063, 0.037, 1.153);
      if (!j) {
        box(door, black, x(0.121), 1.064, 0.304, 0.249, 0.129, 0.184, 0.056);
        box(door, trim, x(0.138), 1.068, 0.402, 0.182, 0.083, 0.009);
      }
    }
    beam([x(0.79), 0.973, -1.142], [x(0.685), 1.586, -0.555], 0.042, ivory);
    beam([x(0.82), 0.988, 0.132], [x(0.7), 1.575, 0.132], 0.044, black);
    beam([x(0.8), 1, 1.823], [x(0.69), 1.574, 1.42], 0.09, ivory);
    beam([x(0.62), 1.66, -0.32], [x(0.62), 1.66, 1.477], 0.023, black);
    box(car, black, x(0.468), 0.344, 1.984, 0.49, 0.134, 0.093, 0.04);
    box(car, black, x(0.847), 0.336, 0.01, 0.099, 0.168, 1.948, 0.03);
    for (const z of [-1.28, 1.25]) {
      const arch = put(
        car,
        new T.Mesh(
          new T.TorusGeometry(0.365, 0.046, 9, 36, Math.PI),
          new T.MeshStandardMaterial({ color: black }),
        ),
        x(0.863),
        0.329,
        z,
      );
      arch.rotation.y = Math.PI / 2;
      const hub = put(car, new T.Group(), 0, 0.333, z);
      wheels.push(hub);
      const disc = (
        radius: number,
        width: number,
        offset: number,
        c: string,
      ) => {
        const m = cyl(hub, c, x(offset), 0, 0, radius, width);
        m.rotation.z = Math.PI / 2;
      };
      disc(0.329, 0.226, 0.806, "#181920");
      disc(0.227, 0.014, 0.924, trim);
      disc(0.21, 0.015, 0.937, black);
      disc(0.057, 0.018, 0.95, trim);
      for (let j = 0; j < 10; j++) {
        const a = (j * Math.PI) / 5;
        box(
          hub,
          "#43464b",
          x(0.952),
          0.13 * Math.cos(a),
          0.13 * Math.sin(a),
          0.02,
          0.177,
          0.041,
          0.005,
        ).rotation.x = a + 0.13;
      }
    }
    box(car, glass, x(0.585), 0.818, -1.972, 0.45, 0.169, 0.072, 0.032);
    box(car, "#f9faff", x(0.585), 0.84, -2.012, 0.381, 0.054, 0.025, 0.012);
    box(car, "#ffad46", x(0.76), 0.786, -2.013, 0.075, 0.029, 0.023);
    box(car, black, x(0.66), 0.455, -1.965, 0.213, 0.239, 0.073, 0.032);
    const fog = cyl(car, trim, x(0.66), 0.413, -2.011, 0.053, 0.028);
    fog.rotation.x = Math.PI / 2;
    box(car, black, x(0.66), 0.544, -2.002, 0.24, 0.044, 0.041);
    for (let k = 0; k < 5; k++)
      box(
        car,
        trim,
        x(0.45 + k * 0.057),
        0.795,
        -2.014,
        0.021,
        0.043,
        0.014,
      ).rotation.z = -i * 0.44;
    box(hatch, trim, x(0.581), -0.638, 0.415, 0.265, 0.028, 0.015);
    box(car, black, x(0.65), 0.638, 1.993, 0.127, 0.159, 0.019, 0.009);
    box(hatch, "#a71929", x(0.592), -0.62, 0.386, 0.47, 0.134, 0.049, 0.022);
    box(hatch, "#ff574d", x(0.585), -0.599, 0.414, 0.421, 0.035, 0.013);
    box(car, "#950d23", x(0.837), 0.952, 1.792, 0.059, 0.131, 0.321, 0.028);
    box(car, black, x(0.691), 0.405, 1.949, 0.088, 0.176, 0.03, 0.009);
    box(car, "#f63a3f", x(0.673), 0.419, 1.98, 0.092, 0.063, 0.025);
  }
  panel(
    [
      [-0.394, 0.759, -2.013],
      [0.394, 0.759, -2.013],
      [0.573, 0.317, -2.014],
      [-0.573, 0.317, -2.014],
    ],
    black,
  );
  for (let i = 0; i < 7; i++)
    box(
      car,
      "#42434a",
      0,
      0.334 + i * 0.063,
      -2.019,
      1.06 - i * 0.048,
      0.018,
      0.018,
    );
  box(car, black, 0, 0.859, -1.991, 0.78, 0.104, 0.041);
  for (const [w, h] of [
    [0.1, 0.061],
    [0.032, 0.054],
    [0.077, 0.023],
  ]) {
    const emblem = put(
      car,
      new T.Mesh(
        new T.TorusGeometry(1, 0.081, 6, 36),
        new T.MeshStandardMaterial({ color: trim }),
      ),
      0,
      0.86,
      -2.028,
    );
    emblem.scale.set(w, h, 0.072);
  }

  label(
    car,
    "RAIZE GR",
    0,
    0.543,
    -2.038,
    0.448,
    "#19232d",
    "#fffaf1",
  ).rotation.y = Math.PI;
  wings.push(hatch);
  for (const wing of wings) wing.userData.dynamic = true;
  let last = 0,
    delay = 0;
  return Object.assign(
    (dt: number, override?: number) => {
      const spot = hidden();
      if (spot !== last) {
        last = spot;
        delay = 0.32;
      }
      delay -= dt;
      const open = override ?? doors(),
        k = 1 - Math.exp(-dt * 6.75);
      wings.forEach((wing, i) => {
        const axis = i === 4 ? "x" : "y";
        const target =
          open & (1 << i) || (delay > 0 && spot === i + 3)
            ? i === 4
              ? -1.86
              : i < 2
                ? -1.21
                : 1.21
            : 0;
        wing.rotation[axis] += (target - wing.rotation[axis]) * k;
      });
    },
    { car, wheels },
  );
}
