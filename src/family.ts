import { group, photoRound } from "./party";
import { dailyRoute, roaming } from "./events";
import { patrol } from "./adventures";
import { breath } from "./morning";
import { roostMotion } from "./orchard";
import * as T from "three";
import { box, egg, kitten, mesh, put, label } from "./model";
import { net, catName, visualPose } from "./online";
import { d } from "./day";
import { contact } from "./surfaces";

export function family(scene: T.Scene, ball: T.Mesh) {
  const raw = kitten(
      scene,
      net.active ? !net.iwing : d.free || d.day !== 10,
      true,
    ),
    shadow = contact(scene, 0, 0.035, 0, 0.47, 0.83, 0.58);
  raw.root.scale.setScalar(net.active || (!d.free && d.day === 10) ? 1 : 1.13);
  const tag = label(
    scene,
    net.active
      ? catName(1 - net.slot)
      : !d.free && d.day === 10
        ? "Lopi"
        : "Iwing",
    0,
    0,
    0,
    0.34,
    "#165f5b",
    "#ffffff",
  );
  const owner = woman(scene),
    shade = contact(scene, 1.97, 0.005, 3.2, 0.94, 0.55);
  const rest = new T.Vector3(0.23, 0.032, 1.21);
  let heading = 1.96;
  function position() {
    if (net.active)
      return new T.Vector3(net.remote.x, net.remote.y, net.remote.z);
    if (!d.free && !d.morning) {
      const elapsed = d.t - d.storyAt;
      if (d.saga === 10 || d.saga === 11) return new T.Vector3(5.78, 0, 46.48);
      if (d.saga === 3) return new T.Vector3(0.87, 0, 1.58);
      if (d.day === 8) {
        const f =
          d.chapter === 4 ? T.MathUtils.smootherstep(elapsed, 0.38, 1.3) : 0;
        return new T.Vector3(
          6.03 + 1.52 * f,
          0.74 * (1 - f) + 0.28 * Math.sin(f * Math.PI),
          9.34 + 0.39 * f,
        );
      }
      if (d.day === 10) return new T.Vector3(3.34, 3.154, 21.35);
      if (d.day === 4) {
        if (d.chapter >= 3) {
          const f =
            d.chapter === 4 ? 1 : T.MathUtils.smootherstep(elapsed, 0, 3);
          return new T.Vector3(1.97 - 1.74 * f, 0.032, 3.06 - 1.85 * f);
        }
        const u = d.chapter === 2 ? T.MathUtils.smootherstep(elapsed, 0, 4) : 0;
        return new T.Vector3(1.97, 0.026, 6.3 - 3.24 * u);
      }
    }
    const age = d.t - d.reactionAt;
    if (age >= 5.8) return rest.clone();
    const route =
      d.reaction === "Usil"
        ? [
            [0.23, 1.21],
            [0.85, 0.84],
            [1.6, 1.05],
            [1.53, 1.32],
            [1.46, 1.25],
            [0.86, 0.89],
            [0.23, 1.21],
          ]
        : [
            [0.23, 1.21],
            [0.7, 1.57],
            [1.25, 1.66],
            [1.43, 1.07],
            [0.92, 0.82],
            [0.45, 0.94],
            [0.23, 1.21],
          ];
    const f = T.MathUtils.clamp(age / 5.8, 0, 1) * 6,
      i = Math.min(5, Math.floor(f)),
      k = T.MathUtils.smootherstep(f - i, 0, 1);
    return new T.Vector3(
      T.MathUtils.lerp(route[i][0], route[i + 1][0], k),
      0.032,
      T.MathUtils.lerp(route[i][1], route[i + 1][1], k),
    );
  }
  const routine = dailyRoute(group.getState().slot < 0);
  function renderOwner(dt: number) {
    const role = net.active ? net.game : -1;
    const photo = photoRound();
    const round = group.getState().round;
    if (round?.phase === "play" && round.mode === "quiet") {
      owner.root.visible = true;
      shade.visible = false;
      owner.sleep(d.t);
      return;
    }
    if (round?.phase === "play" && round.mode === "statue") {
      owner.root.visible = shade.visible = true;
      owner.root.position.set(1.97, 0.032, 17.54);
      owner.root.rotation.y = T.MathUtils.damp(
        owner.root.rotation.y,
        round.alarm ? 0 : Math.PI,
        14,
        dt,
      );
      owner.wave(round.alarm ? 2 : 0, 0);
    } else if (photo) {
      const k = T.MathUtils.smootherstep(photo.arrival, 0, 2600);
      owner.root.visible = shade.visible = true;
      owner.root.position.set(
        T.MathUtils.lerp(photo.people[0][0], 1.64, k),
        0.032,
        T.MathUtils.lerp(photo.people[0][2], 6.54, k),
      );
      owner.root.rotation.y = -2.01 - 1.13 * k;
      owner.wave(
        k === 1 ? 2.2 : photo.calls[0] >= 0 ? 1.3 : 0,
        k * 0.7,
        Math.sin(k * Math.PI),
        photo.phase === "done",
      );
    } else if (role === 25 && net.match.extra.stage === 2) {
      owner.root.visible = shade.visible = true;
      const e = net.match.extra,
        arrival = T.MathUtils.smootherstep(d.t - e.wrapped, 0, 2.35);
      owner.root.position.set(1.97 + arrival * 0.77, 0, 4.8 - 1.43 * arrival);
      owner.root.rotation.y = arrival * 0.91;
      owner.wave(e.celebration < 0 ? 0 : d.t - e.celebration, arrival);
    } else if (!net.active && !d.free && d.t >= 450) {
      owner.root.visible = shade.visible = true;
      owner.root.position.set(2.55, 0, 3.17);
      owner.root.rotation.y = 0.78;
      owner.wave(d.t, 0);
    } else if (roaming()) {
      const a = routine(dt);
      owner.root.visible = a.act !== "Bekerja";
      shade.visible = owner.root.visible && a.act !== "Tidur";
      if (a.act === "Tidur") {
        owner.sleep(d.t);
        return;
      }
      owner.stand();
      owner.root.position.set(a.x, a.y, a.z);
      owner.root.rotation.y = a.heading;
      owner.wave(a.pet ? d.t : 0, a.phase / 2.24, a.stride);
      owner.chore(a.pet ? "" : a.act, d.t);
    } else if (role === 14 || role === 18 || role === 23) {
      const p = net.slot === net.match.seeker ? net.local : net.remote;
      const [x, y, z] = role === 23 ? [p.x, p.y, p.z] : patrol(d.t);
      owner.root.visible = shade.visible = true;
      owner.stand();
      owner.root.position.set(x, y, z);
      owner.root.rotation.y =
        role === 23
          ? p.a
          : Math.atan2(-Math.cos(d.t * 0.74), -Math.cos(d.t * 0.37));
      owner.wave(0, d.t * 0.55);
    }
    shade.position.copy(owner.root.position);
    shade.position.y += 0.008;
  }
  const nest = roostMotion();
  const goal = new T.Vector3(),
    anchor = new T.Vector3();
  function update(dt: number, camera: T.Camera) {
    if (net.active) {
      const p = visualPose(),
        k = 1 - Math.exp(-dt * 42);
      const pos = raw.root.position;
      goal.set(p.x, p.y, p.z);
      anchor.lerp(goal, anchor.distanceToSquared(goal) > 3 ? 1 : k);
      pos.copy(anchor);
      heading +=
        Math.atan2(Math.sin(p.a - heading), Math.cos(p.a - heading)) * k;
      raw.root.rotation.y = heading;
      const nesting = nest(raw.root, p.hide === 9, dt);
      if (
        d.t - d.meowAt < 0.55 &&
        !p.hide &&
        Math.hypot(d.x - p.x, d.z - p.z, d.y - p.y) < 2.6
      )
        raw.greet(d.x, d.z);
      raw.animate(
        d.t,
        nesting > 0 && nesting < 1 ? 1 : p.climb ? 1.27 : p.v,
        Math.min(0.09, dt),
        p.air,
        nesting || p.climb ? "" : p.act,
        (net.game === 12 && net.match.extra.held === 1 - net.slot) ||
          nesting === 1 ||
          (!p.climb && p.low),
        0,
        p.climb || 0,
      );
      raw.root.rotation.x = (Math.PI / 2) * (p.climb || 0);
      raw.root.visible =
        !(
          (net.game === 15 && net.slot === net.match.seeker) ||
          (net.game === 23 && net.slot !== net.match.seeker)
        ) &&
        (!p.hide || p.hide === 9) &&
        pos.distanceTo(camera.position) > (raw.root.visible ? 0.25 : 0.38);
      shadow.visible = raw.root.visible && !p.air && !p.climb;
      shadow.position.set(pos.x, pos.y + 0.003, pos.z);
      shadow.rotation.z = heading;
      tag.visible = raw.root.visible && net.game !== 1;
      tag.position.copy(pos);
      tag.position.y += 0.61;
      tag.quaternion.copy(camera.quaternion);
      owner.root.visible = shade.visible = net.game === 2;
      renderOwner(dt);
      if (net.game === 26) {
        owner.root.visible = true;
        owner.sleep(d.t);
      }
      if (net.game === 2) {
        owner.root.position.set(1.97, 0, 3.18);
        owner.root.rotation.y = Math.sin(d.t * 0.8) * 0.28;
        owner.wave(net.match.meow ? d.t + 2 : 0, 1);
      }
      return;
    }
    owner.root.visible = shade.visible = false;
    if (d.morning || d.saga === 13) {
      owner.root.visible = true;
      owner.sleep(d.morning ? d.minute : d.t);
    } else {
      owner.stand();
      renderOwner(dt);
      if ([5, 6, 7, 14, 15].includes(d.saga)) {
        owner.root.visible = shade.visible = true;
        owner.root.position.set(
          d.saga === 7 ? 3.6 : 1.95,
          0,
          d.saga === 7 ? 9.5 : 2.92,
        );
        shade.position.copy(owner.root.position);
        owner.root.rotation.y = Math.atan2(
          owner.root.position.x - d.x,
          owner.root.position.z - d.z,
        );
        owner.wave(d.t, 0);
      }
    }
    const tick = (d.morning ? d.minute : 60 + d.t) - d.biteAt;
    if (tick >= 0 && tick < 0.66)
      owner.tickle(Math.sin((tick / 0.66) * Math.PI));
    const pos = position(),
      age = d.t - d.reactionAt,
      playing = age < 5.8 && d.reaction === "Main bareng";
    const dx = pos.x - raw.root.position.x,
      dz = pos.z - raw.root.position.z;
    const velocity = Math.min(1.6, Math.hypot(dx, dz) / Math.max(dt, 0.001));
    const a =
      velocity > 0.07
        ? Math.atan2(-dx, -dz)
        : Math.atan2(pos.x - d.x, pos.z - d.z);
    heading +=
      Math.atan2(Math.sin(a - heading), Math.cos(a - heading)) *
      (1 - Math.exp(-dt * 7));
    raw.root.rotation.y = heading;
    raw.root.position.copy(pos);
    if (age < 0.6)
      raw.root.position.y +=
        Math.sin((age * Math.PI) / 0.6) * (playing ? 0.1 : 0.21);
    if (
      (d.t - d.meowAt < 0.6 || playing) &&
      Math.hypot(pos.x - d.x, pos.z - d.z, pos.y - d.y) < 2.6
    )
      raw.greet(d.x, d.z);
    raw.animate(
      d.t + 0.8,
      velocity,
      dt,
      age < 0.6,
      playing ? "Main" : "",
      !d.free &&
        ((d.day === 10 && d.chapter < 4) || (d.day === 8 && d.chapter < 4)),
    );
    if (playing) {
      const chase = Math.sin((age * Math.PI) / 5.8);
      ball.position.x =
        0.93 + chase * (pos.x - 0.93 - 0.34 * Math.sin(heading));
      ball.position.z = 1.7 + chase * (pos.z - 1.7 - 0.34 * Math.cos(heading));
      ball.rotation.x = age * 6;
    }
    shadow.position.set(pos.x, pos.y + 0.004, pos.z);
    shadow.rotation.z = heading;
    raw.root.visible =
      pos.distanceTo(camera.position) > (raw.root.visible ? 0.34 : 0.48);
    shadow.visible = raw.root.visible;
    tag.visible =
      !d.carried &&
      raw.root.visible &&
      age > 6 &&
      Math.abs(pos.y - d.y) < 0.65 &&
      (d.free || d.day !== 8 || d.chapter === 4) &&
      Math.hypot(d.x - pos.x, d.z - pos.z) < 3.2 &&
      !d.sleep;
    tag.position.set(pos.x, pos.y + 0.654, pos.z);
    tag.quaternion.copy(camera.quaternion);
    if (group.getState().slot >= 0)
      raw.root.visible = tag.visible = shadow.visible = false;
  }
  function home(t: number, cat: ReturnType<typeof kitten>, camera: T.Camera) {
    owner.root.visible =
      shade.visible =
      raw.root.visible =
      shadow.visible =
        true;
    tag.visible = false;
    const progress = T.MathUtils.smootherstep(t, 0, 1.65);
    owner.root.position.set(1.97, 0, 3.69 - 0.56 * progress);
    shade.position.z = owner.root.position.z;
    owner.wave(t, progress);
    raw.root.position.set(2.43, 0.003, 2.66);
    raw.root.rotation.y = 2.54;
    raw.animate(t, 0, 0.016, false, "", false);
    shadow.position.set(2.43, 0.004, 2.66);
    {
      cat.root.position.set(
        d.greeted ? 1.5 : 1.19,
        0.002,
        d.greeted ? 2.67 : 2.58,
      );
      cat.root.rotation.y = -2.41;
      cat.animate(t, 0, 0.016, false, "Meong", false);
    }
    camera.position.set(1.68, 1.01, 0.1 + progress * 0.21);
    camera.lookAt(1.96, 0.73, 3.12);
  }
  function feet() {
    if (!owner.root.visible || net.active) return;
    if (d.morning || (d.free && owner.root.rotation.x > 1)) {
      if (d.y >= 3.55 && Math.hypot(d.x + 2.15, d.z + 1.72) < 0.51)
        return [-2.15, -1.72];
    } else if (
      Math.abs(d.y - owner.root.position.y) < 0.2 &&
      Math.hypot(d.x - owner.root.position.x, d.z - owner.root.position.z) <
        0.67
    )
      return [owner.root.position.x, owner.root.position.z];
  }
  return {
    position,
    update,
    home,
    feet,
    remote: { cat: raw.root, shadow, tag },
  };
}

