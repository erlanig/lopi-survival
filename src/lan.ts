import * as T from "three";
import { d, notify, tone, gain, badge, save } from "./day";
import { put, mesh, box, egg, label } from "./model";
import { contact } from "./surfaces";
export const askLan = "Minta digendong",
  down = "Turun dari gendongan";
export const visit = () =>
  (!d.morning &&
    (d.free
      ? d.t % 1440 >= 720 && d.t % 1440 < 960
      : d.t >= 450 && d.t < 480)) ||
  (!d.morning &&
    d.t >= d.lanCalled &&
    d.t - d.lanCalled < 120 &&
    (d.free || d.t < 480));
export function invite() {
  d.lanCalled = d.t;
  d.lanSeen = false;
  save();
}
export function lan(scene: T.Scene) {
  const root = put(scene, new T.Group()),
    coat = "#c99661",
    seam = "#996740",
    denim = "#345273",
    boot = "#24222a",
    skin = "#eab38e",
    hair = "#2b1c1b",
    white = "#fff9ee";
  root.visible = false;
  const sign = label(root, "Lan", 0, 2.03, 0, 0.32, "#754f38", "#fff7dc");
  contact(root, 0, 0.007, 0, 0.65, 0.42);
  function line(
    parent: T.Object3D,
    c: string,
    r: number,
    ...points: number[][]
  ) {
    return mesh(
      parent,
      new T.TubeGeometry(
        new T.CatmullRomCurve3(
          points.map(([x, y, z]) => new T.Vector3(x, y, z)),
        ),
        14,
        r,
        8,
        false,
      ),
      c,
      0,
      0,
      0,
    );
  }
  const body = put(root, new T.Group(), 0, 1, 0);
  const jacket = new T.LatheGeometry(
    [
      [0.165, -0.11],
      [0.193, -0.09],
      [0.185, 0.12],
      [0.222, 0.39],
      [0.221, 0.452],
      [0.116, 0.526],
      [0.082, 0.53],
    ].map(([x, y]) => new T.Vector2(x, y)),
    36,
  );
  mesh(body, jacket, coat, 0, 0, 0, 1, 1, 0.61);
  box(body, white, 0, 0.218, -0.105, 0.136, 0.59, 0.069, 0.016);
  egg(body, skin, 0, 0.53, 0, 0.076, 0.109, 0.072);
  const head = put(body, new T.Group(), 0, 0.674, -0.016);
  egg(head, skin, 0, 0.013, 0, 0.121, 0.151, 0.124);
  egg(head, skin, 0, -0.048, -0.025, 0.098, 0.094, 0.097);
  egg(head, skin, 0, -0.033, -0.121, 0.014, 0.021, 0.017);
  line(
    head,
    "#a85543",
    0.003,
    [-0.029, -0.07, -0.115],
    [0, -0.077, -0.117],
    [0.029, -0.07, -0.115],
  );
  egg(head, hair, 0, 0.069, 0.016, 0.139, 0.128, 0.137);
  egg(head, hair, 0, 0.018, 0.069, 0.124, 0.127, 0.074);
  line(
    head,
    boot,
    0.0035,
    [-0.015, -0.009, -0.144],
    [0, -0.005, -0.147],
    [0.015, -0.009, -0.144],
  );
  const arms: T.Group[] = [],
    legs: T.Group[] = [],
    eyes: T.Mesh[] = [];
  for (const s of [-1, 1]) {
    const leg = put(root, new T.Group(), s * 0.098, 0.925, 0);
    legs.push(leg);
    box(leg, denim, 0, -0.431, 0, 0.163, 0.875, 0.19, 0.069);
    box(leg, "#466785", 0, -0.733, 0, 0.169, 0.061, 0.193, 0.018);
    box(leg, boot, 0, -0.807, 0, 0.167, 0.198, 0.195, 0.038);
    box(leg, "#18191d", 0, -0.858, -0.054, 0.18, 0.118, 0.307, 0.05);
    box(leg, "#100f13", 0, -0.904, -0.052, 0.18, 0.04, 0.31, 0.015);
    for (let j = 0; j < 3; j++)
      box(leg, "#565051", 0, -0.756 - j * 0.022, -0.101, 0.094, 0.008, 0.009);
    box(body, seam, s * 0.073, 0.202, -0.137, 0.017, 0.556, 0.014);
    box(
      body,
      "#ddb17b",
      s * 0.142,
      0.278,
      -0.105,
      0.11,
      0.115,
      0.027,
      0.012,
    ).rotation.y = -s * 0.4;
    box(
      body,
      coat,
      s * 0.142,
      0.318,
      -0.119,
      0.116,
      0.04,
      0.024,
      0.009,
    ).rotation.y = -s * 0.4;
    box(
      body,
      white,
      s * 0.045,
      0.474,
      -0.112,
      0.069,
      0.095,
      0.042,
      0.012,
    ).rotation.z = -s * 0.46;
    box(
      body,
      "#dfae75",
      s * 0.111,
      0.442,
      -0.113,
      0.084,
      0.131,
      0.037,
      0.011,
    ).rotation.z = s * 0.42;
    for (let j = 0; j < 4; j++)
      egg(body, "#82522f", s * 0.075, 0.34 - j * 0.115, -0.146, 0.006);
    const arm = put(body, new T.Group(), s * 0.221, 0.396, 0);
    arms.push(arm);
    box(arm, coat, 0, -0.125, 0, 0.144, 0.377, 0.171, 0.069);
    const elbow = put(arm, new T.Group(), 0, -0.27, 0);
    box(elbow, coat, 0, -0.127, 0, 0.132, 0.326, 0.152, 0.052);
    box(elbow, seam, 0, -0.254, 0, 0.131, 0.048, 0.146, 0.019);
    egg(elbow, skin, 0, -0.334, -0.003, 0.047, 0.085, 0.041);
    egg(head, skin, s * 0.117, -0.018, 0, 0.021, 0.037, 0.018);
    eyes.push(
      egg(head, "#39251e", s * 0.052, -0.012, -0.115, 0.011, 0.015, 0.008),
    );
    egg(head, white, s * 0.051 - 0.002, -0.006, -0.123, 0.003);
    line(
      head,
      hair,
      0.006,
      [s * 0.022, 0.024, -0.123],
      [s * 0.052, 0.032, -0.119],
      [s * 0.087, 0.025, -0.092],
    );
    mesh(
      head,
      new T.TorusGeometry(0.041, 0.0039, 10, 36),
      boot,
      s * 0.054,
      -0.011,
      -0.143,
    );
    line(
      head,
      boot,
      0.0035,
      [s * 0.094, -0.006, -0.142],
      [s * 0.114, 0.004, -0.064],
      [s * 0.123, 0.003, 0],
    );
    egg(head, hair, s * 0.112, 0.051, -0.021, 0.021, 0.07, 0.055);
  }
  for (let i = 0; i < 7; i++) {
    const u = i * 0.006;
    line(
      head,
      i % 2 ? "#34211f" : hair,
      0.018 - u * 0.25,
      [-0.05, 0.155 + u, -0.043],
      [0.054, 0.145 + u, -0.092],
      [0.082 + u, 0.088, -0.104],
      [0.068 + u, 0.066 + u, -0.134],
      [0.018 + u, 0.036 + u, -0.143],
    );
    line(
      head,
      hair,
      0.016,
      [-0.041, 0.149, -0.063],
      [-0.096, 0.121 + u, -0.068],
      [-0.107, 0.073 + u, -0.081],
      [-0.078 - u, 0.049 + u, -0.102],
    );
  }
  let lift = 0,
    framing = 0;
  const target = new T.Vector3(),
    cam = new T.Vector3(),
    q = new T.Quaternion();
  function prompt() {
    if (d.carried) return down;
    return visit() &&
      root.visible &&
      root.position.x < 0.76 &&
      d.y < 0.16 &&
      d.crate[3] !== 1 &&
      Math.hypot(d.x - root.position.x, d.z - root.position.z) < 0.88
      ? askLan
      : "";
  }
  function use() {
    d.carried = !d.carried;
    d.lanLast = d.t;
    if (d.carried) {
      d.carryAt = d.t;
      d.cuddles++;
      gain(3, 22);
      tone(425, 0.48, 750);
      notify(
        d.cuddles === 1
          ? "Lan • Sini, aku gendong."
          : "Lan • Mau digendong lagi, ya?",
      );
      if (d.cuddles === 3) badge("Manja sama Lan");
    }
    save();
  }
  function render(
    dt: number,
    cat: T.Group,
    camera: T.Camera,
    shadow: T.Mesh,
    speed: number,
  ) {
    const here = visit();
    lift = T.MathUtils.damp(lift, +d.carried, 6, dt);
    root.visible = here || lift > 0.01;
    if (!root.visible) {
      framing = 0;
      d.lanSeen = false;
      return;
    }
    if (!d.lanSeen && here) {
      d.lanSeen = true;
      notify("Lan datang! Temui dia di dekat sofa untuk digendong.");
      tone(659, 0.43, 880);
    }
    const elapsed = Math.min(
      d.t - d.lanCalled,
      d.free
        ? d.t % 1440 >= 720
          ? (d.t % 1440) - 720
          : 999
        : d.t >= 450
          ? d.t - 450
          : 999,
    );
    const f = T.MathUtils.smootherstep(elapsed, 0, 2.3);
    root.position.set(1.97 - 1.28 * f, 0, 3.72 - 1.19 * f);
    root.rotation.y = 0.78 * (1 - f);
    const sway = 0.012 * Math.sin(2.6 * d.t) * lift;
    body.position.y = 1 + sway;
    head.rotation.x = -0.08 - 0.28 * lift;
    head.rotation.y = 0.12 * Math.sin(d.t * 1.58);
    eyes.forEach(
      (e) => (e.scale.y = 0.015 * Math.min(1, Math.abs((d.t % 3.7) - 2) * 12)),
    );
    legs.forEach(
      (l, i) =>
        (l.rotation.x = (i ? 1 : -1) * Math.sin(elapsed * 7) * 0.39 * (1 - f)),
    );
    arms.forEach((o, i) => {
      o.rotation.x = 0.09 + 0.43 * lift - legs[i].rotation.x;
      o.rotation.z = (i ? 1 : -1) * 0.096;
      o.children[1].rotation.set(
        0.08 + lift * 1.02,
        0,
        (i ? -1 : 1) * lift * 0.89,
        "XYZ",
      );
    });
    sign.visible = lift < 0.12;
    if (
      !d.carried &&
      d.t - d.lanLast > 7 &&
      d.t - d.lanLast < 8 &&
      prompt() === askLan
    ) {
      d.lanLast = -999;
      notify("Miaw… Lopi minta digendong lagi!");
      tone(425, 0.45, 640);
    }
    framing = T.MathUtils.damp(
      framing,
      +(d.carried || (speed < 0.02 && prompt() === askLan)),
      5,
      dt,
    );
    if (framing > 0.002) {
      cam.set(2.78, 1.21, 0.06);
      q.copy(camera.quaternion);
      camera.position.lerp(cam, framing);
      camera.lookAt(0.86, 0.89, 2.54);
      camera.quaternion.slerp(q, 1 - framing);
    }
    sign.quaternion.copy(camera.quaternion);
    if (lift < 0.002) return;
    target.copy(root.position);
    target.y = 1.18 + sway;
    target.z -= 0.323;
    cat.position.lerp(target, lift);
    cat.position.y += 0.18 * Math.sin(lift * Math.PI);
    cat.rotation.y +=
      Math.atan2(
        Math.sin(1.23 - cat.rotation.y),
        Math.cos(1.23 - cat.rotation.y),
      ) * lift;
    shadow.visible = false;
    cam.set(root.position.x - 0.61, 1.54, root.position.z - 1.61);
    q.copy(camera.quaternion);
    camera.position.lerp(cam, lift);
    camera.lookAt(root.position.x, 1.28, root.position.z - 0.14);
    camera.quaternion.slerp(q, 1 - lift);
    if (
      d.carried &&
      Math.floor((d.t - d.carryAt) * 2) !==
        Math.floor((d.t - d.carryAt - dt) * 2)
    )
      tone(72, 0.48, 63, 0.022);
  }
  return { render, prompt, use };
}
