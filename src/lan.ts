import { group, photoRound } from "./party";
import * as T from "three";
import { d, notify, tone, gain, badge, save } from "./day";
import { put, mesh, box, egg, label } from "./model";
import { net } from "./online";
import { contact } from "./surfaces";
export const askLan = "Minta digendong",
  down = "Turun dari gendongan";
export const visit = () =>
  net.active
    ? net.game === 12 || net.game === 25
    : (!d.morning &&
        (d.free
          ? d.t % 1440 >= 720 && d.t % 1440 < 960
          : ([5, 6, 14, 15].includes(d.saga) ||
              d.t >= 450 ||
              (d.day === 7 && d.chapter === 4)) &&
            (d.saga > 0 || d.t < 480))) ||
      (!d.morning &&
        d.t >= d.lanCalled &&
        d.t - d.lanCalled < 120 &&
        (d.free || d.t < 480));
export const gifts = [
  "",
  "Cicipi tuna",
  "Kejar bola baru",
  "Jalan-jalan naik Raize",
];
export const outing = "Naik Raize bersama Lan";
export function invite(gift = 0) {
  if (d.free) d.lanGift = gift;
  d.lanCalled = d.t;
  d.lanSeen = false;
  save();
}
export function lan(scene: T.Object3D) {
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
  let remoteLift = 0,
    lift = 0,
    framing = 0;
  const bouquet = put(arms[0].children[1], new T.Group(), 0, -0.34, 0);
  for (let j = -2; j <= 2; j++) {
    const stem = put(bouquet, new T.Group());
    stem.rotation.z = j * 0.19;
    box(stem, "#507d47", 0, 0.09, 0, 0.009, 0.39, 0.009);
    const h = 0.31 - 0.026 * Math.abs(j);
    for (let k = 0; k < 6; k++)
      egg(
        stem,
        j % 2 ? "#ef859b" : "#ffebc9",
        0.038 * Math.cos(k * 1.047),
        h + 0.038 * Math.sin(k * 1.047),
        0,
        0.027,
        0.027,
        0.018,
      );
    egg(stem, "#e3a84d", 0, h, -0.017, 0.026);
  }
  egg(bouquet, "#b93557", 0, 0.035, 0, 0.045, 0.022, 0.038);
  const presents = [
    bouquet,
    ...Array.from({ length: 3 }, () =>
      put(arms[0].children[1], new T.Group(), 0, -0.34, 0),
    ),
  ];
  box(presents[1], "#67abac", 0, 0.055, 0, 0.165, 0.16, 0.092, 0.018);
  egg(presents[1], "#fff4db", 0, 0.064, -0.049, 0.051, 0.032, 0.006);
  egg(presents[2], "#e62b62", 0, 0.074, 0, 0.117);
  egg(presents[2], "#ffdc79", 0, 0.074, 0, 0.121, 0.014, 0.121);
  box(presents[3], "#272939", 0, 0.035, 0, 0.064, 0.1, 0.035, 0.014);
  box(presents[3], "#dddce7", 0, 0.129, 0, 0.019, 0.094, 0.011);
  for (const g of presents.slice(1)) g.visible = false;
  const target = new T.Vector3(),
    cam = new T.Vector3(),
    q = new T.Quaternion();
  function prompt() {
    if (group.getState().slot >= 0) return "";
    if (
      net.active &&
      (net.game !== 12 ||
        (net.match.extra.held >= 0 && net.match.extra.held !== net.slot))
    )
      return "";
    if (d.carried) return down;
    if (d.free && d.lanOuting) return "";
    return visit() &&
      root.visible &&
      root.position.x < 0.76 &&
      d.y < 0.16 &&
      d.crate[3] !== 1 &&
      Math.hypot(d.x - root.position.x, d.z - root.position.z) < 0.88
      ? d.free && d.lanGift
        ? gifts[d.lanGift]
        : askLan
      : "";
  }
  function use() {
    if (net.active) {
      net.local.wantsLift = !d.carried;
      return;
    }
    if (d.free && !d.carried && d.lanGift) {
      const gift = d.lanGift;
      d.lanGift = 0;
      if (gift === 1) {
        gain(0, 35);
        gain(3, 10);
        notify("Lan • Tuna kesukaanmu. Pelan-pelan makannya, ya!");
      }
      if (gift === 2) {
        d.newToy = true;
        notify("Lan • Tangkap bola merah bergaris emas itu, Lopi!");
      }
      if (gift === 3) {
        d.lanLast = d.t;
        d.lanOuting = true;
        notify("Lan • Yuk, ketemu di samping kiri Raize putih di halaman.");
      }
      tone(565, 0.3, 835);
      return;
    }
    setLift(!d.carried);
  }
  function setLift(held: boolean) {
    d.carried = held;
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
  function sync() {
    if (!net.active || net.game !== 12) return;
    const held = net.match.extra.held;
    if (held !== -1 && held !== net.slot) net.local.wantsLift = false;
    if (Math.hypot(d.x - 0.69, d.z - 2.53) > 0.95 || d.y > 0.18 || d.hidden)
      net.local.wantsLift = false;
    if (d.carried !== (held === net.slot)) setLift(held === net.slot);
  }
  function render(
    dt: number,
    cat: T.Group,
    camera: T.Camera,
    shadow: T.Mesh,
    speed: number,
    remote: { cat: T.Group; shadow: T.Mesh; tag: T.Mesh },
  ) {
    if (group.getState().slot >= 0) {
      const round = group.getState().round;
      if (round?.phase === "play" && round.mode === "lan") {
        sign.visible = bouquet.visible = false;
        root.visible = true;
        const [x, , z] = round.marks[0],
          dx = x - root.position.x,
          dz = z - root.position.z;
        if (Math.hypot(dx, dz) > 0.005) root.rotation.y = Math.atan2(-dx, -dz);
        root.position.lerp(
          new T.Vector3(x, 0, z),
          Math.hypot(dx, dz) > 3 ? 1 : 1 - Math.exp(-dt * 11),
        );
        const stride =
          Math.sin(d.t * 8) * Math.min(0.32, Math.hypot(dx, dz) * 2);
        legs.forEach((l, i) => {
          l.rotation.x = (i ? 1 : -1) * stride;
          arms[i].rotation.x = -l.rotation.x;
          arms[i].children[1].rotation.x = 0.26;
        });
        return;
      }
      const photo = photoRound();
      root.visible = !!photo;
      if (!photo) return;
      const k = T.MathUtils.smootherstep(photo.arrival, 0, 2600);
      root.position.set(
        T.MathUtils.lerp(photo.people[1][0], 2.3, k),
        0.032,
        T.MathUtils.lerp(photo.people[1][2], 6.54, k),
      );
      root.rotation.y = 0.51 + 2.63 * T.MathUtils.smoothstep(k, 0.72, 1);
      head.rotation.set(-0.12, 0.09 * Math.sin(d.t * 1.7) * (1 - k), 0);
      const swing = Math.sin(4 * Math.PI * k) * Math.sin(k * Math.PI);
      body.position.y = 1 + 0.014 * swing * swing + 0.003 * Math.sin(d.t * 2.1);
      legs.forEach((l, i) => (l.rotation.x = (i ? 1 : -1) * swing * 0.31));
      arms.forEach((a, i) => {
        a.rotation.x = -legs[i].rotation.x;
        a.rotation.z = (i ? 1 : -1) * 0.12;
        a.children[1].rotation.x = i ? 0.14 : 1.18;
      });
      bouquet.visible = true;
      bouquet.rotation.x = -1.18 - arms[0].rotation.x;
      sign.visible = false;
      return;
    }
    const here = visit();
    if (d.free && d.lanOuting) {
      const u = T.MathUtils.smootherstep((d.t - d.lanLast) / 5, 0, 1);
      root.visible = true;
      for (const o of presents) o.visible = false;
      sign.visible = true;
      const t = Math.min(1, u * 2),
        v = Math.max(0, u * 2 - 1);
      root.position.set(
        0.69 + 1.28 * t + 2.17 * v,
        0,
        2.53 + 1.87 * t + 3.64 * v,
      );
      root.rotation.y = 2.58 + 2.13 * T.MathUtils.smoothstep(u, 0.89, 1);
      legs.forEach((l, i) => {
        l.rotation.x = (i ? 1 : -1) * 0.34 * Math.sin(u * 12 * Math.PI);
        arms[i].rotation.x = -l.rotation.x;
        arms[i].children[1].rotation.set(0.1, 0, 0);
      });
      return;
    }
    const partner =
      net.active && net.game === 12 && net.match.extra.held === 1 - net.slot;
    lift = T.MathUtils.damp(lift, +d.carried, 6, dt);
    remoteLift = T.MathUtils.damp(remoteLift, +partner, 6, dt);
    const armsUp = Math.max(lift, remoteLift);
    root.visible = here || lift > 0.01;
    if (!root.visible) {
      framing = 0;
      d.lanSeen = false;
      return;
    }
    if (!d.lanSeen && here) {
      d.lanSeen = true;
      if (d.free && !d.lanGift)
        d.lanGift = d.stats[0] < 65 ? 1 : d.stats[3] < 75 ? 2 : 3;
      if (d.free) notify("Lan di sofa • " + gifts[d.lanGift]);
      else if (!net.active)
        notify("Lan datang! Temui dia di dekat sofa untuk digendong.");
      tone(659, 0.43, 880);
    }
    const elapsed =
      !net.active &&
      !d.free &&
      d.day === 7 &&
      d.chapter === 4 &&
      d.lanCalled < 0 &&
      d.storyAt < 450
        ? d.t - d.storyAt
        : net.active
          ? d.t
          : Math.min(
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
    const birthday =
      net.active && net.game === 25 && net.match.extra.celebration >= 0
        ? T.MathUtils.smootherstep(d.t - net.match.extra.celebration, 0, 1.95)
        : 0;
    root.position.set(1.97 - 1.28 * f, 0, 3.72 - 1.19 * f + 0.6 * birthday);
    root.rotation.y = 0.78 * (1 - f) - 0.68 * birthday;
    // Advance the walk from distance travelled, so slowing down also slows the feet.
    const cycle = f * Math.PI * 3.2;
    const swing =
      Math.sin(cycle) * T.MathUtils.smoothstep(1 - f, 0, 0.17) * (1 - armsUp);
    const sway =
      (0.004 + 0.008 * armsUp) * Math.sin(2.6 * d.t) + 0.013 * swing * swing;
    body.rotation.y = 0.065 * swing;
    body.rotation.z = 0.022 * swing + 0.018 * armsUp * Math.sin(2.6 * d.t);
    const gaze = T.MathUtils.clamp(
      Math.atan2(root.position.x - d.x, root.position.z - d.z) -
        root.rotation.y,
      -0.52,
      0.52,
    );
    const interest =
      f *
      (1 - armsUp) *
      (1 -
        T.MathUtils.smoothstep(
          Math.hypot(root.position.x - d.x, root.position.z - d.z),
          0.8,
          2,
        ));
    body.position.y = 1 + sway;
    head.rotation.x = -0.08 - 0.28 * armsUp;
    head.rotation.y = T.MathUtils.damp(
      head.rotation.y,
      T.MathUtils.lerp(0.12 * Math.sin(d.t * 1.58), gaze, interest),
      6,
      dt,
    );
    head.rotation.x -= interest * 0.24;
    eyes.forEach(
      (e) => (e.scale.y = 0.015 * Math.min(1, Math.abs((d.t % 3.7) - 2) * 12)),
    );
    legs.forEach((l, i) => (l.rotation.x = (i ? 1 : -1) * swing * 0.31));
    arms.forEach((o, i) => {
      o.rotation.x = 0.09 + 0.43 * armsUp - legs[i].rotation.x;
      o.rotation.z = (i ? 1 : -1) * 0.096;
      o.children[1].rotation.set(
        0.08 + armsUp * 1.02,
        0,
        (i ? -1 : 1) * armsUp * 0.89,
        "XYZ",
      );
    });
    const offer = (1 - armsUp) * f * (birthday === 0 ? 1 : 0);
    presents.forEach((o, i) => {
      o.visible = i === (d.free ? d.lanGift : 0) && offer > 0.01;
      o.scale.setScalar(offer);
    });
    arms[0].children[1].rotation.x += offer * 1.31;
    for (const o of presents)
      o.rotation.x = -arms[0].rotation.x - arms[0].children[1].rotation.x;
    sign.visible = armsUp < 0.12 && birthday === 0;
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
    target.copy(root.position);
    target.y = 1.18 + sway;
    target.z -= 0.323;
    function cradle(o: T.Group, weight: number) {
      o.position.lerp(target, weight);
      o.position.y += 0.18 * Math.sin(weight * Math.PI);
      o.rotation.y +=
        Math.atan2(
          Math.sin(1.23 - o.rotation.y),
          Math.cos(1.23 - o.rotation.y),
        ) * weight;
    }
    if (remoteLift > 0.002) {
      cradle(remote.cat, remoteLift);
      remote.shadow.visible = remote.tag.visible = false;
    }
    if (lift < 0.002) return;
    cradle(cat, lift);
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
  function drive(clock: number) {
    root.visible = true;
    sign.visible = false;
    bouquet.visible = false;
    root.scale.setScalar(0.84);
    root.position.set(0.39, -0.06, -0.26);
    legs.forEach((l) => (l.visible = false));
    arms.forEach((a) => {
      a.rotation.x = 1.06;
      a.children[1].rotation.x = 0.51;
    });
    head.rotation.y = 0.045 * Math.sin(clock * 1.3);
  }
  return { render, prompt, use, sync, drive, root };
}
