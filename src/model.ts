import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { d, profile } from "./day";
const sphere = new T.SphereGeometry(1, 20, 14),
  block = new T.BoxGeometry(),
  tube = new T.CylinderGeometry(1, 1, 1, 24);
const mats = new Map<string, T.MeshStandardMaterial>();
export function put<P extends T.Object3D>(
  p: T.Object3D,
  o: P,
  x = 0,
  y = 0,
  z = 0,
) {
  p.add(o);
  o.position.set(x, y, z);
  return o;
}
export function mesh(
  p: T.Object3D,
  g: T.BufferGeometry,
  c: string,
  x: number,
  y: number,
  z: number,
  w = 1,
  h = 1,
  l = 1,
) {
  if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c }));
  const o = put(p, new T.Mesh(g, mats.get(c)!), x, y, z);
  o.scale.set(w, h, l);
  o.castShadow = o.receiveShadow = true;
  return o;
}
export const egg = (
  p: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  l = w,
) => mesh(p, sphere, c, x, y, z, w, h, l);
export const cyl = (
  p: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
) => mesh(p, tube, c, x, y, z, r, h, r);
export const box = (
  p: T.Object3D,
  c: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  l: number,
  r = 0,
) =>
  r
    ? mesh(p, new RoundedBoxGeometry(w, h, l, 2, r), c, x, y, z)
    : mesh(p, block, c, x, y, z, w, h, l);
