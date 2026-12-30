import { coat, tail, furNormals } from "./coat";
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

// Rings from the shoulder or hip down to the wrist or hock. The lower
// joint bends the same surface as the upper leg, including during climbing.
function limb(leg: T.Bone, ankle: T.Bone, rear: boolean) {
  const rings = rear
    ? [
        [0.058, 0.002, 0.002, 0],
        [0.036, 0.039, 0.046, 0],
        [-0.01, 0.048, 0.063, 0],
        [-0.047, 0.046, 0.055, -0.014],
        [-0.078, 0.037, 0.039, -0.023],
        [-0.096, 0.032, 0.032, -0.013],
        [-0.123, 0.025, 0.028, 0.005],
        [-0.143, 0.022, 0.024, 0.005],
        [-0.17, 0.021, 0.024, -0.011],
        [-0.183, 0.001, 0.001, -0.018],
      ]
    : [
        [0.058, 0.002, 0.002, 0],
        [0.038, 0.03, 0.036, 0],
        [-0.007, 0.037, 0.042, 0],
        [-0.054, 0.033, 0.036, 0.005],
        [-0.087, 0.029, 0.031, 0.008],
        [-0.121, 0.023, 0.025, 0],
        [-0.158, 0.021, 0.024, -0.005],
        [-0.181, 0.002, 0.002, -0.01],
      ];
  const g = new T.PlaneGeometry(1, 1, 18, 22),
    p = g.attributes.position;
  const curve = new T.CatmullRomCurve3(
    rings.map(([y, w, h]) => new T.Vector3(y, w, h)),
  );
  const line = new T.CatmullRomCurve3(
    rings.map(([y, , , z]) => new T.Vector3(0, y, z)),
  );
  const weights = [],
    ids = [];
  for (let k = 0; k < p.count; k++) {
    const u = 1 - g.attributes.uv.getY(k),
      a = g.attributes.uv.getX(k) * Math.PI * 2;
    const v = curve.getPoint(u),
      blend = T.MathUtils.smoothstep(-v.x, 0.052, 0.132);
    p.setXYZ(k, Math.sin(a) * v.y, v.x, Math.cos(a) * v.z + line.getPoint(u).z);
    weights.push(1 - blend, blend, 0, 0);
    ids.push(0, 1, 0, 0);
  }
  g.computeVertexNormals();
  g.setAttribute("skinIndex", new T.Uint16BufferAttribute(ids, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
  const material = new T.MeshStandardMaterial({
    color: "#fff6eb",
    normalMap: profile.graphics > 0 ? furNormals() : null,
    normalScale: new T.Vector2(0.17, 0.17),
    roughness: 0.91,
    side: T.DoubleSide,
  });
  const skin = put(leg, new T.SkinnedMesh(g, material));
  skin.castShadow = true;
  skin.receiveShadow = true;
  skin.frustumCulled = false;
  leg.updateWorldMatrix(true, true);
  skin.bind(new T.Skeleton([leg, ankle]));
  return material;
}
export function kitten(
  scene: T.Object3D,
  cow = false,
  other = false,
  lopi = !cow,
) {
  const root = put(scene, new T.Group()),
    body = put(root, new T.Group(), 0, 0.204),
    head = put(body, new T.Group(), 0, 0.095, -0.178);
  // Keep paws grounded and leave the world-space collision and jump controller unchanged.
  const size = lopi ? 0.9 : 1;
  body.position.y *= size;
  body.scale.setScalar(size);
  // Yaw in world space, then pitch about the cat's own shoulders.
  root.rotation.order = "YXZ";
  const white = "#fff6eb",
    pink = "#ef9693",
    dark = "#381f23";
  const hair = [coat(body, "body", cow, lopi), coat(head, "head", cow)],
    wag = tail(body, cow);
  egg(body, white, 0, 0.043, -0.15, 0.082, 0.101, 0.085);
  const hats = [
    put(head, new T.Group()),
    put(body, new T.Group()),
    put(head, new T.Group()),
  ];
  egg(hats[0], "#e49829", 0, 0.102, -0.012, 0.108, 0.046, 0.093);
  egg(hats[0], "#814624", 0, 0.149, 0, 0.015);
  box(hats[1], "#4dba9d", 0, 0.116, 0.041, 0.143, 0.085, 0.146, 0.023);
  box(hats[1], "#f6d878", 0, 0.163, 0.041, 0.025, 0.01, 0.059);
  for (const side of [-1, 1])
    egg(
      hats[2],
      "#ed2c58",
      0.057 + side * 0.028,
      0.085,
      -0.063,
      0.033,
      0.029,
      0.013,
    );
  egg(hats[2], "#ffb759", 0.057, 0.085, -0.073, 0.016);
  const shirt = egg(
    body,
    "#f23f84",
    0,
    0,
    -0.023,
    lopi ? 0.095 : 0.103,
    lopi ? 0.111 : 0.121,
    0.183,
  );
  const pupils: T.Mesh[] = [],
    sockets: T.Mesh[] = [];
  const eyes: T.Group[] = [],
    ears: T.Group[] = [],
    legs: T.Bone[] = [],
    paws: T.Bone[] = [],
    limbs: T.MeshStandardMaterial[] = [];
  function strand(p: T.Object3D, c: string, points: number[][], r: number) {
    const curve = new T.CatmullRomCurve3(
      points.map((v) => new T.Vector3(...v)),
    );
    return mesh(p, new T.TubeGeometry(curve, 12, r, 5), c, 0, 0, 0);
  }
  for (const side of [-1, 1]) {
    const ear = put(head, new T.Group(), side * 0.072, 0.06, 0.005);
    ears.push(ear);
    // Both surfaces meet at the rim. No overlapping inset patch as the ears turn.
    for (const inner of [false, true]) {
      const geo = new T.PlaneGeometry(1, 1, 24, 22);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const rim = new T.Color(cow ? "#fff1dc" : "#d9ae8b");
      const base = new T.Color(inner ? "#bd6965" : cow ? white : "#513b32");
      const tip = new T.Color(inner ? "#ffbdad" : cow ? "#ffe8dc" : "#94705b");
      const rgb = new T.Color();
      for (let k = 0; k < pos.count; k++) {
        const v = geo.attributes.uv.getY(k);
        const u = (geo.attributes.uv.getX(k) * 2 - 1) * (inner ? -1 : 1);
        const width = 0.054 * (1 - v) ** 0.65;
        const arch = (1 - u * u) * (1 - v);
        const fold = Math.sin(Math.PI * v) * (1 - u * u);
        pos.setXYZ(
          k,
          u * width + side * 0.021 * v,
          0.126 * v - 0.016,
          -0.022 +
            0.053 * arch +
            (inner ? -0.006 : 0.012) * fold +
            0.003 * Math.sin(v * Math.PI) * u * side,
        );
        const border = T.MathUtils.smoothstep(Math.abs(u), 0.76, 0.99);
        rgb
          .copy(base)
          .lerp(tip, Math.min(1, v + 0.12 * Math.sin(8 * u + 3 * v) ** 2))
          .lerp(rim, Math.max(border, T.MathUtils.smoothstep(v, 0.89, 1)));
        rgb.toArray(colors, 3 * k);
      }
      geo.setAttribute("color", new T.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const shell = put(
        ear,
        new T.Mesh(
          geo,
          new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.91 }),
        ),
      );
      shell.castShadow = shell.receiveShadow = true;
    }
    const eye = put(head, new T.Group(), side * 0.052, 0.004, -0.095);
    eye.rotation.y = -side * 0.37;
    eyes.push(eye);
    egg(eye, "#3a2821", 0, 0, 0, 0.028, 0.026, 0.012);
    const iris = egg(
      eye,
      cow ? "#91b264" : "#bb8c39",
      0,
      -0.001,
      -0.002,
      0.025,
      0.023,
      0.013,
    );
    iris.material.roughness = 0.14;
    const glint = egg(
      eye,
      "#e5f6ff",
      -0.011,
      0.009,
      -0.016,
      0.002,
      0.0035,
      0.001,
    );
    glint.material.emissive.set("#bccde2");
    sockets.push(
      egg(eye, cow ? "#5b833c" : "#916728", 0, 0, -0.008, 0.017, 0.021, 0.009),
    );
    const pupil = egg(eye, "#180f0b", 0, 0.001, -0.01, 0.013, 0.021, 0.009);
    pupil.material.roughness = 0.12;
    pupils.push(pupil);
    egg(
      eye,
      "#fffefa",
      0.006,
      0.011,
      -0.018,
      0.005,
      0.004,
      0.002,
    ).material.emissive.set("#fff9e6");
    egg(eye, "#fffefa", -0.005, -0.007, -0.019, 0.0016);
    strand(
      head,
      "#533a32",
      [
        [side * 0.071, 0.008, -0.089],
        [side * 0.084, 0.014, -0.076],
        [side * 0.096, 0.021, -0.061],
      ],
      0.002,
    );
    egg(head, white, side * 0.019, -0.039, -0.114, 0.032, 0.024, 0.021);
    strand(
      head,
      "#976a65",
      [
        [0, -0.047, -0.135],
        [side * 0.013, -0.053, -0.132],
        [side * 0.028, -0.053, -0.13],
      ],
      0.0012,
    );
    for (let k = -2; k <= 2; k++)
      strand(
        head,
        "#fff9e8",
        [
          [side * 0.036, -0.037 + k * 0.004, -0.131],
          [side * 0.097, -0.034 + k * 0.009, -0.135],
          [side * (0.148 + 0.007 * k), -0.044 + k * 0.016, -0.108],
        ],
        0.00054,
      );
    for (const j of [-1, 1]) {
      const leg = put(
        body,
        new T.Bone(),
        side * (lopi ? 0.048 : 0.051),
        -0.012,
        j * 0.12,
      );
      legs.push(leg);
      const ankle = put(leg, new T.Bone(), 0, -0.092, j === 1 ? -0.015 : 0);
      paws.push(ankle);
      limbs.push(limb(leg, ankle, j === 1));
      egg(ankle, white, 0, -0.082, -0.011, 0.033, 0.023, 0.041);
      for (let l = -1; l <= 1; l++)
        egg(ankle, white, 0.014 * l, -0.085, -0.035, 0.013, 0.016, 0.017);
    }
  }
  const chin = egg(head, white, 0, -0.055, -0.106, 0.03, 0.021, 0.022);
  const mouth = egg(head, "#7e393e", 0, -0.054, -0.124, 0.016, 0.001, 0.007);
  const tongue = egg(head, "#f28994", 0, -0.06, -0.13, 0.009, 0.003, 0.004);
  let jaw = 0,
    focus = 0,
    look = 0,
    attention = 0;
  egg(head, pink, 0, -0.027, -0.135, 0.014, 0.009, 0.007);
  for (const i of [-1, 1])
    egg(head, "#9c5354", i * 0.007, -0.029, -0.141, 0.002, 0.0016, 0.0015);
  const collar = put(body, new T.Group(), 0, 0.041, -0.166);
  collar.rotation.x = -0.63;
  cyl(collar, cow ? "#00948c" : "#e52663", 0, 0, 0, 0.096, 0.029);
  for (let j = 0; j < 28; j++)
    egg(
      collar,
      white,
      0.096 * Math.sin((j * Math.PI) / 14),
      0,
      0.096 * Math.cos((j * Math.PI) / 14),
      0.0035,
    );
  const medal = put(collar, new T.Group(), 0, -0.028, -0.096);
  medal.rotation.x = 0.63;
  egg(medal, "#dea341", 0, 0.005, 0, 0.014).material.metalness = 0.33;
  egg(medal, "#ffdb94", 0, -0.02, -0.008, 0.021, 0.021, 0.005);
  label(medal, cow ? "Rawing" : "Lopi", 0, -0.02, -0.014, 0.034).rotation.y =
    Math.PI;
  const toy = egg(head, "#8e8388", 0, -0.065, -0.14, 0.034, 0.025, 0.046);
  const support = [0, 0, 0, 0],
    strideAngle = [0, 0, 0, 0];
  let wet = 0,
    dilation = 0.48,
    balance = 0;
  let pitch = 0,
    nod = 0,
    yaw = 0;
  let groom = 0,
    friendly = 0,
    roll = 0,
    stretch = 0,
    stalk = 0,
    rub = 0,
    scratch = 0,
    tussle = 0,
    slept = false,
    awake = 0;
  let idle = 0,
    sniff = 0;
  let phase = 0,
    rest = 0,
    pace = 0,
    nap = 0,
    landing = 0,
    aloft = 0,
    lastAir = false;
  return {
    root,
    head,
    poseForPhoto(side: number) {
      head.rotation.set(0.34, 0, side * 0.085);
      head.position.y = 0.095;
      eyes.forEach((e) => (e.scale.y = 1));
    },
    greet(x: number, z: number) {
      const a =
        Math.atan2(root.position.x - x, root.position.z - z) - root.rotation.y;
      look = T.MathUtils.clamp(
        Math.atan2(Math.sin(a), Math.cos(a)),
        -0.69,
        0.69,
      );
      attention = 0.85;
    },
    animate(
      t: number,
      speed: number,
      dt: number,
      air: boolean,
      action: string,
      aim: boolean,
      turn = 0,
      climb = 0,
      floor?: (x: number, y: number, z: number) => number,
    ) {
      const smooth = 1 - Math.exp(-dt * 11);
      attention = Math.max(0, attention - dt);
      focus = T.MathUtils.damp(
        focus,
        attention > 0 && !air && !climb && !aim ? 1 : 0,
        7,
        dt,
      );
      jaw = T.MathUtils.damp(jaw, action === "Meong" ? 1 : 0, 14, dt);
      chin.position.y = -0.055 - 0.016 * jaw;
      mouth.visible = tongue.visible = jaw > 0.07;
      mouth.scale.y = 0.001 + 0.011 * jaw;
      mouth.position.y = -0.054 - 0.006 * jaw;
      tongue.position.y = -0.055 - 0.013 * jaw;
      idle = pace < 0.065 && !air && !aim && !action && !climb ? idle + dt : 0;
      const cycle = idle % 9;
      sniff +=
        (T.MathUtils.smoothstep(cycle, 2, 2.9) -
          T.MathUtils.smoothstep(cycle, 4.2, 5) -
          sniff) *
        smooth;
      const sleeping =
        (!other && !!d.sleep) || (action === "Tidur" && speed < 0.1);
      if (slept && !sleeping) awake = 1.9;
      slept = sleeping;
      awake = Math.max(0, awake - dt);
      const calm = !air && !climb && !aim && speed < 0.11 && !sleeping;
      const blend = (value: number, on: boolean) =>
        T.MathUtils.damp(value, +on, 8, dt);
      groom = blend(
        groom,
        calm &&
          (action === "Jilat" || (!action && idle % 21 > 8 && idle % 21 < 11)),
      );
      stalk = blend(stalk, action === "Intai" && !air && !climb);
      stretch = blend(stretch, calm && awake > 0.28);
      rub = blend(rub, calm && action === "Manja");
      scratch = blend(scratch, calm && action === "Garuk");
      tussle = blend(tussle, calm && action === "Gulat");
      roll = blend(roll, calm && action === "Guling");
      nap += (+sleeping - nap) * smooth;
      rest += (+(sleeping || aim) - rest) * smooth;
      friendly = blend(friendly, calm && action === "Jilat teman");
      const lick = (groom + friendly) * (0.5 + 0.5 * Math.cos(t * 10));
      if (groom + friendly > 0.1) {
        tongue.visible = true;
        tongue.scale.z = 0.004 + 0.014 * lick;
        tongue.position.y = -0.056 - 0.015 * lick;
      } else tongue.scale.z = 0.004;
      pace += (speed - pace) * smooth;
      if (lastAir && !air) landing = 1;
      lastAir = air;
      landing *= Math.exp(-dt * 12);
      aloft += (+air - aloft) * smooth;
      phase += Math.min(22, pace * 17.5) * dt * (1 - aloft * 0.82) * (1 - rest);
      const gait = T.MathUtils.smoothstep(pace, 0.88, 2);
      const motion = Math.min(1, pace) * (1 - aloft) * (1 - rest);
      hats.forEach(
        (h, i) =>
          (h.visible =
            !other &&
            profile.wear === ["Baret madu", "Tas mint", "Pita merah"][i]),
      );
      shirt.visible = !other && !cow && profile.pink;
      toy.visible = !other && d.mouse === 1;
      const soaking = !!root.userData.raining;
      wet = T.MathUtils.damp(wet, +soaking, soaking ? 0.68 : 0.083, dt);
      const dark = root.userData.darkness ?? 0.18;
      dilation = T.MathUtils.damp(
        dilation,
        T.MathUtils.clamp(
          dark + focus * 0.2 + motion * 0.08 + 0.06 * Math.sin(t * 0.83),
          0,
          1,
        ),
        3,
        dt,
      );
      pupils.forEach((p, i) => {
        p.scale.x = 0.004 + 0.015 * dilation;
        p.scale.y = 0.019 + 0.002 * dilation;
        sockets[i].scale.x = p.scale.x + 0.002;
      });
      balance = T.MathUtils.damp(balance, turn, 7, dt);
      const swing = Math.sin(phase) * motion * (1 - climb);
      hair[0].bend?.(
        0.072 * swing,
        0.135 * swing * gait + 0.16 * landing - 0.065 * aloft + 0.06 * sniff,
        0.078 * swing + 0.17 * balance,
      );
      hair.forEach((h) => h.finish(wet));
      limbs.forEach((m) => {
        m.color.setRGB(1 - 0.31 * wet, 0.92 - 0.26 * wet, 0.83 - 0.2 * wet);
        m.roughness = 0.91 - 0.5 * wet;
      });
      body.position.y =
        0.207 -
        0.104 * rest +
        0.003 * Math.sin(t * 3) +
        0.006 * Math.sin(phase * 2) * motion -
        0.029 * landing;
      const bound = Math.sin(phase) * gait * motion;
      body.rotation.x = pitch;
      head.rotation.x = nod;
      head.rotation.y = yaw;
      body.rotation.x +=
        ((air ? 0.13 : 0.068 * bound - 0.065 * landing) - body.rotation.x) *
        smooth;
      body.position.x = 0.007 * motion * Math.cos(phase) + 0.006 * turn;
      body.scale.z = 1 + 0.047 * bound + 0.04 * aloft - 0.026 * landing;
      body.rotation.y = 0.04 * Math.sin(phase) * motion;
      body.rotation.z = 0.026 * Math.cos(phase) * motion + turn * 0.115;
      head.position.y =
        0.095 -
        sniff * (0.046 + 0.005 * Math.sin(t * 14)) -
        0.083 * rest +
        0.004 * Math.cos(phase * 2) * pace;
      head.rotation.x +=
        ((nap > 0.01
          ? -0.22 * nap
          : action === "Gigit"
            ? -0.62 + 0.28 * Math.sin((d.morning ? d.minute : t) * 24)
            : action === "Makan" || action === "Minum"
              ? -0.75 + 0.15 * Math.sin(t * 17)
              : action === "Meong"
                ? 0.28
                : 0.04 * Math.sin(t * 2) - sniff * 0.64) -
          head.rotation.x) *
        smooth;
      head.rotation.y +=
        ((0.16 - 0.11 * motion) * Math.sin(t * 1.65) +
          0.34 * nap +
          0.29 * balance +
          focus * look -
          head.rotation.y) *
        smooth;
      pitch = body.rotation.x;
      nod = head.rotation.x;
      yaw = head.rotation.y;
      head.rotation.z = 0.045 * Math.cos(t * 1.92) + 0.18 * nap + 0.13 * focus;
      ears.forEach(
        (e, i) =>
          (e.rotation.z =
            (i ? -1 : 1) *
            (0.12 +
              0.036 * Math.sin(t * 3 + i) +
              0.32 * nap -
              0.12 * focus +
              0.22 * Math.exp(-((((t + i * 2.26) % 5.41) - 1.33) ** 2) * 105) +
              0.07 * gait)),
      );
      eyes.forEach(
        (e) =>
          (e.scale.y =
            0.018 +
            0.982 *
              (1 - nap) *
              (1 -
                0.27 * jaw -
                0.55 * focus * Math.exp(-(((attention - 0.21) / 0.13) ** 2))) *
              Math.min(1, Math.abs((t % 4) - 1.9) * 9)),
      );
      if (climb) {
        body.rotation.x *= 1 - climb;
        body.rotation.y *= 1 - climb;
        body.rotation.z *= 1 - climb;
        body.scale.z = T.MathUtils.lerp(body.scale.z, 1, climb);
        body.position.y = T.MathUtils.lerp(body.position.y, 0.207, climb);
        head.rotation.x = T.MathUtils.lerp(head.rotation.x, -0.42, climb);
      }
      const slopePitch = Math.atan2(
        (support[0] + support[2] - support[1] - support[3]) * 0.5,
        0.24,
      );
      const shoulderRoll = Math.atan2(
        (support[2] + support[3] - support[0] - support[1]) * 0.5,
        0.12,
      );
      const lean = (1 - rest) * (1 - aloft) * (1 - climb);
      body.rotation.z +=
        lean * T.MathUtils.clamp(shoulderRoll * 0.32, -0.105, 0.105);
      body.position.y +=
        lean *
        T.MathUtils.clamp(
          (support[0] + support[1] + support[2] + support[3]) * 0.15,
          -0.026,
          0.048,
        );
      head.rotation.x -= lean * 0.013 * slopePitch;
      legs.forEach((l, i) => {
        const stride =
            phase +
            T.MathUtils.lerp(
              [0, 3.95, Math.PI, 0.81][i],
              [0, 3.27, 0.97, 4.21][i],
              gait,
            ),
          back = i % 2;
        const lift = Math.max(0, Math.sin(stride)) ** 2;
        const extension =
          Math.min(0.81, pace * 0.65) * (1 - 0.18 * turn * (i < 2 ? -1 : 1));
        const plant =
          Math.sin(stride) < 0
            ? (Math.asin(Math.cos(stride)) * 2) / Math.PI
            : Math.cos(stride);
        const planted =
          action &&
          i === 0 &&
          ![
            "Tidur",
            "Jilat",
            "Gulat",
            "Guling",
            "Garuk",
            "Intai",
            "Manja",
            "Mainan",
          ].includes(action)
            ? 0.93
            : plant * extension;
        const bend = T.MathUtils.lerp(planted, back ? -0.67 : 0.72, aloft);
        const reach =
          (back ? -0.006 : 0.012) * Math.cos(stride) * motion * (1 - climb);
        l.position.z = (back ? 0.12 : -0.12) - reach;
        l.rotation.z =
          (i < 2 ? -1 : 1) *
          (0.04 * landing + 0.06 * lift * motion) *
          (1 - climb);

        // Keep the gait independent from the previous frame's IK correction.
        strideAngle[i] +=
          (bend * (1 - rest) + rest * (back ? 0.81 : 1.26) - strideAngle[i]) *
          (1 - Math.exp(-dt * 28));
        l.rotation.x = strideAngle[i];
        l.scale.set(
          (lopi ? 0.94 : 1) * (1 - 0.27 * rest),
          1 - 0.24 * rest - 0.15 * landing,
          (lopi ? 0.95 : 1) * (1 - 0.18 * rest),
        );
        paws[i].rotation.x =
          -0.43 * l.rotation.x -
          lift * Math.min(0.65, pace * 0.31) * (1 - rest) +
          rest * (back ? -1.95 : 0.29);
        let rise = 0;
        if (floor && !air && !climb && !aim && !action) {
          const a = root.rotation.y,
            s = Math.sin(a),
            c = Math.cos(a);
          const x = l.position.x * size,
            z = (l.position.z - 0.15 * Math.sin(l.rotation.x)) * size;
          const p = root.position;
          const diff =
            floor(p.x + x * c + z * s, p.y + 0.14, p.z + z * c - x * s) - p.y;
          if (Math.abs(diff) < 0.153)
            rise = T.MathUtils.clamp(diff / size, -0.077, 0.122);
        }
        support[i] += (rise - support[i]) * (1 - Math.exp(-dt * 20));
        l.position.y =
          support[i] -
          0.012 +
          lift * 0.031 * motion -
          0.107 * (1 - Math.cos(l.rotation.x)) * motion +
          rest * (back ? 0.026 : 0);
        // Solve hip and hock against the ground under each paw during stance.
        if (floor && !air && !aim && !climb && !action) {
          const offset = back ? Math.atan2(0.015, 0.092) : 0;
          const upper = Math.hypot(0.092, back ? 0.015 : 0),
            lower = Math.hypot(0.082, 0.011);
          const toe = Math.atan2(0.011, 0.082);
          const forward =
            upper * Math.sin(l.rotation.x + offset) +
            lower * Math.sin(l.rotation.x + paws[i].rotation.x + toe);
          const shoulder =
            body.position.y -
            body.rotation.x * l.position.z +
            body.rotation.z * l.position.x;
          const vertical =
            shoulder +
            l.position.y -
            support[i] -
            0.023 -
            lift * 0.031 * motion;
          const length = T.MathUtils.clamp(
            Math.hypot(forward, vertical),
            0.115,
            upper + lower - 0.0001,
          );
          const knee =
            (back ? 1 : -1) *
            Math.acos(
              T.MathUtils.clamp(
                (length * length - upper * upper - lower * lower) /
                  (2 * upper * lower),
                -1,
                1,
              ),
            );
          const hip =
            Math.atan2(forward, vertical) -
            Math.atan2(lower * Math.sin(knee), upper + lower * Math.cos(knee));
          const weight = lean * (1 - lift * motion) * 0.87;
          l.rotation.x = T.MathUtils.lerp(l.rotation.x, hip - offset, weight);
          paws[i].rotation.x = T.MathUtils.lerp(
            paws[i].rotation.x,
            knee + offset - toe,
            weight,
          );
        }
        if (climb) {
          // Alternate diagonal pairs. During stance the toes stay on a fixed rung.
          const travel = (root.position.y - 0.394) / 0.254;
          const step = Math.floor(travel),
            u = travel - step;
          const first = i === 0 || i === 3;
          const swing = T.MathUtils.smoothstep(
            u,
            first ? 0.02 : 0.36,
            first ? 0.64 : 0.98,
          );
          const lift = Math.sin(Math.PI * swing);
          const reach =
            (0.254 * (step + swing - travel) +
              (back ? -0.006 : 0.004) +
              (back ? -1 : 1) * 0.12 * (1 - size)) /
            size;
          const bend = Math.asin(T.MathUtils.clamp(reach / 0.176, -0.92, 0.92));
          l.rotation.x = T.MathUtils.lerp(l.rotation.x, bend, climb);
          paws[i].rotation.x *= 1 - climb;
          l.position.y = T.MathUtils.lerp(
            l.position.y,
            -0.012 + 0.056 * lift - 0.166 * (1 - Math.cos(bend)),
            climb,
          );
        }
      });
      // Blend from the locomotion pose each frame, without accumulating offsets.
      const sweep = Math.sin(7 * t);
      body.position.y -= 0.046 * stalk + 0.037 * stretch + 0.06 * roll;
      body.position.x += 0.035 * rub * Math.sin(t * 3) + 0.024 * tussle * sweep;
      body.rotation.x -= 0.23 * stretch + 0.08 * stalk;
      body.rotation.z +=
        roll * 2.86 + nap * 0.51 + 0.23 * rub + 0.25 * tussle * sweep;
      body.rotation.y += nap * 0.45;
      head.position.z = -0.178 - friendly * 0.035 + 0.012 * lick;
      head.rotation.y += nap * 0.65 + 0.25 * groom - 0.43 * rub;
      head.rotation.z += 0.28 * rub + 0.2 * groom * sweep;
      head.rotation.x -= 0.43 * groom + 0.19 * lick + 0.19 * stretch;
      head.position.y -= 0.022 * stalk;
      eyes.forEach((e) => (e.scale.y *= 1 - 0.54 * rub - 0.25 * groom));
      legs.forEach((leg, i) => {
        const front = i % 2 === 0;
        leg.scale.y *= 1 - 0.27 * stalk;
        leg.rotation.x +=
          roll * (front ? 0.71 : -0.76) + 0.24 * roll * Math.sin(4 * t + i);
        if (front) {
          const beat = Math.sin(t * 14 + i * 1.57);
          leg.rotation.x +=
            1.15 * stretch +
            scratch * (1.12 + 0.36 * beat) +
            tussle * (0.9 + 0.57 * beat);
          if (i === 0) {
            leg.rotation.x += groom * (1.86 + 0.52 * sweep);
            leg.rotation.z -= 0.27 * groom;
            paws[i].rotation.x += 0.54 * groom;
          }
        }
      });
      body.position.y *= size;
      body.scale.z *= size;
      wag(
        t,
        Math.min(1, rest + 0.72 * stalk + roll),
        pace,
        balance,
        wet,
        swing,
        other ? 0.6 : d.stats[3] / 100,
      );
    },
  };
}
