import { buildCity } from "./city";
import * as T from "three";

import { d, keys, profile, tone, mode, notify, earn } from "./day";
import { box, egg, cyl, put, label, kitten } from "./model";

export function newRide() {
  return {
    distance: 0,
    speed: 0,
    offset: 0,
    steering: 0,
    stars: 0,
    hit: 0,
    time: 0,
    done: false,
    flash: "",
    until: 0,
  };
}
export function goHome() {
  const r = d.mio;
  if (!r) return;
  d.mio = null;
  mode("play");
  notify(
    r.done
      ? "Melati • Sampai di Gedung Sate! +" + (5 + 2 * r.stars) + " koin"
      : "Melati • Kita pulang dulu, ya.",
  );
}
const circuit = new T.CatmullRomCurve3(
  [
    [0, 0],
    [0, -50],
    [17, -98],
    [3, -155],
    [24, -219],
    [11, -287],
    [20, -322],
    [20, -452],
    [29, -496],
    [61, -535],
    [61, -620],
  ].map(([x, z]) => new T.Vector3(x, 0, z)),
);
export const lengthM = Math.round(circuit.getLength());
const lanes = [0, 1.7, -1.6, 1.4, 0, -1.8, 1.6, -1.6, 0, 1.9, -1.5, 0];
const targets = lanes.map((x, i) => ({
  x,
  s: ((i + 0.5) * lengthM) / lanes.length,
}));
const cones = targets
  .slice(1, -1)
  .map(({ x, s }) => ({ s: s - 3, x: x > 0 ? -1 : 1 }));
