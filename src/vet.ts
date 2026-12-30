import { finishSerial } from "./serial";
import { contact } from "./surfaces";
import * as T from "three";
import {
  d,
  keys,
  stick,
  profile,
  save,
  notify,
  sofa,
  badge,
  earn,
  tone,
  set,
  ui,
} from "./day";
import { put, box, cyl, egg, label, kitten } from "./model";
import { lan } from "./lan";
import { woman } from "./family";
import { raize } from "./raize";
import { steeringFrame } from "./camera";

export const driving = () => d.vet === 4 || d.vet === 9 || d.vet === 10;
export const away = () => d.vet >= 4;
export const tripLength = 14;
const goals = [
  [0, 0],
  [-1.55, 0.43],
  [4.35, 9.34],
  [4.35, 9.34],
  [0, 0],
  [-2, -1],
  [0, -0.6],
  [2, -1],
  [0, 2.6],
];
const fleeing = () => d.saga === 8 && d.vet === 5 && d.clinicHide < 2;
const destination = () => (fleeing() ? [-2.46, 1.45] : goals[d.vet]);
export function faceGoal() {
  if (!d.vet || driving()) return;
  const [x, z] = destination();
  if (Math.hypot(d.x - x, d.z - z) < 0.4) return;
  d.yaw = Math.atan2(d.x - x, d.z - z);
  stick.manualUntil = performance.now() + 1500;
  stick.pitch = 0.32;
}
export function tripHint() {
  if (fleeing())
    return d.clinicHide
      ? "Jawab panggilan Melati"
      : "Bersembunyi di bawah bangku";
  if (driving())
    return (
      (d.vet === 10
        ? "Keliling kompleks bersama Lan"
        : d.vet === 4
          ? "Melati menyetir ke klinik"
          : "Pulang bersama Melati") +
      " · " +
      Math.floor((d.vetTime / tripLength) * 100) +
      "%"
    );
  const [x, z] = goals[d.vet];
  const distance = Math.hypot(x - d.x, z - d.z);
  const title = [
    "",
    "Selimut di karpet pink",
    "Raize di halaman depan",
    "Naik kursi belakang",
    "",
    "Meja pendaftaran",
    "Timbangan",
    "Dokter hewan",
    "Pintu keluar",
  ][d.vet];
  if (d.vet === 6 && d.vetTime > 0)
    return "Tetap diam · " + Math.ceil(2 - d.vetTime) + " dtk";
  if (d.vet === 7 && distance < 0.86)
    return "Meong saat hati menyala · " + d.vetBeats + "/3";
  return title + " · " + Math.ceil(distance) + " m";
}
export function stage(n: number) {
  d.vet = n;
  d.vetTime = 0;
  keys.clear();
  stick.x = stick.z = 0;
  if (n === 1) d.vetBeats = 0;
  if (n === 4 || n === 9 || n === 10) {
    d.yaw = 0;
    stick.pitch = 0.32;
    d.doors &= ~2;
  }
  if (n === 5) stick.pitch = 0.32;
  if (n === 5) Object.assign(d, { x: 0, y: 0, z: 2.45, yaw: 0 });
  if (n === 8) d.yaw = Math.PI;
  if (!n) {
    d.doors &= ~2;
    sofa();
  }
  set({ prompt: "", tick: performance.now() });
  save();
}
export function atHome() {
  if (
    !d.vet ||
    away() ||
    d.sleep ||
    d.hidden ||
    d.carried ||
    d.crate[3] === 1 ||
    d.y > 0.6
  )
    return "";
  const [x, z] = goals[d.vet];
  if (Math.hypot(d.x - x, d.z - z) > 1.04) return "";
  return d.vet === 1
    ? "Ambil selimut"
    : d.doors & 2
      ? "Naik bersama Melati"
      : "Buka pintu belakang";
}
export function board() {
  if (d.vet === 1) {
    stage(2);
    notify("Melati sudah menunggu di Raize. Keluar lewat pintu depan.");
  } else if (!(d.doors & 2)) {
    d.doors |= 2;
    stage(3);
  } else {
    d.vet = 3;
    d.vetTime = 0.001;
    keys.clear();
    set({ prompt: "" });
    notify("Melati • Selimutnya sudah di sini. Yuk, Lopi!");
  }
  tone();
}
function halo(parent: T.Object3D) {
  const g = put(parent, new T.Group());
  put(
    g,
    new T.Mesh(
      new T.TorusGeometry(0.42, 0.027, 8, 48),
      new T.MeshBasicMaterial({ color: "#ffb52d" }),
    ),
  ).rotation.x = Math.PI / 2;
  return g;
}
export function departure(scene: T.Scene) {
  const ring = halo(scene),
    blanket = put(scene, new T.Group(), -1.55, 0.04, 0.43);
  for (let j = 0; j < 3; j++)
    box(
      blanket,
      j === 1 ? "#ffe6bc" : "#ec6589",
      0,
      j * 0.047,
      0,
      0.48,
      0.052,
      0.31,
      0.023,
    );
  return () => {
    ring.visible = d.vet > 0 && !away();
    blanket.visible = d.vet === 1;
    if (ring.visible) {
      const [x, z] = goals[d.vet];
      ring.position.set(x, 0.06, z);
    }
  };
}
const teal = "#147976",
  cream = "#fff2d7",
  wood = "#cc8656",
  mint = "#81d5c1";
