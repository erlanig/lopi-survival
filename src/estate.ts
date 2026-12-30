import { net } from "./online";
import { orchard } from "./orchard";
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { box, cyl, egg, label, put } from "./model";
import { relief } from "./relief";
import { texture, contact } from "./surfaces";
import { raize } from "./raize";
import { d, profile } from "./day";
type Wall = {
  x: number;
  z: number;
  w: number;
  l: number;
  h: number;
  b: number;
};
export function stormy(t: number, roaming: boolean) {
  return net.active && net.game === 1
    ? net.match.seek.weather > 0
    : roaming
      ? t % 720 > 480
      : d.saga === 9 || d.day === 4 || t >= 360;
}
export function estate(scene: T.Scene, walls: Wall[]) {
  const yard = put(scene, new T.Group()),
    upper = put(scene, new T.Group()),
    east = put(scene, new T.Group());
  const wood = "#bd8056",
    oak = "#dba87b",
    milk = "#fff2d9",
    mint = "#88b6a4",
    dark = "#655050",
    pink = "#ef8e9c",
    ink = "#3a585b";
  function block(
    g: T.Group,
    c: string,
    x: number,
    z: number,
    w: number,
    l: number,
    h: number,
    b = 0,
    r = 0,
  ) {
    walls.push({ x, z, w, l, h, b });
    return box(g, c, x, (b + h) / 2, z, w, h - b, l, r);
  }

  // Breezeway and entry
  for (const side of [-1, 1]) {
    box(east, wood, 4, 1.12, 2.65 + side * 0.78, 0.18, 2.24, 0.09);
    box(east, wood, 1.97 + side * 0.79, 1.12, 4, 0.1, 2.24, 0.23);
  }
  box(east, wood, 4, 2.22, 2.65, 0.19, 0.1, 1.66);
  box(east, wood, 1.97, 2.22, 4, 1.68, 0.1, 0.23);

  label(
    east,
    "LANTAI 2 →",
    3.93,
    1.35,
    1.36,
    0.91,
    "#416e5d",
    "#fff6dd",
  ).rotation.y = -Math.PI / 2;
  for (let i = 0; i < 36; i++)
    box(
      east,
      i % 2 ? oak : "#e4b482",
      6,
      -0.05,
      -4.875 + i * 0.25,
      4,
      0.1,
      0.249,
    );
  block(east, milk, 8, -0.5, 0.14, 9, 3);
  for (const z of [-5, 4]) block(east, milk, 6, z, 4.1, 0.12, 3);
  // Stair treads with a landing and continuous safety rails.
  for (let j = 0; j < 24; j++) {
    const z = 2.5 - (j + 0.5) * 0.22,
      h = (j + 1) * 0.125;
    // Keep the collider at the tread surface, with the riser below the cap.
    walls.push({ x: 6.95, z, w: 1.57, l: 0.22, b: 0, h });
    box(east, wood, 6.95, (h - 0.03) / 2, z, 1.57, h - 0.03, 0.22);
    box(east, oak, 6.95, h - 0.015, z, 1.61, 0.03, 0.22, 0.006);
    if (j % 2 === 0)
      for (const x of [6.15, 7.76])
        box(east, milk, x, h + 0.405, z, 0.055, 0.81, 0.055);
  }
  for (const x of [6.15, 7.76]) {
    box(east, dark, x, 2.365, -0.14, 0.082, 0.09, 6.1, 0.035).rotation.x =
      Math.atan2(3, 5.28);
    walls.push({ x, z: -0.14, b: 0, h: 4, w: 0.06, l: 5.28 });
  }
  function surface(
    obj: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>,
    type: string,
    u: number,
    v: number,
    strength: number,
  ) {
    const map = texture(type).clone();
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(u, v);
    map.anisotropy = 4;
    map.needsUpdate = true;
    obj.material = obj.material.clone();
    obj.material.map = map;
    relief(obj.material, type, map);
    obj.material.normalScale.setScalar(Math.min(0.65, strength * 34));
  }
  const ceiling = put(
    scene,
    new T.Mesh(
      new T.PlaneGeometry(10.1, 9),
      new T.MeshStandardMaterial({ color: "#fff1dc" }),
    ),
    1.05,
    2.868,
    -0.5,
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.userData.dynamic = true;
  const structure = put(scene, new T.Group());
  surface(
    block(structure, oak, 1.05, -0.5, 10.1, 9, 3, 2.87),
    "wood",
    3,
    7,
    0.012,
  );
  block(structure, oak, 7.05, -3.89, 1.9, 2.22, 3, 2.87);
  block(structure, oak, 7.05, 3.25, 1.9, 1.5, 3, 2.87);
  block(structure, milk, 7.89, -0.14, 0.22, 5.28, 3, 2.87);
  structure.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.castShadow = false;
      o.userData.above = true;
    }
  });
  block(upper, wood, 6.96, 2.56, 1.7, 0.075, 3.88, 3);
  for (const x of [-4.04, 8.04])
    block(upper, "#f1d4bf", x, -0.5, 0.14, 9, 5.96, 2.96);
  for (const z of [-5, 4]) block(upper, "#f5e4d1", 2, z, 12, 0.14, 5.96, 2.96);
  for (const z of [-3.22, 2.32])
    block(upper, "#ebd2c3", 1, z, 0.135, 3.4, 5.9, 3);
  block(upper, milk, 1, -0.5, 0.14, 2.46, 5.9, 5.18);
  block(upper, "#f5d1bd", -2.2, 0.4, 3.6, 0.12, 5.9, 3);
  for (let j = 0; j < 3; j++) {
    const x = -2.45 + j * 3.8;
    box(upper, wood, x, 4.54, -4.89, 2.5, 1.65, 0.09);
    box(upper, "#b7dfed", x, 4.54, -4.83, 2.32, 1.53, 0.05);
    box(upper, milk, x, 4.54, -4.78, 0.061, 1.55, 0.06);
    box(upper, milk, x, 4.54, -4.78, 2.35, 0.057, 0.06);
  }
  // Bedroom, reading nook and cat climbing furniture.
  block(upper, wood, -2.59, -2.16, 2.17, 3, 0.37 + 3, 3, 0.052);
  block(upper, "#fff5ec", -2.59, -2.16, 2.12, 2.92, 3.62, 3.36, 0.095);
  block(upper, "#bd8974", -2.59, -3.71, 2.24, 0.18, 4.17, 3, 0.073);
  box(upper, "#de8293", -2.59, 3.64, -1.73, 2.16, 0.12, 1.99, 0.059);
  for (const x of [-3.09, -2.09])
    box(upper, milk, x, 3.729, -3.22, 0.87, 0.211, 0.55, 0.103);
  block(upper, mint, -0.7, -3.79, 0.73, 0.72, 3.68, 3, 0.034);
  cyl(upper, dark, -0.7, 3.85, -3.79, 0.038, 0.42);
  cyl(upper, "#ffbc71", -0.7, 4.08, -3.79, 0.225, 0.31);
  for (const x of [-2.91, -1.67]) {
    block(upper, wood, x, 3.53, 1.19, 0.52, 4.82, 3);
    for (let k = 0; k < 3; k++) {
      box(upper, dark, x, 3.33 + 0.52 * k, 3.265, 1.1, 0.454, 0.016);
      for (let i = 0; i < 9; i++)
        box(
          upper,
          [mint, pink, milk, oak][(i + k) % 4],
          x - 0.46 + i * 0.112,
          3.3 + 0.52 * k,
          3.18,
          0.101,
          0.33 + 0.07 * Math.sin(i),
          0.158,
        );
    }
  }
  block(upper, mint, -2.2, 1.86, 1.9, 0.86, 3.45, 3, 0.124);
  block(upper, mint, -2.2, 1.54, 1.9, 0.27, 3.97, 3.4, 0.12);
  surface(
    box(upper, pink, 3.4, 3.012, -0.15, 4.1, 0.02, 3.2),
    "rug",
    3,
    2,
    0.023,
  );
  for (let k = 0; k < 4; k++) {
    const x = 2.35 + k * 0.82,
      h = 3.31 + k * 0.328;
    cyl(upper, "#ae8863", x, (3 + h) / 2, -1.21, 0.107, h - 3);
    block(upper, milk, x, -1.21, 0.75, 0.72, h, h - 0.102, 0.041);
    walls.push({ x, z: -1.21, w: 0.2, l: 0.2, b: 3, h: h - 0.1 });
  }
  for (const x of [2.1, 4.7])
    block(upper, wood, x, 3.3, 1.6, 0.74, 3.67, 3, 0.045);
  for (let i = 0; i < 7; i++)
    egg(upper, [pink, mint, "#ffc65d"][i % 3], 2 + 0.38 * i, 3.77, 3.26, 0.097);
  label(upper, "RUANG MAIN", 3.44, 4.34, 3.901, 1.8, ink, milk).rotation.y =
    Math.PI;
  // A pleated curtain is free-hanging, with a walkable strip along the wall.
  const curtains: T.Mesh[] = [];
  function curtain(
    parent: T.Group,
    x: number,
    y: number,
    z: number,
    rotation: number,
  ) {
    const g = put(parent, new T.Group(), x, y, z);
    g.rotation.y = rotation;
    box(g, dark, 0, 2.32, 0, 3.05, 0.057, 0.06);
    for (const side of [-1, 1]) {
      const shape = new T.PlaneGeometry(1.09, 2.26, 66, 12),
        a = shape.attributes.position;
      for (let i = 0; i < a.count; i++) {
        const u = a.getX(i),
          v = a.getY(i);
        a.setXYZ(
          i,
          u * (1 - 0.047 * v),
          v + 0.011 * Math.cos(u * 39),
          0.072 * Math.cos(u * 39) + 0.019 * Math.sin(5 * v + u * 8),
        );
      }
      shape.computeVertexNormals();
      const m = new T.Mesh(
        shape,
        new T.MeshStandardMaterial({
          color: "#da8474",
          side: T.DoubleSide,
          roughness: 0.94,
        }),
      );
      m.castShadow = true;
      m.receiveShadow = true;
      put(g, m, side * 0.92, 1.16);
      curtains.push(m);
    }
  }
  curtain(upper, -2.47, 3, -4.27, 0);
  curtain(east, 4.68, 0, -2.34, Math.PI / 2);
  box(east, "#bce2ec", 4.13, 1.37, -2.34, 0.06, 1.58, 2.54);
  label(east, "↑  LANTAI 2", 6.96, 1.4, -4.9, 1.53, ink, milk);
  // Lawn, paths, boundary and planting
  surface(
    box(yard, "#99c978", 2, -0.065, 14.5, 16, 0.12, 21.12),
    "rug",
    9,
    12,
    0.024,
  );
  // Short blades outside paved paths, in one draw call.
  const blades: number[] = [],
    colors: number[] = [];
  let seed = 138;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 37000; i++) {
    const x = -5.85 + 15.7 * rnd(),
      z = 4.15 + 20.68 * rnd();
    if (
      (Math.abs(x - 1.97) < 0.91 && z < 19) ||
      (z < 14 && x > 3.78 && x < 7.56 && z > 5.21)
    )
      continue;
    const h = 0.018 + rnd() * 0.043,
      w = 0.006 + rnd() * 0.009;
    blades.push(
      x - w,
      -0.006,
      z,
      x + w,
      -0.006,
      z + w,
      x + rnd() * 0.04,
      h,
      z - 0.012,
    );
    colors.push(
      0.1,
      0.23,
      0.046,
      0.12,
      0.27,
      0.048,
      0.29 + rnd() * 0.13,
      0.52 + rnd() * 0.15,
      0.123,
    );
  }
  const turf = new T.BufferGeometry();
  turf.setAttribute("position", new T.Float32BufferAttribute(blades, 3));
  turf.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  const grass = put(
    yard,
    new T.Mesh(
      turf,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
  grass.userData.dynamic = true;
  const brush = { value: new T.Vector3() };
  grass.material.onBeforeCompile = (shader) => {
    shader.uniforms.brush = brush;
    shader.vertexShader =
      "uniform vec3 brush;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      vec2 away=position.xz-brush.xz;
      float contact=(1.-smoothstep(.04,.38,length(away)))*step(brush.y,.35);
      transformed.xz+=away*contact*step(.01,position.y)*.32;
      transformed.y-=max(0.,position.y)*.72*contact;
    `,
      );
  };
  const rainGeo = new T.BufferGeometry(),
    drops = new Float32Array(1200 * 6);
  const rain = put(
    yard,
    new T.LineSegments(
      rainGeo,
      new T.LineBasicMaterial({
        color: "#dcefff",
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      }),
    ),
  );
  rainGeo.setAttribute("position", new T.BufferAttribute(drops, 3));
  rain.frustumCulled = false;
  for (let i = 0; i < drops.length; i += 6) {
    drops[i] = rnd() * 16 - 6;
    drops[i + 3] = drops[i] + 0.023;
    drops[i + 2] = drops[i + 5] = 4.17 + rnd() * 29.78;
  }
  box(yard, "#bfafa0", 5.67, 0.001, 9.61, 3.71, 0.022, 8.72);
  for (let j = 0; j < 12; j++)
    for (const x of [4.75, 6.59])
      box(
        yard,
        j % 2 ? "#dfcfc0" : "#e6d8c8",
        x,
        0.015,
        5.68 + j * 0.716,
        1.816,
        0.014,
        0.693,
      );
  for (let j = 0; j < 11; j++)
    box(
      yard,
      "#efe0c8",
      1.97,
      0.01,
      4.46 + j * 0.817,
      1.77,
      0.036,
      0.74,
      0.016,
    );
  for (const side of [-1, 1]) {
    const x = 2 + side * 8;
    block(yard, milk, x, 9, 0.12, 10, 1.57);
    block(yard, milk, 2 + side * 7, 4, 2, 0.12, 1.6);
    for (let k = 0; k < 16; k++)
      box(
        yard,
        wood,
        x - side * 0.083,
        0.763,
        4.22 + k * 0.647,
        0.095,
        1.616,
        0.084,
      );
    box(yard, wood, x, 1.592, 9, 0.19, 0.064, 10);
  }
  const garden = orchard(yard, walls);
  for (const x of [-2.65, 6.65]) block(yard, "#91664f", x, 14, 6.7, 0.12, 1.86);
  for (let k = 0; k < 54; k++)
    if (Math.abs(-5.86 + 0.297 * k - 1.97) > 1.36)
      box(
        yard,
        k % 2 ? wood : oak,
        -5.86 + 0.297 * k,
        0.94,
        13.9,
        0.28,
        1.88,
        0.085,
      );
  function tree(x: number, z: number, r: number) {
    cyl(yard, "#8f5c3c", x, r * 1.12, z, 0.154 * r, r * 2.24);
    walls.push({ x, z, w: 0.31 * r, l: 0.31 * r, b: 0, h: 2.2 * r });
    for (let i = 0; i < 7; i++)
      egg(
        yard,
        ["#578c53", "#81b55e", "#a8cc67"][i % 3],
        x + Math.sin(i * 2.4) * r * 0.51,
        r * (2.3 + 0.4 * Math.sin(i * 3)),
        z + Math.cos(i * 2.4) * r * 0.51,
        r * 0.82,
        r * 0.98,
        r * 0.82,
      );
    contact(yard, x, 0.003, z, r * 3, r * 2.6, 0.48);
  }
  tree(-4.42, 6.43, 1.4);
  tree(-3.21, 11.84, 1.35);
  tree(8.67, 11.65, 1.38);
  tree(8.81, 5.78, 1.14);
  for (let k = 0; k < 36; k++) {
    const x = k % 2 ? -5.52 : 9.52,
      z = 4.42 + Math.floor(k / 2) * 0.53;
    egg(yard, k % 3 ? "#568d48" : "#6b9e55", x, 0.32, z, 0.48, 0.44, 0.49);
    for (let i = 0; i < 4; i++)
      egg(
        yard,
        [pink, milk, "#ffb743"][i % 3],
        x + Math.sin(k + i) * 0.29,
        0.685 + 0.048 * Math.cos(i),
        z + i * 0.06,
        0.069,
      );
  }
  // Garden bench, shaded pet house and an outdoor play tunnel
  for (const z of [7.05, 8.54]) block(yard, ink, -2.61, z, 0.63, 0.11, 0.47);
  block(yard, wood, -2.61, 7.8, 0.65, 1.8, 0.54, 0.45, 0.028);
  block(yard, wood, -2.9, 7.8, 0.09, 1.81, 1.13, 0.53);
  for (const x of [-0.93, 0.12])
    block(yard, "#eab791", x, 11.41, 0.08, 1.46, 0.97);
  block(yard, milk, -0.405, 12.12, 1.12, 0.09, 0.97);
  block(yard, pink, -0.405, 11.41, 1.41, 1.66, 1.05, 0.94, 0.04);
  for (let i = 0; i < 6; i++) {
    const m = put(
      yard,
      new T.Mesh(
        new T.TorusGeometry(0.45, 0.078, 10, 32),
        new T.MeshStandardMaterial({ color: i % 2 ? mint : "#4a9b91" }),
      ),
      3.31,
      0.405,
      9.1 + i * 0.154,
    );
    m.castShadow = true;
  }
  for (const x of [2.9, 3.72])
    walls.push({ x, z: 9.5, w: 0.14, l: 0.97, h: 0.79, b: 0 });
  walls.push({ x: 3.31, z: 9.5, w: 0.8, l: 0.97, h: 0.94, b: 0.73 });
  const updateCar = raize(yard);
  walls.push(
    { x: 5.65, z: 8.6, w: 1.82, l: 3.97, h: 1, b: 0.21 },
    { x: 5.65, z: 9, w: 1.62, l: 2.8, h: 1.61, b: 1 },
  );
  // Exterior fascia and window frames
  for (const x of [-2.15, 5.83]) {
    for (const y of [1.52, 4.44]) {
      box(yard, wood, x, y, 4.087, 2.27, 1.51, 0.074);
      box(yard, "#6b979f", x, y, 4.134, 2.12, 1.376, 0.04);
      box(yard, milk, x, y, 4.164, 0.066, 1.38, 0.045);
      box(yard, milk, x, y, 4.16, 2.19, 0.059, 0.061);
      box(yard, wood, x, y - 0.78, 4.155, 2.39, 0.075, 0.251);
    }
  }
  box(yard, wood, 2, 3.02, 4.12, 12.4, 0.18, 0.34);
  box(yard, "#884e42", 2, 6.08, -0.49, 12.76, 0.29, 9.98);
  for (const g of [upper, yard, east])
    g.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.castShadow =
          g === yard &&
          o.position.y < 3 &&
          o.position.y > 0.04 &&
          !o.material.transparent;
        if (o.position.y > 2.8 || g === upper) o.userData.above = true;
      }
    });
  // Merge repeated detail pieces only; retain individual occluders for the camera.
  for (const g of [yard, upper, east]) {
    const batches = new Map<string, T.Mesh[]>();
    for (const o of g.children) {
      if (
        !o.visible ||
        !(o instanceof T.Mesh) ||
        o.material.transparent ||
        !(o.material instanceof T.MeshStandardMaterial) ||
        o.geometry.type === "RoundedBoxGeometry"
      )
        continue;
      if (
        o.scale.y > 1.92 ||
        (o.scale.x > 2 && o.position.y > 0.12) ||
        (o.scale.z > 2 && o.position.y > 0.12)
      )
        continue;
      const key = o.material.uuid + o.geometry.type;
      const arr = batches.get(key) || [];
      arr.push(o);
      batches.set(key, arr);
    }
    for (const list of batches.values()) {
      if (list.length < 6) continue;
      const geometry = mergeGeometries(
        list.map((m) => {
          m.updateMatrix();
          return m.geometry.clone().applyMatrix4(m.matrix);
        }),
      );
      if (!geometry) continue;
      const merged = new T.Mesh(geometry, list[0].material);
      merged.castShadow = g === yard;
      merged.receiveShadow = true;
      merged.userData.dynamic = true;
      g.remove(...list);
      g.add(merged);
    }
  }
  for (const group of [upper, yard, east]) group.updateMatrixWorld(true);
  const position = new T.Vector3(),
    curtainSpeed = new Map<T.Mesh, number>();
  return (t: number, dt: number, roaming: boolean, open: boolean) => {
    garden(t, dt, open);
    updateCar(dt);
    brush.value.set(d.x, d.y, d.z);
    grass.visible = profile.quality;
    rain.visible = stormy(t, roaming) && d.z > 2;
    if (rain.visible) {
      const heavy =
        net.active && net.game === 1 && net.match.seek.weather === 2;
      rainGeo.setDrawRange(
        0,
        profile.quality ? (heavy ? 2400 : 1500) : heavy ? 1000 : 640,
      );
      for (let i = 0; i < drops.length; i += 6) {
        // Keep a moving band of rain over the extended neighbourhood.
        const depth =
          4.17 + ((i * 0.6853) % 29.78) + Math.min(22, Math.max(0, d.z - 18));
        drops[i + 2] = drops[i + 5] = depth;
        if (
          Math.abs(drops[i] - 2) > 2.8 &&
          [39, 46].some((z) => Math.abs(z - depth) < 2.84)
        ) {
          drops[i + 1] = drops[i + 4] = -1;
          continue;
        }
        const y = 6 - ((t * (7 + (i % 7) * 0.38) + i * 0.61803) % 6);
        drops[i + 1] = y;
        drops[i + 4] = y - 0.174;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
    // Overlap visibility ranges at the thresholds to avoid rapid toggling.
    yard.visible =
      d.z > (yard.visible ? 0.9 : 1.8) || d.y > (yard.visible ? 2 : 2.5);
    upper.visible =
      d.y > (upper.visible ? 0.85 : 1.18) ||
      d.z > (upper.visible ? 2.75 : 3.55) ||
      d.x > (upper.visible ? 4.5 : 5.4);
    east.visible =
      d.x > (east.visible ? -1.65 : -0.92) ||
      d.z > (east.visible ? 2.7 : 3.58) ||
      d.y > (east.visible ? 0.8 : 1.2);
    for (const m of curtains) {
      m.getWorldPosition(position);
      const dist = (p: { x: number; y: number; z: number }) =>
        Math.hypot(position.x - p.x, position.y - p.y - 1, position.z - p.z);
      const distance = Math.min(
        dist(d),
        net.active ? dist(net.remote) : Infinity,
      );
      const target =
        0.036 * Math.sin(t * 1.86) + Math.max(0, 0.81 - distance) * 0.49;
      let velocity = curtainSpeed.get(m) || 0;
      const steps = Math.max(1, Math.ceil(dt * 60)),
        h = dt / steps;
      for (let i = 0; i < steps; i++) {
        velocity += (68 * (target - m.rotation.x) - 8 * velocity) * h;
        m.rotation.x += velocity * h;
      }
      curtainSpeed.set(m, velocity);
    }
  };
}
