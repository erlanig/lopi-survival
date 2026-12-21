import * as T from "three";
import { house } from "./house";
import { kitten, put, cyl } from "./model";
import {
  ui,
  set,
  d,
  advance,
  keys,
  stick,
  profile,
  interact,
  tone,
  sofa,
} from "./day";
export function game(scene: T.Scene, camera: T.Camera) {
  scene.background = new T.Color("#ffd7ae");
  const world = house(scene),
    cat = kitten(scene);
  const sun = put(scene, new T.DirectionalLight("#ffe2bd", 2.2), 4, 6, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, bottom: -6, top: 6 });
  sun.shadow.normalBias = 0.008;
  scene.add(new T.HemisphereLight("#fff5ed", "#f8c4ba", 1.94));
  put(scene, new T.PointLight("#ff95ba", 1.6, 2), 2.34, 1, -3.8);
  const mark = cyl(scene, "#ff5487", 0, 0, 0, 0.113, 0.012);
  const shadow = cyl(scene, "#513127", 0, 0, 0, 0.13, 0.002);
  shadow.material.transparent = true;
  shadow.material.opacity = 0.23;
  shadow.scale.z *= 1.5;
  shadow.castShadow = false;
  let cameraPitch = 0.8;
  let vy = 0,
    ground = true,
    buffer = 0,
    last = "",
    hold = false,
    action = "",
    until = 0,
    robotClock = 0,
    dist = 1.55,
    angle = 0,
    speed = 0,
    flight = 0,
    vx = 0,
    vz = 0;
  const inside = (
    o: (typeof world.walls)[number],
    x: number,
    z: number,
    r = 0.13,
  ) => Math.abs(x - o.x) < o.w / 2 + r && Math.abs(z - o.z) < o.l / 2 + r;
  const free = (x: number, y: number, z: number, r = 0.13, h = 0.262) =>
    !world.walls.some(
      (o) => inside(o, x, z, r) && o.b < y + h && o.h > y + 0.001,
    );
  const floor = (x: number, y: number, z: number) =>
    world.walls.reduce(
      (v, o) => (inside(o, x, z) && o.h <= y + 0.002 ? Math.max(o.h, v) : v),
      0,
    );
  const focus = new T.Vector3();
  function step(dt: number) {
    const sin = Math.sin(d.yaw),
      cos = Math.cos(d.yaw);
    const a = +keys.has("KeyD") - +keys.has("KeyA") + stick.x,
      b = +keys.has("KeyW") - +keys.has("KeyS") - stick.z;
    const mag = Math.hypot(a, b),
      run =
        (keys.has("ShiftLeft") ||
          keys.has("ShiftRight") ||
          Math.hypot(stick.x, stick.z) > 0.91) &&
        d.stats[2] >= 15 &&
        mag > 0 &&
        !d.sleep;
    const dx = (a * cos - b * sin) / Math.max(1, mag),
      dz = (-a * sin - b * cos) / Math.max(1, mag);
    speed = d.sleep ? 0 : Math.min(1, mag) * (run ? 2.25 : 1.15);
    if (speed)
      angle +=
        Math.atan2(
          Math.sin(Math.atan2(-dx, -dz) - angle),
          Math.cos(Math.atan2(-dx, -dz) - angle),
        ) * 0.22;
    if (keys.delete("JumpTap") && !d.sleep) hold = true;
    const jump = keys.has("Space") && !d.sleep;
    mark.visible = false;
    if (ground && (jump || hold)) {
      const sx = mag ? dx : -sin,
        sz = mag ? dz : -cos;
      for (let i = 0.32; i <= 1.31; i += 0.07) {
        const x = d.x + sx * i,
          z = d.z + sz * i,
          h = floor(x, d.y + 0.85, z);
        if (
          h <= d.y + 0.04 ||
          !free(x, h, z) ||
          !world.walls.some((o) => inside(o, x, z, -0.065) && o.h === h)
        )
          continue;
        let safe = true;
        for (let j = 1; j < 16; j++) {
          const t = j / 16;
          if (
            !free(
              d.x + sx * i * t,
              d.y + 4 * t * (1 - t) * 0.99 + (h - d.y) * t * t,
              d.z + sz * i * t,
              0.07,
            )
          ) {
            safe = false;
            break;
          }
        }
        if (safe) {
          mark.visible = true;
          mark.position.set(x, h + 0.015, z);
          break;
        }
      }
      if (!jump && hold) {
        vy = 5.25;
        ground = false;
        tone(510, 0.15, 860);
        if (mark.visible) {
          flight =
            (vy + Math.sqrt(vy * vy - 28 * (mark.position.y - 0.015 - d.y))) /
            14;
          vx = (mark.position.x - d.x) / flight;
          vz = (mark.position.z - d.z) / flight;
        }
      }
    }
    hold = jump;
    const mx = d.x + (flight > 0 ? vx : dx * speed) * dt,
      mz = d.z + (flight > 0 ? vz : dz * speed) * dt;
    if (free(mx, d.y, d.z)) d.x = mx;
    if (free(d.x, d.y, mz)) d.z = mz;
    const base = floor(d.x, d.y, d.z);
    vy -= 14 * dt;
    const y = d.y + vy * dt;
    if (vy > 0 && !free(d.x, y, d.z)) vy = 0;
    else d.y = Math.max(base, y);
    ground = d.y <= base + 0.0001;
    if (ground) {
      vy = 0;
      flight = 0;
    }
    if (d.y < -0.2 || !Number.isFinite(d.x)) sofa();
    let near = "",
      best = 0.68;
    for (const [id, x, y, z] of world.items) {
      if (
        d.fallen.includes(id) ||
        (id === "Ambil" && (d.t < 240 || d.mouse)) ||
        (id === "Tidur" && d.y < 0.44) ||
        (id === "Ketik" && d.y < 0.73)
      )
        continue;
      const n = Math.hypot(x - d.x, z - d.z, 2 * (d.y - y));
      if (n < best && free((x + d.x) / 2, d.y, (z + d.z) / 2, 0.01)) {
        best = n;
        near = id === "Ketik" && d.keys === 3 ? "Tidur" : id;
      }
    }
    if (d.sleep) near = "Bangun";
    if (keys.delete("KeyE") && near) {
      if (near === "Bangun") d.sleep = 0;
      else {
        interact(near);
        action = near;
        until = d.t + 0.64;
      }
    }
    if (keys.delete("KeyF")) {
      tone(425, 0.53, 810);
      tone(650, 0.7, 365, 0.034);
      action = "Meong";
      until = d.t + 0.55;
    }
    if (near !== last || ui.getState().prompt !== near) {
      last = near;
      set({ prompt: near });
    }
    if (d.t >= 120 && d.t - d.hit > 1.8) robotClock += dt;
    world.robot.position.set(
      Math.sin(robotClock * 0.72) * 2.6,
      0,
      0.42 + Math.cos(robotClock * 1.44) * 0.36,
    );
    advance(dt, run, world.robot.position.x, world.robot.position.z);
  }
  return (dt: number) => {
    if (ui.getState().mode !== "play" || document.hidden) {
      hold = false;
      return;
    }
    buffer += Math.min(dt, 0.5);
    while (buffer >= 1 / 60 && ui.getState().mode === "play") {
      step(1 / 60);
      buffer -= 1 / 60;
    }
    const { x, y, z, yaw, t } = d;
    world.update();
    cat.root.position.set(x, y, z);
    cat.root.rotation.y = angle;
    cat.animate(
      t,
      speed,
      dt,
      !ground,
      t < until ? action : "",
      hold || !free(x, y, z, 0.12, 0.4),
    );
    world.ball.position.x =
      0.93 +
      (action === "Main" && t < until ? 0.5 * Math.sin((until - t) * 4.9) : 0);
    shadow.position.set(x, floor(x, y, z) + (y < 0.04 ? 0.035 : 0.003), z);
    sun.intensity = t > 360 ? 1.12 : 2.2;
    sun.castShadow = profile.quality;
    const low = !free(x, y, z, 0.08, 0.65);
    const target = y + (low ? 0.16 : 0.26);
    focus.set(
      x,
      profile.steady
        ? target
        : focus.y + (target - focus.y) * Math.min(1, dt * 11),
      z,
    );
    let pitch = low ? 0 : stick.pitch;
    if (!low)
      for (let h = 0.18; h < 1.55; h += 0.06) {
        const px = x + Math.sin(yaw) * h,
          pz = z + Math.cos(yaw) * h;
        const height = floor(px, y + 1.05, pz);
        if (height > focus.y - 0.04)
          pitch = Math.max(
            pitch,
            Math.min(1.12, Math.atan2(height - focus.y + 0.105, h)),
          );
      }
    cameraPitch += (pitch - cameraPitch) * (1 - Math.exp(-dt * 12));
    pitch = Math.max(cameraPitch, pitch);
    const vec = new T.Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    );
    let limit = 1.55;
    for (let r = 0.15; r < 1.56; r += 0.045) {
      const p = focus.clone().addScaledVector(vec, r);
      if (!free(p.x, p.y - 0.04, p.z, 0.065, 0.08) || p.y < 0.06) {
        limit = Math.max(0.13, r - 0.06);
        break;
      }
    }
    dist = Math.min(limit, dist + dt * 3);
    camera.position.copy(focus).addScaledVector(vec, dist);
    camera.lookAt(focus);
    cat.root.visible = dist > 0.41;
  };
}
