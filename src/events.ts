import * as T from "three";
import { d, profile, relationship, notify, badge } from "./day";
import { net, visualPose } from "./online";
import { tokens } from "./story";
import { objective, patrol, lava, supplies } from "./adventures";
import { egg, box, cyl, put, kitten } from "./model";

export const roaming = () => d.free || (net.active && net.game === 12);
export function dailyActivity(t: number) {
  const minutes = (300 + t) % 1440;
  if (minutes < 360 || minutes >= 1320) return "Tidur";
  if (minutes < 390) return "Bangun pagi";
  if (minutes < 420) return "Memberi makan";
  if (minutes < 480) return "Memasak";
  if (minutes < 1020) return "Bekerja";
  if (minutes < 1080) return "Pulang kerja";
  if (minutes < 1140) return "Merapikan rumah";
  if (minutes < 1200) return "Menonton TV";
  return "Bermain dengan kucing";
}
export function dailyRoute(cleanup = true) {
  let x = 1.97,
    z = 3,
    react = 0,
    last = -20,
    seen = 0,
    target = [x, z],
    phase = 0,
    stride = 0,
    heading = 0;
  const stairs = [
    [3, 0, 2.8],
    [5, 0, 2.9],
    [6.95, 0, 2.92],
    [6.95, 0, 2.5],
    [6.95, 3, -2.78],
    [6.95, 3, -3.36],
    [5.6, 3, -3.36],
    [5.6, 3, -0.36],
    [0.02, 3, -0.36],
  ];
  let y = 0,
    job = -1,
    pause = 0,
    upstairs = false;
  const route: number[][] = [];
  return (dt: number) => {
    const act = dailyActivity(d.t);
    if (cleanup && d.free && !net.active) {
      if (job < 0 && !route.length && act !== "Bekerja" && act !== "Tidur") {
        job = d.objects.findIndex(
          (p, i) => p?.[7] === 2 && !d.cleaned.includes(i),
        );
        if (job >= 0) {
          const [px, py, pz] = d.objects[job];
          seen = d.fallen.length;
          upstairs = py >= 2.9;
          if (upstairs) route.push(...stairs);
          route.push(
            upstairs
              ? [
                  T.MathUtils.clamp(px, -1.19, -0.48),
                  3,
                  T.MathUtils.clamp(pz + 0.52, -3.22, -0.58),
                ]
              : [px, 0, pz + 0.54],
          );
          pause = 0.85;
          notify("Melati • Suara apa itu? Lopi, tunggu di sana.");
        }
      }
      if (job >= 0 || route.length) {
        const p = d.objects[job];
        const [gx, gy, gz] = route[0] ?? [x, y, z];
        const dx = gx - x,
          dz = gz - z,
          dy = gy - y;
        const len = Math.hypot(dx, dy, dz);
        const step = Math.min(len, dt * (dy ? 1.06 : 1.47));
        const cleaning = job >= 0 && !route.length;
        const aim =
          cleaning || pause > 0
            ? Math.atan2(x - p[0], z - p[2])
            : Math.atan2(-dx, -dz);
        heading +=
          Math.atan2(Math.sin(aim - heading), Math.cos(aim - heading)) *
          (1 - Math.exp(-dt * 8));
        const walk = !cleaning && pause <= 0;
        stride = T.MathUtils.damp(stride, walk ? 1 : 0, 10, dt);
        if (pause > 0) pause -= dt;
        else if (walk) {
          const k = step / Math.max(0.00001, len);
          x += dx * k;
          y += dy * k;
          z += dz * k;
          phase += step;
          if (len <= step) route.shift();
        } else {
          if (d.sweeping < 0)
            notify("Melati • Awas, ada pecahan. Biar aku sapu dulu.");
          d.sweeping = job;
          d.sweepProgress = Math.min(1, d.sweepProgress + dt / 3.4);
          if (d.sweepProgress >= 1) {
            d.cleaned.push(job);
            d.sweeping = job = -1;
            d.sweepProgress = 0;
            if (upstairs) route.push(...[...stairs].reverse());
            notify("Melati • Sudah aman. Yuk, main lagi!");
          }
        }
        d.chore = cleaning
          ? "Menyapu pecahan"
          : job < 0
            ? "Kembali ke bawah"
            : pause > 0
              ? "Mendengar benturan"
              : "Memeriksa pecahan";
        return { x, y, z, act: d.chore, phase, heading, stride, pet: false };
      }
      d.chore = "";
    }
    if (seen < d.fallen.length) {
      seen = d.fallen.length;
      target =
        d.fallen.at(-1) === "gelas"
          ? [-1.14, -2.35]
          : d.fallen.at(-1) === "tisu"
            ? [-2.77, 1.38]
            : [2.41, -2.55];
      react = d.t + 9;
      if (act !== "Bekerja" && act !== "Tidur")
        notify("Melati mendengar sesuatu jatuh!");
    }
    const goal =
      react > d.t
        ? target
        : act === "Memasak" || act === "Memberi makan"
          ? [-1.32, -2.21]
          : act === "Menonton TV"
            ? [-1.37, 1.45]
            : act === "Merapikan rumah"
              ? [Math.sin(d.t * 0.45) * 1.75, 0.8 + Math.cos(d.t * 0.45)]
              : act === "Bermain dengan kucing"
                ? [0.32, 1.37]
                : [1.93, 3.25];
    const dx = goal[0] - x,
      dz = goal[1] - z,
      len = Math.hypot(dx, dz),
      k = Math.min(1, (dt * 1.1) / Math.max(0.001, len));
    x += dx * k;
    z += dz * k;
    phase += len * k;
    stride = T.MathUtils.damp(stride, Math.min(1, len * 5), 10, dt);
    const near = Math.hypot(d.x - x, d.z - z) < 1.55 && d.y < 0.48;
    const pet = near && d.t - last < 3;
    if (
      near &&
      d.t - d.meowAt < 0.4 &&
      d.t - last > 5 &&
      act !== "Bekerja" &&
      act !== "Tidur"
    ) {
      last = d.t;
      relationship(0, 1);
      notify("Melati • Sini, sayang!");
    }
    if (pet || len > 0.015) {
      const aim = pet ? Math.atan2(x - d.x, z - d.z) : Math.atan2(-dx, -dz);
      heading +=
        Math.atan2(Math.sin(aim - heading), Math.cos(aim - heading)) *
        (1 - Math.exp(-dt * 8));
    }
    return {
      x,
      y,
      z,
      act,
      phase,
      pet,
      heading,
      stride,
    };
  };
}
export function eventModels(scene: T.Scene) {
  const g = net.active ? net.game : -1;
  const mouse = put(scene, new T.Group());
  const props = [
    put(scene, new T.Group()),
    put(scene, new T.Group()),
    put(scene, new T.Group()),
  ];
  const fish = put(scene, new T.Group());
  let outsider: ReturnType<typeof kitten> | undefined;
  if (g === 20) {
    egg(mouse, "#867e86", 0, 0.077, 0, 0.095, 0.078, 0.149);
    for (const i of [-1, 1]) {
      egg(mouse, "#f9a9a6", i * 0.064, 0.14, -0.06, 0.043);
      egg(mouse, "#33242a", i * 0.044, 0.09, -0.116, 0.016);
    }
    egg(mouse, "#ef778a", 0, 0.073, -0.151, 0.021);
  }
  if (g === 21) outsider = kitten(scene, true, true);
  const stray =
    g < 0 && !d.free && d.day === 6 ? kitten(scene, true, true) : null;
  if (stray) stray.root.scale.setScalar(0.79);
  if (g === 15) {
    box(props[0], "#b57b40", 0, 0.206, 0, 0.54, 0.42, 0.54, 0.022);
    box(props[0], "#f4cf98", 0, 0.418, 0, 0.12, 0.01, 0.54);
    box(props[1], "#de849a", 0, 0.125, 0, 0.54, 0.25, 0.52, 0.106);
    cyl(props[2], "#b45a3e", 0, 0.153, 0, 0.176, 0.306);
    for (let i = 0; i < 7; i++)
      egg(
        props[2],
        "#45814f",
        0.115 * Math.sin(i),
        0.42,
        0.115 * Math.cos(i),
        0.083,
        0.177,
        0.082,
      );
  }
  if (g === 18) {
    egg(fish, "#79aece", 0, 0, 0, 0.16, 0.082, 0.058);
    egg(fish, "#73abbc", 0.17, 0, 0, 0.055, 0.098, 0.029);
    egg(fish, "#2b3553", -0.09, 0.015, 0.055, 0.015);
  }
  const lavaPlane = put(
    scene,
    new T.Mesh(
      new T.PlaneGeometry(16, 30),
      new T.MeshBasicMaterial({
        color: "#ff3a12",
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      }),
    ),
    2,
    0.065,
    10,
  );
  lavaPlane.rotation.x = -Math.PI / 2;
  const danger = put(
    scene,
    new T.Mesh(
      new T.RingGeometry(0.81, 0.9, 40),
      new T.MeshBasicMaterial({ color: "#fc254e", side: T.DoubleSide }),
    ),
  );
  danger.rotation.x = -Math.PI / 2;
  const pillows =
    g === 19
      ? [0, 1].map((i) =>
          box(
            scene,
            i ? "#86c5cb" : "#f08ba3",
            0,
            0,
            0,
            0.31,
            0.16,
            0.21,
            0.062,
          ),
        )
      : [];
  const parcels =
    g >= 26 && g <= 28
      ? [0, 1].map((i) => {
          const bag = put(scene, new T.Group());
          const paint = i ? "#ff8556" : "#36b2aa";
          if (g === 27) {
            const gold = "#ffb630";
            put(
              bag,
              new T.Mesh(
                new T.TorusGeometry(0.049, 0.016, 8, 20),
                new T.MeshStandardMaterial({ color: gold }),
              ),
              0,
              0.047,
            );
            box(bag, gold, 0, -0.048, 0, 0.028, 0.12, 0.022);
            box(bag, gold, 0.019, -0.096, 0, 0.05, 0.025, 0.023);
          } else {
            box(bag, paint, 0, 0, 0, 0.202, 0.15, 0.122, 0.029);
            box(bag, "#fff1cb", 0, 0.028, 0, 0.207, 0.02, 0.127);
            put(
              bag,
              new T.Mesh(
                new T.TorusGeometry(0.038, 0.01, 8, 20),
                new T.MeshStandardMaterial({ color: paint }),
              ),
              0,
              0.091,
            );
            if (g === 28) {
              for (const sign of [-1, 1]) {
                box(bag, "white", 0, -0.021, sign * 0.063, 0.063, 0.018, 0.008);
                box(bag, "white", 0, -0.021, sign * 0.063, 0.018, 0.064, 0.008);
              }
            }
          }
          return bag;
        })
      : [];
  const props25 = g === 25 ? tokens(scene) : null;
  if (props25) props25.root.children.forEach((o) => (o.visible = false));
  return (t: number, cat: T.Group, dt: number) => {
    if (stray) {
      const elapsed = t - d.storyAt;
      const k =
        d.chapter < 3
          ? 0
          : d.chapter === 4
            ? 1
            : T.MathUtils.smootherstep(elapsed, 0, 5);
      stray.root.visible = !d.morning && d.z > 3;
      stray.root.position.set(-0.65 + 2.02 * k, 0.031, 11.64 + 3.22 * k);
      stray.root.rotation.y = k === 1 ? -2.31 : k === 0 ? -0.23 : -2.58;
      stray.animate(
        t,
        k > 0 && k < 1 ? 1 : 0,
        dt,
        false,
        d.chapter === 4 ? "Makan" : "",
        false,
      );
    }
    const other = visualPose(),
      actors = [net.local, other];
    parcels.forEach((bag, i) => {
      const e = net.match.extra,
        p = i === net.slot ? net.local : other;
      bag.visible = !e.delivered[i];
      if (e.carrying[i]) {
        bag.scale.setScalar(0.68);
        bag.position.set(
          p.x - 0.315 * Math.sin(p.a),
          p.y + 0.183,
          p.z - 0.315 * Math.cos(p.a),
        );
        bag.rotation.y = p.a;
        bag.rotation.z = 0.095 * p.v * Math.sin(t * 11);
      } else {
        const spot = objective(g, net.match, i);
        if (spot)
          bag.position.set(
            spot[0],
            spot[1] + 0.24 + 0.03 * Math.sin(t * 3),
            spot[2],
          );
        bag.rotation.y = t * 1.6;
      }
    });
    if (props25) {
      const e = net.match.extra;
      [props25.flower, props25.bow].forEach((o, i) => {
        const p = actors[i === net.slot ? 0 : 1],
          [x, y, z] = supplies[i];
        o.visible = !e.delivered[i];
        o.scale.setScalar(e.carrying[i] ? 0.58 : 1);
        if (e.carrying[i])
          o.position.set(
            p.x - 0.31 * Math.sin(p.a),
            p.y + 0.218,
            p.z - 0.31 * Math.cos(p.a),
          );
        else o.position.set(x, y + 0.25 + 0.023 * Math.sin(t * 3), z);
        o.rotation.y = d.yaw;
      });
      props25.gift.visible = e.stage === 2;
      const u =
        e.celebration < 0
          ? 0
          : T.MathUtils.smootherstep(t - e.celebration, 0.34, 2.65);
      props25.gift.scale.setScalar(
        T.MathUtils.smootherstep(t - e.wrapped, 0, 0.56),
      );
      props25.gift.position.set(
        0.99 + u * 0.84,
        0.118 + 0.29 * Math.sin(Math.PI * u),
        2.19 + 0.44 * u,
      );
      props25.gift.rotation.y = 0.28 + u * 1.23;
    }
    lavaPlane.visible = g === 16 && lava(t);
    danger.visible = g === 14 || g === 18;
    if (danger.visible) {
      const [x, , z] = patrol(t);
      danger.position.set(x, 0.052, z);
    }
    if (g === 15) {
      const p = net.slot === net.match.seeker ? other : net.local;
      if (net.slot !== net.match.seeker) cat.visible = false;
      props.forEach((o, i) => {
        o.visible = i === p.disguise;
        o.position.set(p.x, p.y, p.z);
      });
    }
    if (g === 23 && net.slot === net.match.seeker) cat.visible = false;
    const goal = objective(g, net.match, net.slot);
    if (goal) {
      const [x, y, z] = goal;
      if (g === 20) {
        mouse.position.set(x, y + 0.018, z);
        mouse.rotation.y = Math.atan2(
          1.4 * 1.13 * Math.sin(t * 1.13),
          -2.68 * 0.86 * Math.cos(t * 0.86),
        );
      }
      if (outsider) {
        outsider.root.position.set(x, 0, z);
        outsider.root.rotation.y = t;
        outsider.animate(t, 1, dt, false, "", false);
      }
      if (g === 18) {
        const held = net.match.extra.carrying[net.slot];
        fish.position.set(
          held ? d.x : x,
          held ? d.y + 0.43 : 0.22,
          held ? d.z : z,
        );
      }
    }
    pillows.forEach((o, i) => {
      const p = actors[i];
      o.position.set(
        p.x - 0.21 * Math.sin(p.a),
        p.y + 0.29,
        p.z - 0.21 * Math.cos(p.a),
      );
      o.rotation.y = p.a;
      o.rotation.x = p.act === "Pukul bantal" ? Math.sin(t * 19) : 0;
    });
  };
}