function sign(g: T.Group, x: number, y: number, z: number) {
  box(g, teal, x, y, z, 4, 1, 0.14, 0.06);
  label(g, "KLINIK HEWAN", x + 0.35, y, z + 0.073, 2.97, teal, "#ffffff");
  box(g, cream, x - 1.46, y, z + 0.1, 0.58, 0.15, 0.07);
  box(g, cream, x - 1.46, y, z + 0.1, 0.15, 0.58, 0.07);
}
function street(g: T.Group) {
  box(g, "#515361", 0, -0.11, -40, 11, 0.2, 140);
  for (let i = -6; i < 27; i++) box(g, cream, 0, 0, -i * 4, 0.11, 0.012, 2);
  for (const side of [-1, 1]) {
    box(g, "#8fbb69", side * 14, -0.1, -40, 19, 0.18, 140);
    box(g, "#e0c7aa", side * 5, 0.04, -40, 2.2, 0.14, 140);
    for (let i = -2; i <= 10; i++) {
      const z = -10 * i,
        x = side * 10;
      box(g, [cream, "#ebaf86", "#acd5d6"][(i + 3) % 3], x, 1.75, z, 7, 3.5, 8);
      box(g, "#994939", x, 3.6, z, 7.6, 0.36, 8.6);
      for (const j of [-2, 0, 2]) {
        box(g, wood, side * 6.49, 1.7, z + j, 0.14, 1.9, 1.6);
        box(g, "#54859a", side * 6.4, 1.7, z + j, 0.06, 1.66, 1.43);
      }
      cyl(g, wood, side * 5.35, 1.4, z + 4, 0.14, 2.7);
      egg(
        g,
        i % 2 ? "#438250" : "#74a24e",
        side * 5.35,
        3.35,
        z + 4,
        1.6,
        2,
        1.64,
      );
    }
  }
  for (const end of [0, 1]) {
    const home = put(g, new T.Group(), 0, 0, end ? -89 : 9);
    home.rotation.y = end ? 0 : Math.PI;
    box(home, cream, 0, 2, 0, 13, 4, 4);
    box(home, end ? teal : wood, 0, 4, 0, 13.6, 0.4, 5);
    for (let j = -2; j <= 2; j++)
      box(home, "#54859a", 2.35 * j, 1.25, 2.02, 2, 2.5, 0.12);
    if (end) sign(home, 0, 3.23, 2.16);
    else label(home, "Rumah Melati", 0, 3.2, 2.12, 3);
  }
  return raize(g);
}
function clinic(g: T.Group) {
  box(g, "#e7ceae", 0, -0.1, 0, 16, 0.2, 15);
  for (let j = -5; j <= 5; j++) {
    box(g, "#d5b497", j, 0.001, 0, 0.008, 0.002, 13);
    box(g, "#d5b497", 0, 0.001, j, 13, 0.002, 0.008);
  }
  for (let i = 0; i < 4; i++) {
    const wall = put(g, new T.Group());
    wall.rotation.y = (i * Math.PI) / 2;
    box(wall, cream, 0, 2.5, -5.5, 11.2, 5, 0.15);
    box(wall, mint, 0, 0.59, -5.4, 11, 1.18, 0.1);
    box(wall, teal, 0, 1.2, -5.3, 11, 0.08, 0.1);
    if (i === 0) sign(wall, 0, 2.9, -5.34);
    else if (i === 2) {
      box(wall, wood, 0, 1.33, -5.3, 2.4, 2.66, 0.16);
      label(wall, "KELUAR", 0, 2, -5.2, 1.6);
      egg(wall, cream, 0.93, 1, -5.16, 0.09);
    } else
      for (const x of [-2, 2]) {
        box(wall, wood, x, 2.19, -5.22, 2.55, 2.4, 0.14);
        box(wall, "#93cde2", x, 2.19, -5.13, 2.35, 2.2, 0.14);
        box(wall, cream, x, 2.19, -5, 0.075, 2.24, 0.09);
      }
  }
  for (const side of [-1, 1]) {
    cyl(g, wood, side * 3.59, 0.32, -3.6, 0.38, 0.64);
    for (let j = -2; j <= 2; j++)
      egg(
        g,
        "#4f9866",
        side * 3.59 + 0.14 * j,
        0.96,
        -3.6,
        0.18,
        0.66,
        0.21,
      ).rotation.z = -j * 0.44;
    box(g, teal, side * 4, 0.31, 0.3, 0.92, 0.51, 3.3, 0.14);
    box(g, mint, side * 4.39, 0.74, 0.3, 0.25, 0.93, 3.3, 0.11);
  }
  box(g, wood, -2, 0.53, -2.4, 2, 1.06, 0.78, 0.1);
  box(g, teal, -2, 1.08, -2.4, 2.12, 0.12, 0.9, 0.05);
  label(g, "DAFTAR", -2, 0.65, -2, 1.46);
  box(g, cream, 0, 0.057, -0.6, 1, 0.11, 0.95, 0.055);
  box(g, teal, 0, 0.11, -0.6, 0.84, 0.04, 0.78, 0.02);
  label(g, "kg", 0, 0.22, -1.09, 0.5, teal, "white");
  box(g, "#ec6589", 2, 0.02, -1, 1.45, 0.035, 1.31, 0.015);
  for (const x of [1.4, 2.6])
    box(g, "#ffe6bc", x, 0.038, -1, 0.056, 0.004, 1.26);
  contact(g, 2, 0.008, -2.28, 0.77, 0.57);
  contact(g, 0.8, 0.008, -2.64, 0.77, 0.57);
  contact(g, -2, 0.006, -2.4, 3.6, 2);
  if (d.saga === 8) {
    box(g, teal, -2.46, 0.67, 1.45, 1.62, 0.12, 1.16, 0.055);
    for (const x of [-3.18, -1.74])
      for (const z of [1, 1.9]) box(g, wood, x, 0.32, z, 0.084, 0.64, 0.084);
  }
  const doc = woman(g, true),
    owner = woman(g);
  doc.root.visible = owner.root.visible = true;
  doc.root.position.set(2, 0, -2.28);
  owner.root.position.set(0.8, 0, -2.64);
  doc.root.rotation.y = Math.PI;
  owner.root.rotation.y = -2.8;
  const heart = label(
    g,
    "♥",
    2.49,
    1.35,
    -2.05,
    1.38,
    "transparent",
    "#ee3465",
  );
  return { doc, owner, heart, ring: halo(g), cat: kitten(g) };
}

