import * as T from "three";
import { d, profile, relationship, notify, badge } from "./day";
import { net, visualPose } from "./online";
import { objective, patrol, lava } from "./adventures";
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
export function dailyRoute() {
  let x = 1.97,
    z = 3,
    react = 0,
    last = -20,
    seen = 0,
    target = [x, z],
    phase = 0;
  return (dt: number) => {
    const act = dailyActivity(d.t);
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
    phase += Math.min(1, len * 5) * dt;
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
    return {
      x,
      z,
      act,
      phase,
      pet,
      heading: pet ? Math.atan2(x - d.x, z - d.z) : Math.atan2(-dx, -dz),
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
  return (t: number, cat: T.Group) => {
    const other = visualPose(),
      actors = [net.local, other];
    lavaPlane.visible = g === 16 && lava(t);
    danger.visible = g === 14 || g === 18;
    if (danger.visible) {
      const [x, , z] = patrol(t);
      danger.position.set(x, 0.052, z);
    }
    if (g === 15) {
      const p = net.host ? other : net.local;
      if (!net.host) cat.visible = false;
      props.forEach((o, i) => {
        o.visible = i === p.disguise;
        o.position.set(p.x, p.y, p.z);
      });
    }
    if (g === 23 && net.host) cat.visible = false;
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
        outsider.animate(t, 1, 0.016, false, "", false);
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