export function label(
  p: T.Object3D,
  text: string,
  x: number,
  y: number,
  z: number,
  w: number,
  bg = "#fff6e4",
  fg = "#663e39",
) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 160);
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.font = "900 86px Arial";
  ctx.fillText(text, 256, 111, 470);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return put(
    p,
    new T.Mesh(
      new T.PlaneGeometry(w, w * 0.3125),
      new T.MeshBasicMaterial({ map, transparent: true }),
    ),
    x,
    y,
    z,
  );
}
export function kitten(scene: T.Object3D) {
  const root = put(scene, new T.Group()),
    body = put(root, new T.Group(), 0, 0.19),
    head = put(body, new T.Group(), 0, 0.084, -0.158);
  const white = "#fff8ef",
    tab = "#746052",
    line = "#403331",
    pink = "#ff7e91";
  egg(body, white, 0, 0, 0, 0.099, 0.111, 0.197);
  const shirt = egg(body, "#fd6298", 0, 0, -0.025, 0.104, 0.115, 0.161);
  egg(head, white, 0, 0, 0, 0.133, 0.113, 0.112);
  const eyes: T.Group[] = [],
    ears: T.Group[] = [],
    legs: T.Group[] = [],
    tail: T.Group[] = [];
  for (const i of [-1, 1]) {
    const ear = put(head, new T.Group(), i * 0.079, 0.066, 0.004);
    ears.push(ear);
    const tri = new T.ConeGeometry(0.056, 0.122, 3);
    tri.rotateY(Math.PI);
    mesh(ear, tri, tab, 0, 0.034, 0, 1.25, 1, 0.8);
    mesh(ear, tri, pink, 0, 0.034, -0.02, 0.92, 0.78, 0.51);
    egg(head, tab, i * 0.069, 0.055, 0.002, 0.062, 0.052, 0.089);
    for (let j = 0; j < 3; j++)
      egg(
        head,
        line,
        i * (0.037 + j * 0.019),
        0.071,
        -0.057,
        0.006,
        0.026,
        0.014,
      ).rotation.z = i * 0.4;
    const eye = put(head, new T.Group(), i * 0.052, 0, -0.1);
    eyes.push(eye);
    egg(eye, line, 0, 0, 0, 0.029, 0.032, 0.013);
    egg(eye, "#d4a042", 0, 0, -0.003, 0.027, 0.029, 0.014);
    egg(eye, "#291e22", 0, 0, -0.009, 0.016, 0.025, 0.011);
    egg(eye, "white", 0.006, 0.012, -0.02, 0.007);
    egg(head, white, i * 0.021, -0.036, -0.105, 0.032, 0.025, 0.02);
    for (let j = -1; j <= 1; j++)
      egg(
        head,
        "#dfcfc4",
        i * 0.083,
        -0.037 + j * 0.009,
        -0.113,
        0.067,
        0.0013,
        0.0013,
      ).rotation.z = i * j * 0.14;
    for (const j of [-1, 1]) {
      const leg = put(body, new T.Group(), i * 0.052, -0.008, j * 0.112);
      legs.push(leg);
      egg(leg, white, 0, -0.063, 0, 0.041, 0.103, 0.044);
      egg(leg, white, 0, -0.151, -0.012, 0.039, 0.032, 0.05);
    }
  }
  egg(head, pink, 0, -0.023, -0.126, 0.015, 0.01, 0.008);
  for (const z of [-0.049, 0.036, 0.105]) {
    const r = z === 0.105 ? 0.034 : 0.055;
    egg(body, tab, 0.089 - z * z * 1.36, 0.01, z, 0.015, r, r);
    for (let j = -1; j <= 1; j++)
      egg(
        body,
        line,
        0.101 - z * z * 1.36,
        0.015,
        z + j * 0.02,
        0.005,
        r * 0.71,
        0.006,
      ).rotation.x = 0.25;
  }
  const heart = new T.Shape();
  heart.moveTo(0, -0.063);
  heart.bezierCurveTo(-0.14, 0.036, -0.04, 0.095, 0, 0.045);
  heart.bezierCurveTo(0.04, 0.095, 0.14, 0.036, 0, -0.063);
  const patch = mesh(body, new T.ShapeGeometry(heart), tab, -0.101, 0, 0);
  patch.rotation.y = -Math.PI / 2;
  cyl(body, "#eb2864", 0, 0.02, -0.137, 0.094, 0.032);
  for (let j = 0; j < 18; j++)
    egg(
      body,
      white,
      0.094 * Math.cos(j * 0.35),
      0.02,
      -0.137 + 0.094 * Math.sin(j * 0.35),
      0.005,
    );
  egg(body, "#ffc043", 0, -0.012, -0.233, 0.02);
  label(body, "Lopi", 0, -0.015, -0.254, 0.04).rotation.y = Math.PI;
  let parent = body;
  for (let i = 0; i < 8; i++) {
    parent = put(parent, new T.Group(), 0, i ? 0.043 : 0.021, i ? 0 : 0.161);
    tail.push(parent);
    egg(parent, i % 2 ? line : tab, 0, 0.023, 0, 0.024, 0.037, 0.024);
  }
  const toy = egg(head, "#8e8388", 0, -0.065, -0.14, 0.034, 0.025, 0.046);
  let step = 0;
  return {
    root,
    animate(
      t: number,
      speed: number,
      dt: number,
      air: boolean,
      action: string,
      aim: boolean,
    ) {
      const sleeping = !!d.sleep,
        low = sleeping || aim;
      step += speed * dt * 13;
      shirt.visible = profile.pink;
      toy.visible = d.mouse === 1;
      body.position.y =
        (low ? 0.115 : 0.19) +
        0.004 * Math.sin(t * 3) +
        0.009 * Math.abs(Math.sin(step)) * speed;
      body.rotation.x = air ? 0.15 : 0;
      head.rotation.x = sleeping
        ? -0.5
        : action === "Makan" || action === "Minum"
          ? -0.7 + 0.17 * Math.sin(t * 17)
          : action === "Meong"
            ? 0.33
            : 0.055 * Math.sin(t * 2);
      head.rotation.y = 0.14 * Math.sin(t * 1.7);
      ears.forEach(
        (e, i) =>
          (e.rotation.z = (i ? -1 : 1) * (0.25 + 0.13 * Math.sin(t * 3 + i))),
      );
      eyes.forEach((e) => (e.scale.y = sleeping || t % 4 < 0.14 ? 0.05 : 1));
      legs.forEach(
        (l, i) =>
          (l.rotation.x = low
            ? 1.12
            : air
              ? i % 2
                ? -0.9
                : 0.9
              : action && i === 0
                ? 0.99
                : Math.sin(step) *
                  (i === 0 || i === 3 ? 1 : -1) *
                  Math.min(speed * 0.6, 0.77)),
      );
      tail.forEach((e, i) => {
        e.rotation.x = i === 0 ? (low ? 1.55 : 0.89) : i < 4 ? -0.25 : -0.31;
        e.rotation.z = 0.11 * Math.sin(3 * t - i * 0.36);
      });
    },
  };
}