export function woman(s: T.Object3D, doctor = false) {
  const root = put(s, new T.Group()),
    skin = "#ffcdad",
    hair = doctor ? "#633b2a" : "#362126",
    blouse = doctor ? "#f9fcff" : "#fff6e9",
    denim = doctor ? "#23626d" : "#415475";
  root.visible = false;
  function loft(p: T.Group, c: string, rows: number[][], x = 0, y = 0, z = 0) {
    const curve = new T.CatmullRomCurve3(
      rows.map(([h, w, r]) => new T.Vector3(w, h, r)),
    );
    const g = new T.LatheGeometry(
      Array.from({ length: 32 }, (_, i) => {
        const v = curve.getPoint(i / 31);
        return new T.Vector2(v.x, v.y);
      }),
      40,
    );
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const v = curve.getPoint((i % 32) / 31);
      a.setZ(i, a.getZ(i) * v.z);
    }
    g.computeVertexNormals();
    return mesh(p, g, c, x, y, z);
  }
  function lock(p: T.Group, c: string, pts: number[][], r: number) {
    return mesh(
      p,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((a) => new T.Vector3(...a))),
        18,
        r,
        10,
      ),
      c,
      0,
      0,
      0,
    );
  }
  const blanket = box(
    root,
    "#d88796",
    0,
    0.643,
    -0.023,
    0.948,
    0.91,
    0.396,
    0.154,
  );
  blanket.visible = false;
  const torso = put(root, new T.Group(), 0, 0.927, 0);
  if (doctor) {
    // White coat, scrub collar and working ends of the stethoscope.
    const navy = "#203952",
      steel = "#a1b7c7";
    loft(torso, blouse, [
      [-0.286, 0.201, 0.74],
      [-0.28, 0.204, 0.74],
      [-0.04, 0.185, 0.79],
      [0.154, 0.14, 0.86],
      [0.31, 0.17, 0.8],
      [0.425, 0.193, 0.61],
      [0.46, 0.159, 0.6],
      [0.491, 0.078, 0.96],
      [0.483, 0.052, 1],
    ]);
    egg(torso, "#138584", 0, 0.414, -0.104, 0.085, 0.091, 0.028);
    for (const side of [-1, 1]) {
      const lapel = box(
        torso,
        "#deebef",
        side * 0.066,
        0.383,
        -0.127,
        0.046,
        0.212,
        0.022,
        0.01,
      );
      lapel.rotation.z = -side * 0.48;
      const pocket = box(
        torso,
        "#e0ebed",
        side * 0.106,
        -0.099,
        -0.129,
        0.105,
        0.122,
        0.014,
        0.006,
      );
      pocket.rotation.y = -side * 0.38;
      box(
        torso,
        "#acd0d3",
        side * 0.106,
        -0.044,
        -0.139,
        0.106,
        0.013,
        0.011,
      ).rotation.y = -side * 0.38;
    }
    for (let j = 0; j < 5; j++)
      egg(
        torso,
        "#9bb6c5",
        0,
        0.212 - j * 0.1,
        -[0.13, 0.133, 0.15, 0.155, 0.158][j],
        0.011,
        0.011,
        0.006,
      );
    box(torso, "#006d74", -0.093, 0.191, -0.133, 0.098, 0.065, 0.014, 0.006);
    box(torso, "white", -0.093, 0.191, -0.144, 0.04, 0.011, 0.006);
    box(torso, "white", -0.093, 0.191, -0.144, 0.011, 0.04, 0.006);
    lock(
      torso,
      navy,
      [
        [0.095, 0.215, -0.157],
        [0.129, 0.3, -0.139],
        [0.102, 0.458, -0.125],
        [0, 0.516, 0.05],
        [-0.104, 0.46, -0.114],
        [-0.117, 0.357, -0.143],
        [-0.081, 0.288, -0.155],
      ],
      0.01,
    );
    for (const side of [-1, 1]) {
      lock(
        torso,
        steel,
        [
          [-0.081, 0.288, -0.155],
          [-0.081 + side * 0.036, 0.305, -0.16],
          [-0.081 + side * 0.03, 0.362, -0.16],
        ],
        0.005,
      );
      egg(torso, navy, -0.081 + side * 0.03, 0.362, -0.16, 0.011);
    }
    egg(torso, navy, 0.095, 0.215, -0.159, 0.042, 0.042, 0.014);
    egg(torso, steel, 0.095, 0.215, -0.17, 0.034, 0.034, 0.009);
    egg(torso, "#f3fcfd", 0.095, 0.215, -0.178, 0.026, 0.026, 0.005);
  }
  loft(torso, skin, [
    [0.448, 0.059, 1],
    [0.54, 0.052, 1],
    [0.626, 0.06, 1],
  ]);
  if (!doctor) {
    loft(torso, blouse, [
      [-0.01, 0.153, 0.71],
      [0.046, 0.156, 0.75],
      [0.17, 0.123, 0.79],
      [0.32, 0.16, 0.77],
      [0.424, 0.183, 0.57],
      [0.46, 0.159, 0.55],
      [0.491, 0.074, 1],
      [0.484, 0.049, 1],
    ]);
    loft(torso, denim, [
      [-0.112, 0.13, 0.72],
      [-0.06, 0.166, 0.7],
      [0.036, 0.156, 0.73],
      [0.06, 0.151, 0.72],
    ]);
    loft(torso, "#815446", [
      [0.016, 0.161, 0.73],
      [0.051, 0.158, 0.73],
    ]);
    egg(torso, "#d6a25d", 0, 0.033, -0.116, 0.036, 0.02, 0.007);
    for (let j = 0; j < 4; j++)
      egg(
        torso,
        "#dfa968",
        0,
        0.145 + j * 0.081,
        -[0.098, 0.11, 0.124, 0.116][j],
        0.006,
      );
  }
  const head = put(torso, new T.Group(), 0, 0.678, -0.023);
  loft(head, skin, [
    [-0.14, 0.009, 1],
    [-0.126, 0.048, 1.35],
    [-0.081, 0.088, 1.09],
    [0, 0.105, 1.02],
    [0.083, 0.094, 1.08],
    [0.135, 0.014, 1],
  ]);
  egg(head, hair, 0, 0.046, 0.037, 0.125, 0.131, 0.121);
  if (doctor) {
    egg(head, hair, 0, -0.013, 0.061, 0.112, 0.106, 0.073);
    egg(head, "#21a6ac", 0, 0.122, 0.022, 0.147, 0.109, 0.163);
    loft(
      head,
      "#127581",
      [
        [0.05, 0.126, 1.1],
        [0.062, 0.137, 1.12],
        [0.096, 0.14, 1.12],
        [0.102, 0.135, 1.12],
      ],
      0,
      0,
      0.017,
    );
    egg(head, "#f1fcfc", 0, 0.132, -0.142, 0.027, 0.019, 0.006);
    for (let n = -1.5; n <= 1.5; n++)
      egg(
        head,
        "#f1fcfc",
        n * 0.017,
        0.164 - n * n * 0.006,
        -0.134,
        0.007,
        0.009,
        0.005,
      );
    for (const side of [-1, 1])
      egg(
        head,
        "#127581",
        side * 0.034,
        0.045,
        0.166,
        0.051,
        0.019,
        0.024,
      ).rotation.z = side * 0.5;
  } else egg(head, hair, 0, -0.071, 0.088, 0.137, 0.185, 0.074);
  egg(head, skin, 0, -0.051, -0.106, 0.013, 0.014, 0.016);
  lock(
    head,
    "#bb5759",
    [
      [-0.032, -0.074, -0.096],
      [0, -0.084, -0.098],
      [0.032, -0.074, -0.096],
    ],
    0.0032,
  );
  const arms: T.Group[] = [],
    legs: T.Group[] = [],
    eyes: T.Group[] = [];
  for (const i of [-1, 1]) {
    const eye = put(head, new T.Group(), i * 0.046, -0.017, -0.095);
    eyes.push(eye);
    eye.rotation.y = -i * 0.4;
    egg(eye, "#fff9ec", 0, 0, 0, 0.021, 0.012, 0.007);
    egg(eye, "#593029", 0, -0.001, -0.006, 0.0098, 0.011, 0.004);
    egg(eye, "#261c1d", 0, -0.001, -0.009, 0.005, 0.008, 0.002);
    egg(eye, "#fffefa", 0.003, 0.004, -0.011, 0.0027);
    lock(
      eye,
      hair,
      [
        [-0.021, 0, -0.004],
        [0, 0.012, -0.006],
        [0.021, 0.002, -0.004],
      ],
      0.002,
    );
    lock(
      head,
      hair,
      [
        [i * 0.023, 0.013, -0.105],
        [i * 0.05, 0.02, -0.094],
        [i * 0.072, 0.015, -0.077],
      ],
      0.003,
    );
    egg(head, "#efa589", i * 0.101, -0.036, 0, 0.017, 0.028, 0.016);
    if (!doctor)
      egg(head, "#fbd078", i * 0.111, -0.068, -0.006, 0.007, 0.014, 0.007);
    if (!doctor)
      for (let j = 0; j < 7; j++) {
        const m = j * 0.012;
        lock(
          head,
          j % 3 === 0 ? "#472c2b" : hair,
          [
            [0.022, 0.122, -0.062 + m],
            [i * 0.073, 0.097, -0.085 + m],
            [i * (0.109 + m * 0.22), 0.005, -0.046 + m],
            [i * (0.115 + m * 0.3), -0.12, -0.059 + m],
            [i * (0.127 + m * 0.3), -0.25 + 0.011 * Math.sin(j), -0.122 + m],
          ],
          0.019,
        );
      }
    const leg = put(root, new T.Group(), i * 0.082, 0.873);
    legs.push(leg);
    loft(leg, denim, [
      [-0.81, 0.061, 0.98],
      [-0.784, 0.071, 0.92],
      [-0.59, 0.062, 1.1],
      [-0.448, 0.054, 1.15],
      [-0.19, 0.078, 1.18],
      [0.018, 0.085, 1.16],
    ]);
    if (doctor) {
      const rubber = "#18a3a5",
        trim = "#0e626f";
      const clog = put(leg, new T.Group(), 0, -0.873, 0);
      box(clog, trim, 0, 0.019, -0.035, 0.143, 0.038, 0.257, 0.018);
      box(clog, "#e6f7ef", 0, 0.036, -0.035, 0.145, 0.015, 0.257, 0.007);
      egg(clog, rubber, 0, 0.049, -0.075, 0.075, 0.057, 0.105);
      egg(clog, rubber, 0, 0.048, 0.024, 0.071, 0.03, 0.07);
      lock(
        clog,
        rubber,
        [
          [-0.067, 0.064, -0.028],
          [-0.068, 0.093, 0.034],
          [0, 0.107, 0.084],
          [0.068, 0.093, 0.034],
          [0.067, 0.064, -0.028],
        ],
        0.012,
      );
      for (const side of [-1, 1])
        egg(clog, "#ffe6a4", side * 0.071, 0.062, -0.03, 0.007, 0.014, 0.014);
      for (const x of [-0.038, 0, 0.038])
        for (const z of [-0.132, -0.101, -0.07]) {
          const y =
            0.049 +
            0.057 *
              Math.sqrt(1 - (x / 0.075) ** 2 - ((z + 0.075) / 0.105) ** 2);
          egg(clog, "#094958", x, y, z, 0.009, 0.003, 0.009);
        }
    } else {
      egg(leg, "#fce9d6", 0, -0.818, -0.032, 0.065, 0.056, 0.124);
      egg(leg, "#995a45", 0, -0.848, -0.036, 0.066, 0.026, 0.127);
    }
    const arm = put(torso, new T.Group(), i * 0.178, 0.408);
    arms.push(arm);
    loft(arm, blouse, [
      [-0.319, 0.055, 0.96],
      [-0.291, 0.064, 1],
      [-0.18, 0.056, 1],
      [-0.005, 0.06, 1],
      [0.04, 0.023, 1],
    ]);
    const elbow = put(arm, new T.Group(), 0, -0.301, 0);
    if (doctor)
      loft(elbow, blouse, [
        [-0.216, 0.044, 1],
        [-0.202, 0.051, 1],
        [-0.09, 0.055, 1],
        [0.012, 0.056, 1],
      ]);
    loft(elbow, skin, [
      [-0.248, 0.028, 1],
      [-0.16, 0.034, 1],
      [-0.041, 0.047, 1],
      [0.008, 0.044, 0.95],
    ]);
    egg(elbow, skin, 0, -0.283, 0, 0.035, 0.056, 0.022);
    for (let n = 0; n < 4; n++)
      egg(
        elbow,
        skin,
        (n - 1.5) * 0.015,
        -0.341 + 0.003 * Math.abs(n - 1.6),
        0,
        0.008,
        0.038,
        0.009,
      );
    egg(
      elbow,
      skin,
      -i * 0.034,
      -0.29,
      -0.005,
      0.011,
      0.037,
      0.014,
    ).rotation.z = -i * 0.46;
  }
  const hand = arms[0].children[1];
  const brush = put(hand, new T.Group(), 0, -0.28, 0);
  box(brush, "#956545", 0, -0.06, 0, 0.028, 1.13, 0.028);
  box(brush, "#497c79", 0, -0.63, 0, 0.32, 0.058, 0.085, 0.02);
  for (let j = -5; j <= 5; j++)
    box(brush, "#e2c495", j * 0.028, -0.69, 0, 0.026, 0.08, 0.063);
  const bowl = put(hand, new T.Group(), 0, -0.38, 0);
  egg(bowl, "#ef8770", 0, 0, 0, 0.118, 0.065, 0.118);
  egg(bowl, "#804529", 0, 0.04, 0, 0.095, 0.04, 0.095);
  brush.visible = bowl.visible = false;
  return {
    root,
    chore(act: string, t: number) {
      brush.visible = act === "Merapikan rumah" || act === "Menyapu pecahan";
      bowl.visible = act === "Memberi makan";
      const sweep = Math.sin(t * 3.7);
      if (brush.visible) {
        head.rotation.x = -0.39;
        torso.rotation.x = -0.13;
        arms[0].rotation.x = 0.34 + 0.14 * sweep;
        brush.rotation.x = -0.34 - 0.14 * sweep;
        brush.rotation.z = 0.16 + 0.18 * sweep;
      } else if (bowl.visible) {
        const tilt = 0.58 + 0.44 * Math.sin(t * 2.3);
        hand.rotation.x = tilt;
        bowl.rotation.x = -tilt;
        head.rotation.x = -0.34;
      }
    },
    drive(t: number) {
      legs.forEach((l) => (l.visible = false));
      arms.forEach((a) => {
        a.rotation.x = 1.05;
        a.children[1].rotation.x = 0.45;
      });
      head.rotation.y = 0.055 * Math.sin(t * 1.6);
    },
    tickle(strength: number) {
      legs[0].rotation.x += 0.14 * strength;
      head.rotation.y += 0.17 * strength;
    },
    sleep(t: number) {
      brush.visible = bowl.visible = false;
      arms[0].rotation.x = 0;
      blanket.visible = true;
      root.rotation.set(Math.PI / 2, Math.PI, 0, "YXZ");
      root.position.set(-2.15, 3.817, -1.59);
      torso.rotation.set(0, 0, 0);
      torso.position.y = 0.927;
      arms[1].rotation.x = 0;
      torso.position.z = -breath(t);
      legs.forEach((l) => {
        l.rotation.x = -0.051;
        l.children[2].visible = false;
      });
      head.position.z = -0.11;
      head.rotation.set(0.06, -0.09, 0);
      eyes.forEach((o) => (o.scale.y = 0.035));
      arms.forEach((a, i) => {
        a.rotation.z = (i ? 1 : -1) * 0.21;
        a.children[1].rotation.set(0.13, 0, 0);
      });
    },
    stand() {
      brush.visible = bowl.visible = false;
      arms[0].rotation.x = 0;
      blanket.visible = false;
      legs.forEach((l) => (l.children[2].visible = true));
      root.rotation.x = 0;
      head.position.z = -0.023;
      torso.position.z = 0;
      arms[0].children[1].rotation.set(0, 0, 0);
    },
    wave(t: number, progress: number, walking = 1, posing = false) {
      const cycle = progress * Math.PI * 4,
        swing = Math.sin(cycle) * walking;
      const breathCycle = Math.sin(d.t * 2.33);
      torso.position.y = 0.927 + 0.004 * breathCycle + 0.012 * swing * swing;
      torso.rotation.y = 0.062 * swing;
      torso.rotation.z =
        0.023 * Math.cos(cycle) * walking * Math.min(1, Math.abs(progress) * 8);
      arms[0].rotation.x = 0.22 * swing;
      arms[1].rotation.x = -0.22 * swing;
      const f = T.MathUtils.smootherstep(t, 0.6, 1.8);
      torso.rotation.x = -0.06 * f;
      head.rotation.x = -0.24 * f - 0.018 * breathCycle;
      head.rotation.y = 0.16 * Math.sin(t * 1.7);
      eyes.forEach(
        (o) =>
          (o.scale.y = posing
            ? 1
            : Math.max(0.05, Math.min(1, Math.abs((d.t % 3.61) - 2) * 11))),
      );
      arms[0].rotation.z = -0.16;
      arms[1].rotation.z = 0.19 + f * 0.73;
      arms[1].children[1].rotation.set(
        0.36 * f,
        0,
        f * (1.86 + 0.29 * Math.sin(t * 7)),
      );
      legs.forEach((o, i) => (o.rotation.x = (i ? 1 : -1) * swing * 0.285));
    },
  };
}
