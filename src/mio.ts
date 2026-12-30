import { streetLife, fork, red, signals, trafficAt, vehicles } from "./streets";
import { group, skin, names, cityPeers, sendCity } from "./party";
import { pavement, streetscape } from "./streetLight";
import { lens } from "./lens";
import { contact } from "./surfaces";
import { buildCity } from "./city";
import * as T from "three";

import { d, keys, profile, tone, mode, notify, earn } from "./day";
import { box, egg, cyl, put, label, kitten } from "./model";

export function newRide(walk = false) {
  return {
    walk,
    map: false,
    clock: group.getState().slot >= 0 ? (Date.now() / 1000) % 84 : 0,
    old: false,
    heading: 0,
    vertical: 0,
    height: 0,
    turn: 0,
    collected: 0,
    bounce:0,
    distance: 0,
    speed: 0,
    offset: walk ? -4.65 : 0,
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
  if(group.getState().slot<0)d.t+=r.time;
  d.mio = null;
  sendCity();
  mode("play");
  notify(
    r.done
      ? "Melati • Sampai di tujuan! +" + (5 + 2 * r.stars) + " koin"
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
function point(s: number, x = 0, old = false): { pos: T.Vector3; yaw: number } {
  if (old && s > fork) {
    const start = point(fork);
    const dist = s - fork,
      angle = Math.min(Math.PI / 2, dist / 6);
    const yaw = start.yaw - angle;
    const pos = new T.Vector3(
      6 * (1 - Math.cos(angle)) +
        Math.max(0, dist - 3 * Math.PI) +
        x * Math.cos(angle),
      0,
      -6 * Math.sin(angle) + x * Math.sin(angle),
    )
      .applyAxisAngle(new T.Vector3(0, 1, 0), start.yaw)
      .add(start.pos);
    return { pos, yaw };
  }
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
export function changeTravel() {
  const r = d.mio;
  if (!r) return;
  r.walk = !r.walk;
  r.speed = r.heading = r.steering = r.height = r.vertical = r.turn = 0;
  r.offset = r.walk ? -4.65 : 0;
  keys.clear();
}
export function advanceRide(dt: number) {
  const r = d.mio;
  if (!r || r.done) return;
  const held = (...codes: string[]) => codes.some((k) => keys.has(k));
  const throttle = held("KeyW", "ArrowUp", "gas"),
    brake = held("KeyS", "ArrowDown", "brake")||(!r.walk&&held('Space'));
  const turn =
    +held("KeyD", "ArrowRight", "right") - +held("KeyA", "ArrowLeft", "left");
  r.time += dt;
  if(group.getState().slot>=0) r.clock=(Date.now()/1000)%84-r.time;
  if (keys.delete("KeyE")) {
    changeTravel();
    return;
  }
  if (keys.delete("KeyQ") && r.distance < fork) r.old = !r.old;
  const before = r.distance,
    prior = r.offset;
  if (r.walk) {
    const forward =
        (+throttle - +brake) * Math.cos(r.turn) + turn * Math.sin(r.turn),
      right = turn * Math.cos(r.turn) - (+throttle - +brake) * Math.sin(r.turn),
      n = Math.hypot(right, forward);
    const pace = held("ShiftLeft", "ShiftRight", "sprint") ? 5.8 : 3.12;
    r.speed = T.MathUtils.damp(r.speed, n ? pace : 0, 16, dt);
    if (n) {
      r.heading = Math.atan2(-right, forward);
      r.offset = T.MathUtils.clamp(
        r.offset + (right * r.speed * dt) / n,
        -5.02,
        5.02,
      );
      r.distance = T.MathUtils.clamp(
        r.distance + (forward * r.speed * dt) / n,
        0,
        lengthM,
      );
    }
    if (keys.delete("JumpTap") || keys.delete("jump")) {
      if (!r.height) r.vertical = 4;
    }
    r.vertical -= 12 * dt;
    r.height = Math.max(0, r.height + r.vertical * dt);
    if (!r.height) r.vertical = 0;
    if (keys.delete("KeyF")) {
      tone(425, 0.36, 790);
      r.flash = "Miaaaw!";
      r.until = r.time + 0.85;
    }
    for (const s of [58, 103, 128, 236, 268, 298, 515]) {
      if (r.old && s > fork) continue;
      if (
        Math.abs(s - r.distance) < 2.15 &&
        r.offset * (s % 2 ? 1 : -1) > 4.85
      ) {
        r.offset = prior;
        if (Math.abs(prior) > 4.85) r.distance = before;
      }
    }
  } else {
    r.steering = T.MathUtils.damp(r.steering, turn, 9, dt);
    r.speed = T.MathUtils.clamp(
      r.speed + dt * (brake ? -10 : throttle ? 4.4 - r.speed * 0.28 : -2.2),
      0,
      11,
    );

    r.distance = Math.min(lengthM, r.distance + dt * r.speed);
    const side = r.offset + r.steering * Math.min(4, r.speed * 0.66) * dt;
    r.offset = T.MathUtils.clamp(side, -3.21, 3.21);
    if (Math.abs(side) > 3.21) r.speed = Math.max(0, r.speed - 7 * dt);
    for (const s of signals)
      if (
        red(s, r.clock + r.time) &&
        before < s - 1.6 &&
        r.distance >= s - 1.6
      ) {
        r.distance = s - 1.601;
        r.speed = 0;
        r.flash = "Lampu merah · tunggu hijau";
        r.until = r.time + 0.45;
      }
  }
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    if (
      Math.abs(trafficAt(i, r.clock + r.time) - r.distance) <
        (v.kind === 2 ? 1.3 : 2.25) &&
      Math.abs(v.lane - r.offset) < (v.kind === 2 ? 0.57 : 1.08)
    ) {
      r.speed = 0;
      r.distance = before;
      const direction=Math.sign(prior-v.lane)||1;
      const margin=v.kind===2?.6:1.11;
      r.offset=v.lane+direction*margin;
      r.bounce=direction*.19;
      r.flash = "Awas kendaraan!";
      r.until = r.time + 1;
    }
  }
  r.bounce*=Math.exp(-dt*8);
  const crossed = (o: { s: number; x: number }, width: number) =>
    before < o.s && r.distance >= o.s && Math.abs(o.x - r.offset) < width;
  for (const [index, o] of targets.entries())
    if (
      !(r.collected & (1 << index)) &&
      (crossed(o, 1) ||
        (r.walk &&
          Math.abs(o.s - r.distance) < 0.66 &&
          Math.abs(o.x - r.offset) < 1))
    ) {
      r.collected |= 1 << index;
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
function companionBike(scene: T.Scene) {
  const g = put(scene, new T.Group());
  for (const z of [0, 0.99]) {
    cyl(g, "#322638", 0, 0.23, z, 0.23, 0.135).rotation.z = Math.PI / 2;
    cyl(g, "#d4cfcc", 0, 0.23, z, 0.13, 0.15).rotation.z = Math.PI / 2;
  }
  box(g, "#16191f", 0, 0.46, 0.5, 0.46, 0.34, 1.27, 0.1);
  box(g, "#26213a", 0, 0.69, 0.77, 0.46, 0.16, 0.78, 0.07);
  box(g, "#16191f", 0, 0.66, 0.11, 0.41, 0.62, 0.29, 0.09);
  egg(g, "#fff3b7", 0, 0.79, -0.025, 0.15, 0.089, 0.04);
  egg(g, "#efa794", 0, 1.12, 0.72, 0.225, 0.46, 0.19);
  egg(g, "#5d3642", 0, 1.72, 0.64, 0.224, 0.265, 0.227);
  egg(g, "#ffd4b9", 0, 1.68, 0.53, 0.167, 0.18, 0.162);
  box(g, "#c18e55", 0, 0.93, 0, 0.47, 0.21, 0.56, 0.024);
  return g;
}
export function roadView() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(68, 1, 0.025, 125);
  scene.background = new T.Color("#99d9fb");
  scene.fog = new T.Fog("#cce9ed", 19, 78);
  const fill = put(scene, new T.HemisphereLight(0xfff9ea, 0xffd7bb, 1.76));
  const sun = put(scene, new T.DirectionalLight(0xffedcc, 2.05), -20, 32, 14);
  const sky = put(
    scene,
    new T.Mesh(
      new T.SphereGeometry(102, 48, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        vertexShader:
          "varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `varying vec3 dir; uniform float solar,clock;
  void main(){
    vec3 ray=normalize(dir); float a=atan(ray.x,-ray.z);
    float ridge=.115+.031*sin(a*8.)+.014*cos(a*16.)+.007*sin(a*49.);
    float ridge2=.073+.019*cos(a*12.)+.006*sin(a*40.);
    vec3 sky=mix(vec3(.87,.94,.98),vec3(.24,.65,.93),smoothstep(.04,.54,ray.y));
    sky+=vec3(.13,.07,.02)*pow(max(0.,dot(ray,normalize(vec3(-.59,.41,-1.)))),12.);
    sky=mix(vec3(.60,.75,.80),sky,smoothstep(ridge-.002,ridge+.002,ray.y));
    sky=mix(vec3(.44,.65,.68),sky,smoothstep(ridge2-.002,ridge2+.002,ray.y));
    vec2 p=ray.xz/max(.06,ray.y);
    float clouds=smoothstep(.6,1.8,sin(p.x*3.+clock*.07)+cos(p.y*2.+sin(p.x*4.))+.41*sin(p.y*7.-clock*.09))*smoothstep(.11,.48,ray.y);
    sky=mix(sky,vec3(1.,.95,.87),.65*clouds);
    sky=mix(vec3(.024,.047,.14)+sky*.15,sky,solar);
    gl_FragColor=vec4(pow(sky,vec3(2.2)),1.);
    #include <colorspace_fragment>
  }`,
      }),
    ),
  );
  const scenery = put(scene, new T.Group());
  box(scenery, "#8aba66", 40, -0.18, -315, 330, 0.25, 820);
  function band(
    left: number,
    right: number,
    y: number,
    color: string,
    old = false,
  ) {
    const pts: number[] = [],
      ids: number[] = [];
    for (let i = 0; i <= 320; i++) {
      for (const x of [left, right]) {
        const { pos } = point(
          old ? fork + ((lengthM - fork) * i) / 320 : (i * lengthM) / 320,
          x,
          old,
        );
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
      new T.Mesh(
        g,
        color === "#fff8e5"
          ? new T.MeshStandardMaterial({ color, side: T.DoubleSide })
          : pavement(g, color === "#d6bba7", old ? lengthM - fork : lengthM),
      ),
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
  band(-4, 4, 0.009, "#505463", true);
  for (const i of [-1, 1]) band(3.94 * i, 5.53 * i, 0.058, "#d6bba7", true);
  for (let s = fork + 8; s < lengthM; s += 5) {
    const { pos, yaw } = point(s, 0, true);
    box(scenery, "#ffe4a5", pos.x, 0.027, pos.z, 0.095, 0.012, 2).rotation.y =
      yaw;
  }
  box(scenery, "#505463", 0, -0.05, 4, 8, 0.1, 8);
  for (const i of [-1, 1])
    box(scenery, "#d6bba7", i * 4.735, 0.01, 4, 1.59, 0.09, 8);
  buildCity(scene, at, lengthM);
  const traffic = streetLife(scene, point, lengthM, scenery);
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
  const black = "#16191f",
    ink = "#0a0d14",
    chrome = "#a7b6c8";
  const fairing = egg(bar, black, 0, -0.042, 0, 0.36, 0.135, 0.145);
  fairing.material = fairing.material.clone();
  fairing.material.metalness = 0.32;
  fairing.material.roughness = 0.25;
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
  box(needle, "#f7364c", 0, 0.028, 0.011, 0.006, 0.068, 0.007);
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
  const rear = new T.PerspectiveCamera(54, 2.6, 0.1, 90);
  const reflection = new T.WebGLRenderTarget(320, 128);
  let lastMirror = -1;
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
    const mirror = put(
      bar,
      new T.Mesh(
        new T.CircleGeometry(1, 36),
        new T.MeshBasicMaterial({ map: reflection.texture }),
      ),
      0.457 * i,
      0.248,
      -0.051,
    );
    mirror.scale.set(0.11, 0.064, 1);
    const uv = mirror.geometry.attributes.uv;
    for (let j = 0; j < uv.count; j++)
      uv.setX(j, (i < 0 ? 1 : 0.54) - uv.getX(j) * 0.54);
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
  const me = group.getState().slot;
  const cow = me >= 0 && skin(me) % 2 === 1;
  const lopi = kitten(carrier, cow, true, !cow);
  const walker = kitten(scene, cow, true, !cow);
  const mates = new Map<
    number,
    { cat: ReturnType<typeof kitten>; tag: T.Mesh; scooter: T.Group }
  >();
  const groundShadow = contact(scene, 0, 0, 0, 0.57, 0.92, 0.53);
  lopi.root.scale.setScalar(0.88);
  lopi.root.position.z = 0.04;
  const lighting = streetscape(scene, sun, fill),
    optics = lens(),
    focus = new T.Object3D();
  sky.material.uniforms = { solar: lighting.daylight, clock: lighting.elapsed };
  lighting.puddle.position.copy(point(23, -2.55).pos);
  lighting.puddle.position.y += 0.023;
  let last: typeof d.mio = null;
  return {
    render(gl: T.WebGLRenderer, dt: number) {
      const r = d.mio;
      if (!r) return;
      if (r !== last) {
        obstacles.forEach((g) => (g.rotation.z = 0));
        last = r;
      }
      const { pos, yaw } = point(r.distance, r.offset, r.old);
      lighting.update(pos, yaw, r.distance, r.time);
      traffic(r.clock + r.time, r.distance, r.old);
      sendCity();
      bike.visible = !r.walk;
      walker.root.visible = groundShadow.visible = r.walk;
      const stepHeight = Math.abs(r.offset) > 3.92 ? 0.075 : 0.023;
      if (r.walk) {
        walker.root.position.copy(pos);
        walker.root.position.y += stepHeight + r.height;
        groundShadow.position.copy(pos);
        groundShadow.position.y += stepHeight - 0.006;
        const turn = yaw + r.heading - walker.root.rotation.y;
        walker.root.rotation.y +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 16));
        groundShadow.rotation.set(
          -Math.PI / 2,
          walker.root.rotation.y,
          0,
          "YXZ",
        );
        walker.animate(
          r.time,
          r.speed * 0.53,
          dt,
          !!r.height,
          r.time < r.until && r.flash.startsWith("Mia") ? "Meong" : "",
          false,
        );
      }
      for (const [i, v] of cityPeers) {
        if (!mates.has(i))
          mates.set(i, {
            cat: kitten(scene, skin(i) % 2 === 1, true),
            scooter: companionBike(scene),
            tag: label(scene, names[i], 0, 0, 0, 1),
          });
      }
      for (const [i, { cat, tag, scooter }] of mates) {
        const v = cityPeers.get(i);
        cat.root.visible = tag.visible =
          !!v &&
          performance.now() - v.at < 2400 &&
          (v.old === r.old || Math.max(v.s, r.distance) < fork);
        scooter.visible = cat.root.visible && !!v && !v.walk;
        if (!v || !cat.root.visible) continue;
        const p = point(v.s, v.x, v.old);
        p.pos.y += v.h + (Math.abs(v.x) > 3.92 ? 0.08 : 0.02);
        if (!v.walk) p.pos.y += 1;
        cat.root.position.lerp(
          p.pos,
          cat.root.position.distanceTo(p.pos) > 3 ? 1 : 1 - Math.exp(-dt * 14),
        );
        cat.root.rotation.y = p.yaw + v.a;
        scooter.position.copy(cat.root.position);
        scooter.position.y -= 1;
        scooter.rotation.y = p.yaw;
        cat.animate(r.time, v.walk ? v.v * 0.48 : 0, dt, v.h > 0, "", false);
        tag.position.copy(cat.root.position);
        tag.position.y += 0.65;
        tag.quaternion.copy(camera.quaternion);
      }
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
        o.visible = !(r.collected & (1 << i));
        o.position.copy(point(targets[i].s, targets[i].x, r.old).pos);
        o.rotation.y = r.time * 2;
        o.position.y =
          point(targets[i].s, 0, r.old).pos.y +
          1 +
          0.11 * Math.sin(3 * r.time + i);
      });
      obstacles.forEach((o, i) => {
        o.position.copy(point(cones[i].s, cones[i].x, r.old).pos);
        if (cones[i].s === r.hit)
          o.rotation.z = T.MathUtils.damp(o.rotation.z, 1.36, 10, dt);
      });
      const aspect = gl.domElement.width / gl.domElement.height;
      camera.aspect = aspect;
      camera.fov = T.MathUtils.clamp(
        profile.fov + (aspect < 1 ? 34 : 15),
        54,
        99,
      );
      camera.updateProjectionMatrix();
      const lean = profile.steady ? 0 : r.steering * r.speed * 0.006+r.bounce*.35;
      camera.position
        .set(
          lean,
          1.556 + (profile.steady ? 0 : 0.004 * Math.sin(r.distance * 3)),
          aspect < 1 ? 0.25 : 0.015,
        )
        .applyQuaternion(bike.quaternion)
        .add(pos);
      const tilt = Math.atan(
        (point(r.distance + 2, 0, r.old).pos.y - pos.y) / 2,
      );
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
      if (r.walk) {
        const rot = yaw + r.turn;
        camera.position
          .set(0, 1.01 + stepHeight + r.height * 0.42, 1.95)
          .applyAxisAngle(new T.Vector3(0, 1, 0), rot)
          .add(pos);
        camera.rotation.set(-0.28 + tilt + 0.39 * arrival, rot, 0, "YXZ");
      } else if (r.time - lastMirror > 0.11 || lastMirror > r.time) {
        lastMirror = r.time;
        bike.visible = false;
        rear.position.copy(pos);
        rear.position.y += 1.31;
        rear.rotation.set(-0.09, yaw + Math.PI, 0, "YXZ");
        const previous = gl.getRenderTarget();
        const water = lighting.puddle.visible;
        lighting.puddle.visible = false;
        gl.setRenderTarget(reflection);
        gl.render(scene, rear);
        gl.setRenderTarget(previous);
        lighting.puddle.visible = water;
        bike.visible = true;
      }
      sky.position.copy(camera.position);
      focus.position
        .set(0, 0, -(r.walk ? 3 : 11))
        .applyQuaternion(camera.quaternion)
        .add(camera.position);
      optics.render(gl, scene, camera, focus, dt, !r.done && r.speed < 1, true);
    },
    dispose() {
      lighting.dispose();
      optics.dispose();
      reflection.dispose();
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
