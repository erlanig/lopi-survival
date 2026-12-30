import * as T from "three";
import { d, profile } from "./day";
import { put } from "./model";

// A small pool keeps the trail bounded during long sessions.
export function trail(scene: T.Scene) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  for (const [x, y, r] of [
    [32, 41, 15],
    [11, 25, 7],
    [25, 14, 7],
    [40, 14, 7],
    [54, 25, 7],
  ]) {
    g.beginPath();
    g.ellipse(x, y, r, r * 0.88, 0, 0, Math.PI * 2);
    g.fill();
  }
  const map = new T.CanvasTexture(c),
    quad = new T.PlaneGeometry(0.087, 0.087);
  const prints = Array.from({ length: 22 }, () => {
    const o = put(
      scene,
      new T.Mesh(
        quad,
        new T.MeshBasicMaterial({
          map,
          color: 0x453037,
          transparent: true,
          depthWrite: false,
        }),
      ),
    );
    o.visible = false;
    o.rotation.order = "YXZ";
    o.rotation.x = -Math.PI / 2;
    return { o, age: 9 };
  });
  let x = 0,
    z = 0,
    moisture = 0,
    next = 0;
  return (dt: number, raining: boolean, ground: boolean, h: number) => {
    moisture = raining ? 1 : Math.max(0, moisture - dt * 0.13);
    if (
      ground &&
      profile.graphics > 0 &&
      moisture > 0 &&
      Math.hypot(x - d.x, z - d.z) > 0.155
    ) {
      const a = Math.atan2(x - d.x, z - d.z),
        sign = (next % 2 ? 1 : -1) * 0.053;
      x = d.x;
      z = d.z;
      const print = prints[next];
      next = (next + 1) % prints.length;
      print.o.rotation.y = a;
      print.o.position.set(
        x + Math.cos(a) * sign,
        h + 0.002,
        z - Math.sin(a) * sign,
      );
      print.age = (1 - moisture) * 4;
    }
    for (const p of prints) {
      p.age += dt;
      p.o.visible = p.age < 6;
      if (p.o.visible) p.o.material.opacity = 0.44 * (1 - p.age / 6);
    }
  };
}
export function rainGlass(scene: T.Scene) {
  const v = new Float32Array(3 * 180);
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(v, 3));
  const rain = put(
    scene,
    new T.Points(
      geo,
      new T.PointsMaterial({
        color: 0xcbf1ff,
        size: 0.018,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      }),
    ),
  );
  rain.frustumCulled = false;
  return (wet: boolean) => {
    rain.visible = wet && profile.graphics > 0 && d.z < 5;
    if (!rain.visible) return;
    for (let i = 0; i < 180; i++) {
      const w = (((i * 0.61803399) % 1) - 0.5) * 1.84;
      const y =
        2.2 - 1.36 * ((i * 0.4157 + d.t * (0.084 + 0.026 * (i % 5))) % 1);
      v.set(
        i < 120 ? [(i < 60 ? -2 : 2) + w, y, -4.872] : [3.89, y, 0.36 + w],
        3 * i,
      );
    }
    geo.attributes.position.needsUpdate = true;
  };
}