function point(s: number, x = 0) {
  const u = T.MathUtils.clamp(s / lengthM, 0, 1);
  const pos = circuit.getPointAt(u),
    t = circuit.getTangentAt(u);
  pos.x -= x * t.z;
  pos.z += x * t.x;
  pos.y =
    6 *
      T.MathUtils.smootherstep(s, 307, 355) *
      (1 - T.MathUtils.smootherstep(s, 432, 479)) +
    2.6 *
      T.MathUtils.smootherstep(s, 140, 172) *
      (1 - T.MathUtils.smootherstep(s, 184, 217));
  return { pos, yaw: Math.atan2(-t.x, -t.z) };
}
export function advanceRide(dt: number) {
  const r = d.mio;
  if (!r || r.done) return;
  const held = (...codes: string[]) => codes.some((k) => keys.has(k));
  const throttle = held("KeyW", "ArrowUp", "gas"),
    brake = held("KeyS", "ArrowDown", "Space", "brake");
  const turn =
    +held("KeyD", "ArrowRight", "right") - +held("KeyA", "ArrowLeft", "left");
  r.time += dt;
  r.steering = T.MathUtils.damp(r.steering, turn, 9, dt);
  r.speed = T.MathUtils.clamp(
    r.speed + dt * (brake ? -10 : throttle ? 4.4 - r.speed * 0.28 : -2.2),
    0,
    11,
  );
  const before = r.distance;
  r.distance = Math.min(lengthM, r.distance + dt * r.speed);
  const side = r.offset + r.steering * Math.min(4, r.speed * 0.66) * dt;
  r.offset = T.MathUtils.clamp(side, -3.21, 3.21);
  if (Math.abs(side) > 3.21) r.speed = Math.max(0, r.speed - 7 * dt);
  const crossed = (o: { s: number; x: number }, width: number) =>
    before < o.s && r.distance >= o.s && Math.abs(o.x - r.offset) < width;
  for (const o of targets)
    if (crossed(o, 1)) {
      r.stars++;
      tone(740, 0.24, 1240);
      r.flash = "+1 bintang";
      r.until = r.time + 0.85;
    }
  for (const o of cones)
    if (crossed(o, 0.62)) {
      r.hit = o.s;
      r.speed *= 0.35;
      tone(155, 0.15, 70);
      r.flash = "Kerucut tersenggol";
      r.until = r.time + 1;
    }
  if (r.distance >= lengthM) {
    r.done = true;
    r.speed = 0;
    earn(5 + 2 * r.stars);
    keys.clear();
  }
}
export function roadView() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(68, 1, 0.025, 125);
  scene.background = new T.Color("#99d9fb");
  scene.fog = new T.Fog("#cce9ed", 19, 78);
  put(scene, new T.HemisphereLight(0xfff9ea, 0xffd7bb, 1.76));
  put(scene, new T.DirectionalLight(0xffedcc, 2.05), -20, 32, 14);
  const sky = put(
    scene,
    new T.Mesh(
      new T.SphereGeometry(102, 48, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        vertexShader:
          "varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec3 dir;
  void main(){
    vec3 ray=normalize(dir); float a=atan(ray.x,-ray.z);
    float ridge=.115+.031*sin(a*8.)+.014*cos(a*16.)+.007*sin(a*49.);
    float ridge2=.073+.019*cos(a*12.)+.006*sin(a*40.);
    vec3 sky=mix(vec3(.87,.94,.98),vec3(.24,.65,.93),smoothstep(.04,.54,ray.y));
    sky+=vec3(.13,.07,.02)*pow(max(0.,dot(ray,normalize(vec3(-.59,.41,-1.)))),12.);
    sky=mix(vec3(.60,.75,.80),sky,smoothstep(ridge-.002,ridge+.002,ray.y));
    sky=mix(vec3(.44,.65,.68),sky,smoothstep(ridge2-.002,ridge2+.002,ray.y));
    gl_FragColor=vec4(sky,1.);
  }`,
      }),
    ),
  );
  const scenery = put(scene, new T.Group());
  box(scenery, "#8aba66", 40, -0.18, -315, 330, 0.25, 820);
  function band(left: number, right: number, y: number, color: string) {
    const pts: number[] = [],
      ids: number[] = [];
    for (let i = 0; i <= 320; i++) {
      for (const x of [left, right]) {
        const { pos } = point((i * lengthM) / 320, x);
        pts.push(pos.x, y + pos.y, pos.z);
      }
      if (i) {
        const j = i * 2;
        ids.push(j - 2, j - 1, j, j, j - 1, j + 1);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
    g.setIndex(ids);
    g.computeVertexNormals();
    put(
      scene,
      new T.Mesh(g, new T.MeshStandardMaterial({ color, side: T.DoubleSide })),
    );
  }
  band(-4, 4, 0, "#505463");
  for (const side of [-1, 1]) {
    band(3.6 * side, 3.7 * side, 0.012, "#fff8e5");
    band(3.94 * side, 5.53 * side, 0.055, "#d6bba7");
  }
  function at(s: number, x: number) {
    const { pos, yaw } = point(s, x);
    const g = put(scenery, new T.Group(), pos.x, pos.y, pos.z);
    g.rotation.y = yaw;
    return g;
  }
  for (let i = 1; i < lengthM - 1; i += 5) {
    const paint = box(at(i, 0), "#ffe4a5", 0, 0.022, 0, 0.095, 0.012, 2);
    paint.rotation.x = Math.atan((point(i + 1).pos.y - point(i - 1).pos.y) / 2);
  }
  buildCity(scene, at, lengthM);
  // Share geometry for rows of shops and trees without cloning thousands of meshes.
  scenery.updateMatrixWorld(true);
  const groups = new Map<string, T.Mesh[]>();
  scenery.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const key = o.material.uuid + o.geometry.uuid;
    const list = groups.get(key) ?? [];
    list.push(o);
    groups.set(key, list);
  });
  for (const list of groups.values()) {
    const first = list[0];
    if (list.length === 1) {
      scene.attach(first);
      continue;
    }
    const batch = put(
      scene,
      new T.InstancedMesh(first.geometry, first.material, list.length),
    );
    list.forEach((o, i) => batch.setMatrixAt(i, o.matrixWorld));
    batch.computeBoundingSphere();
  }
  scene.remove(scenery);
  const star = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      rad = i % 2 ? 0.24 : 0.5;
    star[i ? "lineTo" : "moveTo"](Math.sin(a) * rad, Math.cos(a) * rad);
  }
  star.closePath();
  const geo = new T.ExtrudeGeometry(star, {
    depth: 0.09,
    bevelSize: 0.045,
    bevelThickness: 0.033,
    bevelSegments: 2,
  });
  const gold = new T.MeshStandardMaterial({
    color: "#ffca2b",
    emissive: "#a75806",
  });
  const stars = targets.map((o) => {
    const { pos } = point(o.s, o.x);
    return put(scene, new T.Mesh(geo, gold), pos.x, 1, pos.z);
  });
  const obstacles = cones.map((o) => {
    const { pos } = point(o.s, o.x),
      g = put(scene, new T.Group(), pos.x, pos.y, pos.z);
    box(g, "#482f3b", 0, 0.04, 0, 0.55, 0.08, 0.55, 0.02);
    put(
      g,
      new T.Mesh(
        new T.ConeGeometry(0.26, 0.81, 18),
        new T.MeshStandardMaterial({ color: "#ff6027" }),
      ),
      0,
      0.46,
      0,
    );
    cyl(g, "#fff9da", 0, 0.44, 0, 0.154, 0.122);
    return g;
  });
  const bike = put(scene, new T.Group()),
    bar = put(bike, new T.Group(), 0, 1.08, -0.59);
  const pink = "#d12454",
    ink = "#252237",
    chrome = "#a7b6c8";
  egg(bar, pink, 0, -0.042, 0, 0.36, 0.135, 0.145);
  egg(bar, ink, 0, 0.009, 0.052, 0.203, 0.117, 0.085);
  const dial = cyl(bar, "#fff5d8", 0, 0.065, 0.12, 0.077, 0.017);
  dial.rotation.x = 1.05;
  const gauge = put(bar, new T.Group(), 0, 0.071, 0.13);
  gauge.rotation.x = -0.52;
  for (let i = 0; i <= 10; i++) {
    const a = (i - 5) * 0.42;
    box(
      gauge,
      ink,
      Math.sin(a) * 0.064,
      Math.cos(a) * 0.064,
      0.004,
      0.004,
      0.014,
      0.005,
    ).rotation.z = -a;
  }
  const needle = put(gauge, new T.Group());
  box(needle, pink, 0, 0.028, 0.011, 0.006, 0.068, 0.007);
  const mark = label(bar, "Mio", -0.133, 0.036, 0.12, 0.075, ink, "#fff5e6");
  mark.rotation.x = -0.51;
  egg(gauge, ink, 0, 0, 0.014, 0.009);
  const arrow = box(bar, "#83dccc", 0.125, 0.042, 0.119, 0.039, 0.011, 0.008);
  const arrowL = box(bar, "#83dccc", -0.125, 0.072, 0.11, 0.039, 0.011, 0.008);
  function link(
    g: T.Group,
    a: T.Vector3,
    b: T.Vector3,
    r: number,
    color: string,
  ) {
    const m = cyl(
      g,
      color,
      (a.x + b.x) / 2,
      (a.y + b.y) / 2,
      (a.z + b.z) / 2,
      r,
      a.distanceTo(b),
    );
    m.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      b.clone().sub(a).normalize(),
    );
  }
  for (const i of [-1, 1]) {
    link(
      bar,
      new T.Vector3(0.22 * i, 0, 0),
      new T.Vector3(0.46 * i, 0.015, 0.054),
      0.033,
      ink,
    );
    link(
      bar,
      new T.Vector3(0.27 * i, 0.02, 0),
      new T.Vector3(0.45 * i, 0.24, -0.075),
      0.011,
      chrome,
    );
    egg(bar, ink, 0.457 * i, 0.248, -0.079, 0.122, 0.075, 0.025);
    egg(bar, "#93cbe1", 0.457 * i, 0.248, -0.064, 0.11, 0.064, 0.016);
    link(
      bar,
      new T.Vector3(0.5 * i, -0.23, 0.4),
      new T.Vector3(0.377 * i, -0.06, 0.139),
      0.058,
      "#f7cab1",
    );
    link(
      bar,
      new T.Vector3(0.49 * i, -0.219, 0.386),
      new T.Vector3(0.409 * i, -0.137, 0.227),
      0.068,
      "#dc7990",
    );
    egg(bar, "#f8ba9c", 0.379 * i, 0.018, 0.092, 0.069, 0.049, 0.09);
    for (let j = 0; j < 4; j++)
      egg(
        bar,
        "#ffc5a5",
        (0.332 + j * 0.031) * i,
        0.047,
        0.02,
        0.016,
        0.02,
        0.045,
      );
    egg(bar, "#f4ad94", 0.33 * i, 0.014, 0.099, 0.024, 0.029, 0.051);
  }
  const carrier = put(bike, new T.Group(), 0, 1.017, -0.969);
  box(carrier, "#925048", 0, -0.052, 0, 0.52, 0.12, 0.64, 0.045);
  for (let i = 0; i < 4; i++) {
    const y = 0.028 + i * 0.039;
    box(carrier, "#ebaa67", 0, y, 0.3, 0.51, 0.035, 0.035, 0.01);
    for (const side of [-1, 1])
      box(carrier, "#c88244", 0.24 * side, y, 0, 0.034, 0.035, 0.61, 0.009);
  }
  const lopi = kitten(carrier, false, true, true);
  lopi.root.scale.setScalar(0.88);
  lopi.root.position.z = 0.04;
  let last: typeof d.mio = null;
  return {
    render(gl: T.WebGLRenderer, dt: number) {
      const r = d.mio;
      if (!r) return;
      if (r !== last) {
        obstacles.forEach((g) => (g.rotation.z = 0));
        last = r;
      }
      const { pos, yaw } = point(r.distance, r.offset);
      bike.position.copy(pos);
      bike.rotation.set(0, yaw - r.steering * 0.075, 0);
      arrow.visible = r.steering > 0.17 && r.time % 0.5 < 0.3;
      arrowL.visible = r.steering < -0.17 && r.time % 0.5 < 0.3;
      bar.rotation.y = -r.steering * 0.17;
      needle.rotation.z = 2.1 - r.speed * 0.382;
      carrier.rotation.z = r.steering * 0.048;
      lopi.animate(
        r.time,
        0,
        dt,
        false,
        r.until > r.time ? "Meong" : "",
        false,
      );
      stars.forEach((o, i) => {
        o.visible = targets[i].s > r.distance;
        o.rotation.y = r.time * 2;
        o.position.y =
          point(targets[i].s).pos.y + 1 + 0.11 * Math.sin(3 * r.time + i);
      });
      obstacles.forEach((o, i) => {
        if (cones[i].s === r.hit)
          o.rotation.z = T.MathUtils.damp(o.rotation.z, 1.36, 10, dt);
      });
      const aspect = gl.domElement.width / gl.domElement.height;
      camera.aspect = aspect;
      camera.fov = aspect < 1 ? 88 : 69;
      camera.updateProjectionMatrix();
      const lean = profile.steady ? 0 : r.steering * r.speed * 0.006;
      camera.position
        .set(
          lean,
          1.556 + (profile.steady ? 0 : 0.004 * Math.sin(r.distance * 3)),
          aspect < 1 ? 0.25 : 0.015,
        )
        .applyQuaternion(bike.quaternion)
        .add(pos);
      const tilt = Math.atan((point(r.distance + 2).pos.y - pos.y) / 2);
      const arrival = T.MathUtils.smootherstep(
        r.distance,
        lengthM - 48,
        lengthM,
      );
      camera.rotation.set(
        -0.222 + tilt + 0.3 * arrival,
        bike.rotation.y,
        -lean,
        "YXZ",
      );
      sky.position.copy(camera.position);
      gl.render(scene, camera);
    },
    dispose() {
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          if (o instanceof T.InstancedMesh) o.dispose();
          o.geometry.dispose();
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
    },
  };
}