export function travel(scene: T.Scene, camera: T.Camera) {
  const home = scene.children.map((obj) => [obj, obj.visible] as const);
  const bg = scene.background,
    fog = scene.fog;
  const root = put(scene, new T.Group()),
    road = put(root, new T.Group()),
    room = put(root, new T.Group());
  const car = street(road),
    { doc, owner, heart, cat, ring } = clinic(room);
  const driver = woman(car.car);
  let lanDriver: ReturnType<typeof lan> | undefined;
  driver.root.scale.setScalar(0.87);
  driver.root.position.set(0.39, -0.055, -0.26);
  const passengers = [
    kitten(car.car, false, true),
    kitten(car.car, true, true),
  ];
  passengers.forEach((k, i) => {
    k.root.position.set(i ? 0.39 : -0.39, 0.73, 0.7);
    k.root.rotation.y = i ? -0.7 : 0.7;
  });
  const shade = contact(room, 0, 0.01, 0, 0.56, 0.8);
  const steer = steeringFrame();
  const sky = new T.Color("#c1e5f5"),
    haze = new T.Fog("#dbeaf0", 12, 31);
  put(root, new T.HemisphereLight(0xfff7ee, 0xffecd4, 1.7));
  put(root, new T.DirectionalLight(0xffedcb, 1.86), 4, 8, 3);
  let active = false,
    clock = 0,
    angle = 0,
    voice = -1,
    view = 0;
  function display(on: boolean) {
    if (on === active) return;
    active = on;
    for (const [obj, visible] of home) obj.visible = !on && visible;
    root.visible = on;
    scene.background = on ? sky : bg;
    scene.fog = on ? haze : fog;
  }
  function frame(dt: number) {
    display(true);
    clock += dt;
    room.visible = !driving();
    road.visible = driving();
    const turn = +keys.has("ArrowLeft") - +keys.has("ArrowRight");
    if (turn) {
      d.yaw += turn * dt * 2.64;
      stick.manualUntil = performance.now() + 1100;
    }
    const use = keys.delete("KeyE"),
      meow = keys.delete("KeyF");
    let prompt = "";
    if (driving()) {
      d.vetTime += dt;
      const back = d.vet === 9;
      const u = T.MathUtils.smootherstep(d.vetTime, 0, tripLength);
      const distance = u * 80;
      const z = back ? distance - 80 : -distance;
      const heading = back ? Math.PI : 0;
      const lane = (back ? 1 : -1) * 1.38 * Math.sin(Math.PI * u);
      car.car.position.set(lane, 0, z);
      car.car.rotation.y = heading;
      car(dt, 0);
      driver.root.visible = d.vet !== 10;
      if (d.vet === 10) {
        lanDriver ??= lan(car.car);
        lanDriver.drive(clock);
      } else {
        if (lanDriver) lanDriver.root.visible = false;
        driver.drive(clock);
      }
      passengers.forEach((k) => k.animate(clock, 0, dt, false, "", false));
      if (
        d.vetTime > 3 &&
        d.vetTime < 6 &&
        !profile.steady &&
        Math.abs(d.yaw) < 0.01
      ) {
        const weight =
          T.MathUtils.smootherstep(d.vetTime, 3, 3.6) *
          (1 - T.MathUtils.smootherstep(d.vetTime, 5.4, 6));
        camera.userData.cabin = weight;
      } else camera.userData.cabin = 0;
      for (const wheel of car.wheels) wheel.rotation.x = -distance / 0.329;
      const look =
        heading +
        d.yaw +
        (profile.steady ? 0 : 0.95 * Math.exp(-0.39 * d.vetTime));
      camera.position.set(
        T.MathUtils.clamp(lane + Math.sin(look) * 5.55, -4.7, 4.7),
        1.4 + stick.pitch * 3,
        z + Math.cos(look) * 5.55,
      );
      camera.lookAt(lane, 1.04, z);
      if (camera.userData.cabin) {
        const q = camera.quaternion.clone(),
          v = camera.position.clone();
        camera.position.set(lane, 1.34, z + (back ? 0.58 : -0.58));
        camera.lookAt(lane, 1.03, z + (back ? -0.72 : 0.72));
        camera.position.lerp(v, 1 - camera.userData.cabin);
        camera.quaternion.slerp(q, 1 - camera.userData.cabin);
      }
      if (d.vetTime > 2) prompt = "Lewati perjalanan";
      if (d.vetTime >= tripLength || (use && prompt)) {
        if (d.vet === 10) {
          d.vet = 0;
          d.vetTime = 0;
          d.yaw = Math.PI;
          d.lanSeen = true;
          keys.clear();
          stick.x = stick.z = 0;
          camera.userData.cabin = 0;
          set({ prompt: "", tick: performance.now() });
          notify("Lan • Sudah sampai. Tadi kamu lihat burung di jalan?");
          return;
        }
        if (back) {
          const pay = !d.saga && !d.free && profile.vetDay < d.day;
          stage(0);
          if (pay) {
            profile.vetDay = d.day;
            earn(40);
            badge("Pasien pemberani");
          }
          notify("Melati • Sudah di rumah, Lopi!" + (pay ? " +40 koin" : ""));
        } else {
          if (d.saga === 7) {
            finishSerial();
            return;
          }
          stage(5);
          angle = view = 0;
          notify("Melati • Yuk, daftar dulu di meja sebelah kiri.");
        }
        return;
      }
    } else {
      const a = +keys.has("KeyD") - +keys.has("KeyA") || stick.x;
      const b =
        +(keys.has("KeyW") || keys.has("ArrowUp")) -
          +(keys.has("KeyS") || keys.has("ArrowDown")) || -stick.z;
      const yaw = steer(a, b, dt, false),
        len = Math.hypot(a, b),
        speed = Math.min(1, len) * (keys.has("ShiftLeft") ? 2.5 : 1.55);
      const dx = a * Math.cos(yaw) - b * Math.sin(yaw),
        dz = -a * Math.sin(yaw) - b * Math.cos(yaw);
      const step = (speed * dt) / (len || 1);
      d.x = T.MathUtils.clamp(d.x + dx * step, -3.04, 3.04);
      d.z = T.MathUtils.clamp(d.z + dz * step, -1.65, 3.17);
      if (len > 0.01) {
        const delta = Math.atan2(-dx, -dz) - angle;
        angle +=
          Math.atan2(Math.sin(delta), Math.cos(delta)) *
          (1 - Math.exp(-dt * 12));
      }
      const [gx, gz] = destination();
      const dist = Math.hypot(gx - d.x, gz - d.z);
      const scale = Math.hypot(d.x, d.z + 0.6);
      const h =
        0.041 *
          (1 -
            T.MathUtils.smoothstep(
              Math.max(Math.abs(d.x - 2), Math.abs(d.z + 1)),
              0.57,
              0.73,
            )) +
        0.14 * (1 - T.MathUtils.smoothstep(scale, 0.4, 0.65));
      cat.root.position.set(d.x, h, d.z);
      cat.root.rotation.y = angle;
      shade.position.set(d.x, h + 0.006, d.z);
      shade.rotation.z = angle;
      cat.animate(clock, speed, dt, false, voice > clock ? "Meong" : "", false);
      doc.wave(d.vet === 5 ? clock : 0, 0);
      owner.wave(d.vet === 8 ? clock : 0, 0);
      ring.position.set(gx, d.vet === 6 ? 0.15 : 0.045, gz);
      ring.scale.setScalar(0.97 + 0.055 * Math.sin(clock * 4));
      // Keep the cue open until the player responds, including on slow touchscreens.
      if (d.vet === 7) d.vetTime = Math.max(0, d.vetTime - dt);
      const lit = d.vet === 7 && d.vetTime === 0;
      heart.visible = d.vet === 7;
      heart.scale.setScalar(lit ? 0.94 + 0.07 * Math.sin(clock * 6) : 0.48);
      heart.quaternion.copy(camera.quaternion);
      if (meow || (use && d.vet === 7)) {
        tone(425, 0.48, 810);
        voice = clock + 0.48;
      }
      if (fleeing()) {
        if (dist > 0.6) d.clinicHide = 0;
        else if (!d.clinicHide) {
          prompt = "Sembunyi di bawah bangku";
          if (use) {
            d.clinicHide = 1;
            notify("Melati • Pi? Aku di sini. Meong kalau kamu dengar.");
            save();
          }
        } else {
          prompt = "Jawab Melati";
          if (meow || use) {
            d.clinicHide = 2;
            notify("Melati • Ketemu! Daftar dulu, aku temani sampai selesai.");
            save();
          }
        }
      } else if (d.vet === 5 && dist < 0.85) {
        prompt = "Daftarkan Lopi";
        if (use) {
          stage(6);
          notify("Dokter • Lopi, coba berdiri di lingkaran tengah.");
          return;
        }
      } else if (d.vet === 6) {
        d.vetTime = scale < 0.43 && len < 0.04 ? d.vetTime + dt : 0;
        if (d.vetTime >= 2) {
          stage(7);

          tone();
          notify("Dokter • Bagus! Duduk di selimutmu, ya.");
          return;
        }
      } else if (d.vet === 7 && dist < 0.86) {
        prompt = lit ? "♥ Meong" : "Tunggu hati besar";
        if ((use || meow) && lit) {
          d.vetTime = 1.15;
          prompt = "Tunggu hati besar";
          heart.scale.setScalar(0.48);
          d.vetBeats++;
          tone(760, 0.22, 1080);
          if (d.vetBeats === 3) {
            stage(8);
            notify(
              "Melati • Pintar sekali! Ayo pulang, Iwing sudah menunggu di mobil.",
            );
            return;
          }
          save();
        }
      } else if (d.vet === 8 && dist < 0.9) {
        prompt = "Pulang naik Raize";
        if (use) {
          stage(9);
          return;
        }
      }
      const delta = d.yaw - view;
      view +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 10));
      const radius = 2.85;
      camera.position.set(
        T.MathUtils.clamp(d.x + Math.sin(view) * radius, -4.83, 4.83),
        1.14 + stick.pitch * 1.38,
        T.MathUtils.clamp(d.z + Math.cos(view) * radius, -4.8, 4.8),
      );
      if (fleeing() && dist < 0.6) {
        camera.position.set(-2.46, 0.42, 2.82);
        camera.lookAt(-2.46, 0.24, 1.45);
      } else camera.lookAt(d.x, 0.88, d.z);
    }
    if (ui.getState().prompt !== prompt) set({ prompt });
  }
  return { frame, restore: () => display(false) };
}
