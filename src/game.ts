import { motorSound } from "./day";
import { advanceRide, roadView, newRide } from "./mio";
import { trail, rainGlass } from "./weather";
import { vaseKey } from "./flowers";
import { storyPrompt } from "./story";
import { district } from "./district";
import { lan, askLan, down, visit, gifts, outing } from "./lan";
import {
  groupCats,
  skin,
  gesture,
  socialAction,
  gestures,
  recoil,
  watching,
  action as sendGroup,
  portrait,
  voices,
  peers,
  group,
  gardenDistance,
  frozen,
  groupContact,
  crates,
  groupHunter,
} from "./party";
import { eventModels, roaming } from "./events";
import { tickMorning, morningPrompt, snuggle, morningCamera } from "./morning";
import { playground } from "./playground";
import { roostMotion } from "./orchard";
import { furniture, shelters } from "./shelters";
import { nooks, handles, hidden, conceal, doors } from "./online";
import { estate, stormy } from "./estate";
import { dynamics } from "./physics";
import {
  net,
  blind,
  hidingPrompt,
  hideAction,
  tickRoom,
  action as onlineAction,
  loadedScene,
} from "./online";
import { family } from "./family";
import { finish, contact } from "./surfaces";
import { stage, departure, travel, away, atHome, board } from "./vet";
import { follow, manualView, steeringFrame } from "./camera";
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
  presets,
  interact,
  mischief,
  tone,
  sofa,
} from "./day";
import { atmosphere } from "./atmosphere";
import { lens } from "./lens";
export function game(scene: T.Scene, camera: T.Camera) {
  const daySun = new T.Color("#ffe2bd");
  const moonlight = new T.Color("#7997ff"),
    midnight = new T.Color("#19315e");
  const sky = new T.Color("#addcf5"),
    storm = new T.Color("#8397b2");
  scene.background = sky.clone();
  scene.fog = new T.Fog("#e1f1ef", 12, 25);
  const seek = net.active && net.game === 1 ? net.match.seek : null;
  const world = house(
      scene,
      d.free && !net.active && group.getState().slot < 0,
    ),
    updateDistrict = district(scene, world.walls),
    daylight = finish(scene),
    updateEstate = estate(scene, world.walls),
    followCamera = follow(scene, camera),
    cat = kitten(
      scene,
      net.active
        ? net.iwing
        : group.getState().slot >= 0
          ? skin(group.getState().slot) % 2 === 1
          : !d.free && d.day === 10,
      false,
      net.active
        ? !net.iwing
        : group.getState().slot >= 0
          ? skin(group.getState().slot) === 0
          : d.free || d.day !== 10,
    ),
    friends = family(scene, world.ball),
    physics = dynamics(world),
    extras = playground(scene);
  if (!net.active) conceal(0);
  loadedScene();
  const climbFocus = new T.Vector3();
  const first = nooks.length - shelters.length + 10;
  const animateHide =
    seek || group.getState().slot >= 0
      ? furniture(scene, world.walls, first)
      : null;
  let peek = 0,
    origin = 0,
    lastSpot = 0;
  const port = new T.Vector3();
  net.peek = false;
  const groupUpdate = groupCats(scene, cat);
  const visitor =
    net.active && ![12, 25].includes(net.game) ? null : lan(scene);
  const guide = departure(scene),
    steer = steeringFrame();
  let trip: ReturnType<typeof travel> | undefined,
    traveling = false;
  const bite = "Gigit pelan kaki Melati";
  const biting = () => (d.morning ? d.minute : 60 + d.t) - d.biteAt < 0.66;
  const events = eventModels(scene);
  let pushed = 0;
  const nest = roostMotion();
  let nesting = 0;
  const prev = new T.Vector3(d.x, d.y, d.z),
    current = new T.Vector3();
  let wasBlocked = false;
  let tilt = 0,
    bump = 0,
    impactAt = -2;
  let priorAngle = d.yaw,
    boarding = -1,
    progress = 0;
  const seat = new T.Vector3(),
    carView = new T.Vector3(),
    viewRotation = new T.Quaternion();
  let ending = 0,
    moveX = 0,
    moveZ = 0;
  const sun = put(scene, new T.DirectionalLight("#ffe2bd", 2.2), 4, 6, 2);
  const footprints = trail(scene),
    glassRain = rainGlass(scene);
  const skyEffects = atmosphere(scene),
    optics = lens();
  sun.castShadow = true;
  function graphics() {
    const size = presets[profile.graphics].shadow;
    sun.castShadow = size > 0;
    sun.shadow.radius = profile.graphics === 3 ? 2.5 : 1.45;
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.set(size, size);
    }
  }
  graphics();
  Object.assign(sun.shadow.camera, { left: -6, right: 6, bottom: -6, top: 6 });
  sun.shadow.normalBias = 0.008;
  sun.shadow.bias = -0.00013;
  sun.shadow.camera.far = 24;
  sun.shadow.camera.updateProjectionMatrix();
  const lightBasis = new T.Matrix4(),
    lightOrigin = new T.Vector3(),
    lightDir = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const fill = new T.HemisphereLight("#fff5ed", "#f8c4ba", 1.94);
  scene.add(fill);
  const skyDay = new T.Color("#fff7ef"),
    skyNight = new T.Color("#a4b9eb"),
    floorDay = new T.Color("#f0bb99"),
    floorNight = new T.Color("#c88672");
  const windowLight = put(
    scene,
    new T.PointLight("#ffdc9f", 0, 3.68, 1.65),
    3.52,
    1.83,
    0.36,
  );
  put(scene, new T.PointLight("#ff95ba", 0.22, 2), 2.34, 1, -3.8);
  const torch =
    !net.active && !d.free && d.day === 9
      ? put(scene, new T.PointLight("#ffe2a5", 0, 2.8))
      : null;
  const mark = cyl(scene, "#ff5487", 0, 0, 0, 0.113, 0.012);
  const shadow = contact(scene, 0, 0, 0, 0.39, 0.77, 0.64);

  const robotShadow = contact(scene, 0, 0, 0, 0.73, 0.65);
  [-1, 1].forEach((i) =>
    contact(scene, -1.6 + i * 0.78, 0.451, 3.01, 0.84, 0.58, 0.32),
  );

  shadow.castShadow = false;

  let pawBeat = 0;
  let spin = 0,
    footSpeed = 0,
    vy = 0,
    ground = true,
    buffer = 0,
    last = "",
    hold = false,
    action = "",
    until = 0,
    robotClock = 0,
    angle = d.yaw,
    speed = 0,
    flight = 0,
    vx = 0,
    vz = 0;
  // Keep player colliders separate from the fixed map used by Rapier.
  const cartons = Array.from({ length: 4 }, () => ({
    x: 0,
    z: 0,
    w: 0.57,
    l: 0.61,
    b: 0,
    h: 0,
  }));
  const placed: typeof cartons = [];
  function updateCrates() {
    placed.length = 0;
    if (!groupUpdate) return;
    for (let i = 0; i < 4; i++) {
      const b = i === group.getState().slot ? d.crate : crates.get(i);
      if (!b || b[3] !== 0) continue;
      const c = cartons[i];
      c.x = b[0];
      c.z = b[2];
      c.b = b[1];
      c.h = c.b + 0.41;
      placed.push(c);
    }
  }
  const inside = (
    o: (typeof world.walls)[number],
    x: number,
    z: number,
    r = 0.13,
  ) => Math.abs(x - o.x) < o.w / 2 + r && Math.abs(z - o.z) < o.l / 2 + r;
  const free = (x: number, y: number, z: number, r = 0.13, h = 0.262) =>
    !placed.some((o) => inside(o, x, z, r) && o.b < y + h && o.h > y + 0.001) &&
    !world.walls.some(
      (o) => inside(o, x, z, r) && o.b < y + h && o.h > y + 0.001,
    );
  const floor = (x: number, y: number, z: number) =>
    world.walls.reduce(
      (v, o) => (inside(o, x, z) && o.h <= y + 0.002 ? Math.max(o.h, v) : v),
      placed.reduce(
        (v, o) => (inside(o, x, z) && o.h <= y + 0.002 ? Math.max(v, o.h) : v),
        0,
      ),
    );

  function recover() {
    if (free(d.x, d.y, d.z)) return;
    // Move saves or spawns embedded in furniture to a supported, clear spot.
    for (let r = 0; r <= 1.6; r += 0.06)
      for (let i = 0; i < 16; i++) {
        const x = d.x + Math.cos((i * Math.PI) / 8) * r,
          z = d.z + Math.sin((i * Math.PI) / 8) * r;
        const y = floor(x, d.y + 0.18, z);
        if (
          Math.abs(y - d.y) > 0.42 ||
          !free(x, y, z, 0.135) ||
          z > 55.8 ||
          z < -4.8 ||
          x < -11.8 ||
          x > 9.8
        )
          continue;
        Object.assign(d, { x, y, z });
        prev.set(x, y, z);
        moveX = moveZ = vy = flight = 0;
        ground = true;
        return;
      }
    sofa();
    conceal(0);
    vy = flight = moveX = moveZ = 0;
    ground = true;
  }
  function step(dt: number) {
    if (d.vet === 3 && d.vetTime > 0) {
      d.vetTime += dt;
      if (d.vetTime > 0.93) stage(4);
      return;
    }
    if (d.morning) {
      tickMorning(dt);
      if (!d.morning) {
        prev.set(d.x, d.y, d.z);
        angle = priorAngle = d.yaw;
        hold = false;
        ground = true;
        moveX = moveZ = vy = flight = 0;
        return;
      }
      if (d.snuggle) {
        const prompt = morningPrompt();
        if (ui.getState().prompt !== prompt) set({ prompt });
        if (keys.delete("KeyE") && prompt) snuggle();
        angle = d.yaw;
        ground = true;
        footSpeed = 0;
        moveX = moveZ = vy = flight = 0;
        hold = false;
        return;
      }
    }
    updateCrates();
    if (groupUpdate && frozen()) {
      if (
        groupHunter() &&
        !group.getState().recovering &&
        !group.getState().round?.waiting.length
      )
        physics.step(0);
      moveX = moveZ = footSpeed = 0;
      hold = false;
      if (ui.getState().prompt) set({ prompt: "" });
      keys.delete("JumpTap");
      keys.delete("KeyE");
      keys.delete("KeyQ");
      return;
    }
    if (groupUpdate && recoil.hit) {
      recoil.hit = false;
      vx = 3.3 * Math.sin(recoil.angle);
      vz = 3.3 * Math.cos(recoil.angle);
      flight = 0.39;
      ground = false;
      vy = 2.1;
      tone(190, 0.15, 65);
    }
    visitor?.sync();
    if (
      d.carried &&
      (!visit() || d.y > 0.2 || Math.hypot(d.x - 0.69, d.z - 2.53) > 1.1)
    )
      d.carried = false;
    const climbing = extras.climb.active();
    if (net.active && net.game === 19) {
      const e = net.match.extra;
      if (d.y < 3.45 && ground) {
        Object.assign(d, { x: net.host ? -2.91 : -2.15, y: 3.62, z: -1.96 });
        moveX = moveZ = 0;
      }
      if (e.push[net.slot] > pushed) {
        pushed = e.push[net.slot];
        const a = e.direction[net.slot];
        vx = 4.91 * Math.sin(a);
        vz = 4.91 * Math.cos(a);
        flight = 0.37;
        ground = false;
        vy = 2.4;
      }
    }
    if (ground && !climbing) recover();
    if (!Number.isFinite(d.yaw + stick.pitch)) {
      d.yaw = 0;
      stick.pitch = 0.3;
      moveX = moveZ = spin = angle = 0;
    }
    if (keys.delete("CancelJump")) hold = false;
    const steering = +keys.has("ArrowLeft") - +keys.has("ArrowRight");
    if (!d.sleep && !hidden()) d.yaw += steering * dt * 2.64;
    if (steering) stick.manualUntil = performance.now() + 1100;
    const horizontal = +keys.has("KeyD") - +keys.has("KeyA");
    const forward =
      +(keys.has("KeyW") || keys.has("ArrowUp")) -
      +(keys.has("KeyS") || keys.has("ArrowDown"));
    const keyboard = horizontal !== 0 || forward !== 0;
    const a = keyboard ? horizontal : stick.x,
      b = keyboard ? forward : -stick.z;
    if (d.carried) {
      hold = false;
      keys.delete("JumpTap");
      keys.delete("KeyQ");
    }
    const locked =
      (net.active && net.game === 25 && net.match.extra.celebration >= 0) ||
      d.carried ||
      biting() ||
      (nesting > 0 && nesting < 1) ||
      climbing ||
      (net.active && blind()) ||
      !!hidden();
    const mag = locked ? 0 : Math.hypot(a, b),
      run =
        (keys.has("ShiftLeft") ||
          keys.has("ShiftRight") ||
          (!keyboard && Math.hypot(stick.x, stick.z) > 0.91)) &&
        d.stats[2] >= 15 &&
        mag > 0 &&
        !d.sleep;
    const frameYaw = steer(
        a,
        b,
        dt,
        locked || !!d.sleep || d.morning || (d.y > 3 && d.z > 15),
      ),
      sin = Math.sin(frameYaw),
      cos = Math.cos(frameYaw);
    const dx = (a * cos - b * sin) / Math.max(1, mag),
      dz = (-a * sin - b * cos) / Math.max(1, mag);
    speed = d.sleep ? 0 : Math.min(1, mag) * (run ? 2.25 : 1.15);
    const trick = gesture(group.getState().slot);
    if (speed > 0.1 && trick === "Tidur")
      gestures.delete(group.getState().slot);
    if (trick === "Intai") speed *= 0.38;
    if (
      trick === "Garuk" &&
      ground &&
      d.y < 0.6 &&
      Math.abs(d.x + 1.6) < 1.45 &&
      Math.abs(d.z - 2.66) < 1 &&
      d.t > until
    ) {
      angle = Math.atan2(d.x + 1.6, d.z - 2.66);
      tone(118, 0.15, 54, 0.02);
      until = d.t + 0.3;
      action = "Garuk";
    }
    if (d.crate[3] === 1) speed *= 0.79;
    const delta = Math.atan2(
      Math.sin(Math.atan2(-dx, -dz) - angle),
      Math.cos(Math.atan2(-dx, -dz) - angle),
    );
    const turnRate =
      !flight && !locked && !d.sleep && (speed || steering || manualView())
        ? T.MathUtils.clamp(
            (speed
              ? delta
              : Math.atan2(Math.sin(d.yaw - angle), Math.cos(d.yaw - angle))) *
              17,
            -16,
            16,
          )
        : 0;
    spin += (turnRate - spin) * 0.57;
    angle += spin * dt;
    if (keys.delete("CancelHold")) hold = false;
    if (keys.delete("JumpTap") && !d.sleep && !locked) hold = true;
    const jump = keys.has("Space") && !d.sleep && !locked;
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
        if (trick === "Intai") {
          flight = 0.61;
          vx = sx * 3.12;
          vz = sz * 3.12;
          gestures.delete(group.getState().slot);
        }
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
    const acceleration = speed
      ? dx * moveX + dz * moveZ < 0
        ? 0.75
        : 0.34
      : 1;
    moveX += (dx * speed - moveX) * acceleration;
    moveZ += (dz * speed - moveZ) * acceleration;
    if (d.sleep || locked) moveX = moveZ = 0;
    const mx = d.x + (flight > 0 ? vx : moveX) * dt,
      mz = d.z + (flight > 0 ? vz : moveZ) * dt;
    const friend = friends.position();
    const pass = (x: number, z: number) =>
      net.active ||
      groupUpdate != null ||
      d.y > 0.3 ||
      d.t - d.reactionAt < 6 ||
      Math.hypot(x - friend.x, z - friend.z) >=
        Math.min(0.41, Math.hypot(d.x - friend.x, d.z - friend.z));
    function walk(x: number, z: number) {
      if (
        (seek?.area === 1 && z > 3.82) ||
        (seek?.area === 2 && z < 4.23) ||
        (groupUpdate && !groupContact(x, d.y, z)) ||
        !pass(x, z)
      )
        return;
      const h = floor(x, d.y + 0.132, z);
      if (!free(x, d.y, z)) {
        if (!ground || h <= d.y || !free(x, h, z)) return;
        d.y = h;
      } else if (ground && d.y - h > 0 && d.y - h < 0.135) d.y = h;
      d.x = x;
      d.z = z;
    }
    if (climbing) {
      tilt = extras.climb.step(dt);
      vy = flight = moveX = moveZ = 0;
      ground = !extras.climb.active();
      angle +=
        Math.atan2(
          Math.sin((extras.climb.roof() ? 0 : Math.PI) - angle),
          Math.cos((extras.climb.roof() ? 0 : Math.PI) - angle),
        ) * 0.28;
    } else {
      tilt = 0;
      walk(mx, d.z);
      walk(d.x, mz);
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
    }
    world.slide(dt);
    const actualSpeed = Math.hypot(d.x - prev.x, d.z - prev.z) / dt;
    if (ground && !climbing) {
      const blocked = Math.hypot(mx - d.x, mz - d.z) / dt;
      const hit = blocked > 0.68;
      if (hit && !wasBlocked && d.t - impactAt > 0.38) {
        bump = Math.min(1, blocked * 0.44);
        impactAt = d.t;
        tone(139, 0.09, 68, 0.018 + blocked * 0.009);
      }
    }
    wasBlocked =
      ground && !climbing && Math.hypot(mx - d.x, mz - d.z) > 0.68 * dt;
    footSpeed = climbing ? 1.27 : actualSpeed;
    extras.step(ground, angle, free, floor);
    physics.step(actualSpeed, (d.x - prev.x) / dt, (d.z - prev.z) / dt);
    if (net.active) {
      Object.assign(net.local, {
        x: d.x,
        y: d.y,
        z: d.z,
        a: angle,
        v: Math.min(3, actualSpeed),
        air: !ground && !climbing,
        climb: tilt,
        low: hold || !free(d.x, d.y, d.z, 0.12, 0.4),
        act: d.t < until ? action : trick,
      });
    }
    if (d.y < -0.2 || !Number.isFinite(d.x + d.y + d.z)) {
      sofa();
      moveX = moveZ = spin = angle = vy = flight = 0;
    }
    let near = "",
      best = 0.68;
    for (const [id, x, y, z] of world.items) {
      if (
        (net.active &&
          (!["Main", "gelas", "pulpen", "tisu"].includes(id) || blind())) ||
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
    const other = friends.position();
    if (
      !net.active &&
      !groupUpdate &&
      (d.free || ![8, 10].includes(d.day)) &&
      Math.abs(other.y - d.y) < 0.25 &&
      d.y < 0.15 &&
      d.t - d.reactionAt >= 6 &&
      Math.hypot(other.x - d.x, other.z - d.z) < 0.83
    )
      near = "Rawing";
    if (
      d.y < 0.4 &&
      !net.active &&
      !d.free &&
      d.t >= 465 &&
      !d.greeted &&
      Math.hypot(d.x - 1.97, d.z - 3.63) < 1.16
    )
      near = "Sambut";
    if (near === "Rawing" && !speed && !steering)
      angle +=
        Math.atan2(
          Math.sin(Math.atan2(d.x - other.x, d.z - other.z) - angle),
          Math.cos(Math.atan2(d.x - other.x, d.z - other.z) - angle),
        ) * 0.11;
    near = extras.prompt() || hidingPrompt() || near;
    if (net.active && net.game === 15 && net.slot !== net.match.seeker)
      near = "Ganti wujud";
    if (net.active && net.game === 19) near = "Pukul bantal";
    const vase = !hidden() && (!net.active || !blind()) ? physics.prompt() : "";
    if (vase) near = vase;
    if (d.sleep) near = "Bangun";
    if (d.morning) near = vase || morningPrompt();
    const feet = friends.feet();
    if (
      speed < 0.1 &&
      ground &&
      !hidden() &&
      !d.sleep &&
      !d.morning &&
      !net.active &&
      ((feet && Math.hypot(d.x - feet[0], d.z - feet[1]) < 0.44) ||
        (visit() && d.y < 0.25 && Math.hypot(d.x - 0.69, d.z - 2.53) < 0.42)) &&
      d.t > until
    ) {
      action = "Manja";
      until = d.t + 1.55;
    }
    if (["Jilat", "Gulat", "Mainan"].includes(trick)) {
      const target = groupUpdate
        ? [...peers.values()].find(
            (p) =>
              !p[6] && Math.hypot(p[0] - d.x, p[2] - d.z, p[1] - d.y) < 0.9,
          )
        : [other.x, other.y, other.z];
      if (
        target &&
        Math.hypot(target[0] - d.x, target[2] - d.z, target[1] - d.y) < 0.9 &&
        speed < 0.15
      ) {
        const aim = Math.atan2(d.x - target[0], d.z - target[2]) - angle;
        angle += Math.atan2(Math.sin(aim), Math.cos(aim)) * 0.18;
      }
    }
    if (!hidden() && !d.sleep && ground) {
      if (
        near !== "Sambut" &&
        feet &&
        (d.morning ? d.minute : 60 + d.t) - d.biteAt >= 8
      )
        near = bite;
      if (visitor && (d.carried || (!extras.prompt() && near !== "Sambut")))
        near = visitor.prompt() || near;
    }
    const mission =
      d.saga && !d.morning && !d.vet && !hidden() && !d.sleep && !d.carried
        ? storyPrompt()
        : "";
    if (ground && !hidden()) near = world.household() || near;
    if (mission) near = mission;
    if (
      d.free &&
      !d.morning &&
      !d.vet &&
      !d.lanOuting &&
      !hidden() &&
      !d.carried &&
      !d.sleep &&
      ground &&
      d.crate[3] !== 1 &&
      d.y < 0.2 &&
      Math.hypot(d.x - 2, d.z - 49.6) < 1.28 &&
      (!groupUpdate || group.getState().round?.phase === "free")
    )
      near = "Jalan ke kota";
    if (
      d.free &&
      d.lanOuting &&
      !d.vet &&
      !hidden() &&
      !d.sleep &&
      ground &&
      d.y < 0.23 &&
      d.t - d.lanLast >= 5 &&
      Math.hypot(d.x - 4.14, d.z - 8.04) < 1.15
    )
      near = outing;
    const tripPrompt = atHome();
    if (tripPrompt) near = tripPrompt;
    if (groupHunter() && extras.prompt()) near = extras.prompt();
    if (biting()) near = "";
    if (climbing || (nesting > 0 && nesting < 1)) near = "";
    const tease = keys.delete("KeyG");
    if (tease && near === "Rawing") {
      interact("Usil");
      action = "Usil";
      until = d.t + 0.5;
    }
    if (keys.delete("KeyE") && near) {
      if (near === "Jalan ke kota") {
        d.mio = newRide(true);
        keys.clear();
        stick.x = stick.z = 0;
        set({ prompt: "", tick: performance.now() });
        return;
      }
      if (world.useHouse(near)) return;
      if (near === outing) {
        d.lanOuting = false;
        stage(10);
        return;
      }
      if (gifts.includes(near)) {
        visitor?.use();
        return;
      }
      if (mission && mission === near) {
        if (d.saga === 3 && d.chapter === 0) physics.push("Main");
        if (d.saga === 4 && d.chapter === 0) physics.push(vaseKey(0));
        if (d.saga === 5 && d.chapter === 3) visitor?.use();
        extras.use(near);
        return;
      }
      if (tripPrompt && tripPrompt === near) {
        board();
        return;
      } else if (near === bite && feet) {
        angle = Math.atan2(d.x - feet[0], d.z - feet[1]);
        d.biteAt = d.morning ? d.minute : 60 + d.t;
        mischief(5, "Melati • Ih, geli!");
        tone(390, 0.17, 590);
      } else if (near === askLan || near === down) visitor?.use();
      else if (vase && near === vase) physics.push(vase);
      else if (d.morning) snuggle();
      else if (near === "Bangun") d.sleep = 0;
      else {
        if (near === "Ganti wujud") {
          net.local.disguise = (net.local.disguise + 1) % 3;
        } else if (
          near !== "Pukul bantal" &&
          !extras.use(near) &&
          !hideAction(near) &&
          !physics.push(near)
        )
          interact(near === "Rawing" ? "Main bareng" : near);
        action = near;
        until = d.t + 0.64;
      }
    }
    if (keys.delete("KeyF")) {
      d.meowAt = d.t;
      tone(425, 0.53, 810);
      tone(650, 0.7, 365, 0.034);
      if (groupUpdate) sendGroup({ type: "meow" });
      if (net.active) onlineAction("Meong");
      action = "Meong";
      until = d.t + 0.55;
    }
    if (near !== last || ui.getState().prompt !== near) {
      last = near;
      set({ prompt: near });
    }
    if (net.active) {
      if (seek && !blind() && net.match.time >= net.match.until) {
        const p = net.remote;
        const range = Math.hypot(d.x - p.x, d.y - p.y, d.z - p.z);
        if (!p.air && !p.hide && range < 5.2 && p.v > 0.3) {
          pawBeat += dt * p.v;
          if (pawBeat > 0.39) {
            pawBeat %= 0.39;
            tone(
              110 + Math.min(p.v, 2) * 38,
              0.078,
              62,
              (1 - range / 5.2) * 0.038,
            );
          }
        }
      }
      tickRoom(
        dt,
        free(
          (d.x + other.x) / 2,
          (d.y + other.y) / 2,
          (d.z + other.z) / 2,
          0.045,
          0.16,
        ),
      );
      return;
    }
    if (d.morning) return;
    if (d.t >= 120 && d.t - d.hit > 1.8) robotClock += dt;
    world.robot.position.set(
      Math.sin(robotClock * 0.72) * 2.6,
      0,
      0.42 + Math.cos(robotClock * 1.44) * 0.36,
    );
    advance(dt, run, world.robot.position.x, world.robot.position.z);
  }
  let closeup = 0;
  const focusPosition = new T.Vector3();
  let engine: ReturnType<typeof motorSound>;
  let road: ReturnType<typeof roadView> | undefined;
  const frame = (dt: number) => {
    if (engine && (!d.mio || d.mio.done || d.mio.walk)) {
      engine.stop();
      engine = undefined;
    }
    if (d.mio) {
      if (ui.getState().mode === "play" && !document.hidden) {
        let left = Math.min(0.14, dt);
        while (left > 0) {
          const h = Math.min(left, 1 / 60);
          advanceRide(h);
          left -= h;
        }
        if (!d.mio.done && !d.mio.walk) {
          engine ??= motorSound();
          engine?.update(
            d.mio.speed,
            keys.has("gas") || keys.has("KeyW") || keys.has("ArrowUp"),
          );
        }
      }
      return;
    }
    dt = Math.min(dt, 0.12);
    if (
      d.saga &&
      ["decision", "serialEnd"].includes(ui.getState().mode) &&
      !away()
    ) {
      if (!closeup) {
        if (
          camera.position.lengthSq() < 0.01 ||
          cat.root.position.lengthSq() < 0.001
        ) {
          cat.root.position.set(d.x, d.y, d.z);
          camera.position.set(d.x + 0.64, d.y + 0.68, d.z + 1.1);
          updateDistrict(d.t, dt, stormy(d.t, false));
        }
        focusPosition.copy(camera.position);
      }
      closeup += dt;
      const k = profile.steady ? 0 : T.MathUtils.smootherstep(closeup, 0, 1.45);
      if (d.carried && d.saga === 5) {
        visitor?.render(dt, cat.root, camera, shadow, 0, friends.remote);
        cat.animate(d.t + closeup, 0, dt, false, "", true);
        return;
      }
      carView.copy(cat.root.position);
      carView.y += 0.21;
      camera.position.copy(focusPosition).lerp(carView, k * 0.24);
      camera.lookAt(carView.x, carView.y - 0.11 * k, carView.z);
      cat.animate(d.t + closeup, 0, dt, false, "", false);
      return;
    }
    closeup = 0;
    if (ui.getState().mode === "home") {
      followCamera(dt, false, angle, current, current, true);
      ending += Math.min(dt, 0.15);
      friends.home(ending, cat, camera);
      shadow.position.set(
        d.greeted ? 1.5 : 1.19,
        0.004,
        d.greeted ? 2.67 : 2.58,
      );
      world.robot.visible = robotShadow.visible = mark.visible = false;
      return;
    }
    if (ending) {
      moveX = moveZ = vy = flight = until = angle = robotClock = 0;
      ground = true;
      hold = false;
    }
    ending = 0;
    if ((ui.getState().mode !== "play" && !portrait()) || document.hidden) {
      hold = false;
      return;
    }
    if (net.active && !net.started) return;
    if (away()) {
      trip ??= travel(scene, camera);
      traveling = true;
      trip.frame(dt);
      return;
    }
    if (traveling) {
      trip?.restore();
      traveling = false;
      progress = 0;
      moveX = moveZ = vy = flight = buffer = 0;
      ground = true;
      hold = false;
      angle = priorAngle = d.yaw;
      prev.set(d.x, d.y, d.z);
    }
    guide();
    if (ui.getState().mode === "play") buffer += dt;
    while (
      !d.mio &&
      !away() &&
      buffer >= 1 / 60 &&
      ui.getState().mode === "play"
    ) {
      prev.set(d.x, d.y, d.z);
      priorAngle = angle;
      step(1 / 60);
      buffer -= 1 / 60;
    }
    if (away()) return;
    const { x, y, z, yaw, t } = d;
    updateDistrict(t, dt, stormy(t, roaming()));
    world.update(
      dt,
      Math.min(
        d.y < 2 ? Math.hypot(d.x - 1.97, d.z - 4) : Infinity,
        net.active && net.remote.y < 2
          ? Math.hypot(net.remote.x - 1.97, net.remote.z - 4)
          : Infinity,
        groupUpdate ? gardenDistance() : Infinity,
        net.active &&
          net.game === 25 &&
          net.match.extra.wrapped >= 0 &&
          t - net.match.extra.wrapped < 3
          ? 0
          : Infinity,
      ),
    );
    updateEstate(
      t,
      dt,
      roaming(),
      !!(doors() & 32) || (nesting > 0.01 && nesting < 0.88),
    );
    extras.render(t, angle);
    const pad =
      y === 3 && Math.abs(x - 3.4) < 2.05 && Math.abs(z + 0.15) < 1.6
        ? 0.022
        : y === 0 && Math.abs(x) < 1.83 && Math.abs(z - 1.35) < 1
          ? 0.031
          : y === 0.75 && Math.abs(z + 3.86) < 0.31 && Math.abs(x - 2.34) < 0.43
            ? 0.041
            : 0;
    if (d.sleep && y === 0.75)
      angle +=
        Math.atan2(Math.sin(2.94 - angle), Math.cos(2.94 - angle)) *
        (1 - Math.exp(-dt * 6));
    current.set(x, y, z);
    if (current.distanceToSquared(prev) < 0.16)
      current.lerp(prev, 1 - buffer * 60);
    current.y +=
      pad +
      (y === 0 &&
      z > 4 &&
      ((Math.abs(x - 1.97) < 0.93 && z < 19) ||
        (z < 14 && x > 3.83 && x < 7.5 && z > 5.26))
        ? 0.025
        : 0);
    if (x > 6.15 && x < 7.76 && z > -3 && z < 2.8 && ground) {
      // Drive the visual height from the same stair spacing as the collider.
      // Do not interpolate from the last rendered pose after a jump or respawn.
      const slope = (2.5 + 0.13 - current.z) * (0.125 / 0.22) + 0.0625;
      current.y = T.MathUtils.clamp(
        slope,
        Math.max(0, y - 0.055),
        Math.min(3, y + 0.055),
      );
    }
    const entering = d.vet === 3 && d.vetTime > 0;
    const spot = entering ? 4 : hidden();
    const insideCar = spot >= 3 && spot <= 7;
    if (insideCar) boarding = spot - 3;
    progress = T.MathUtils.clamp(
      progress + (insideCar ? 1 : -1) * dt * (entering ? 1.4 : 2.4),
      0,
      1,
    );
    const jump = T.MathUtils.smoothstep(progress, 0, 1);
    shadow.visible = !spot && progress === 0;
    cat.root.visible =
      (!spot || spot >= 9 || insideCar) && (entering || progress < 1);
    cat.root.position.copy(current);
    if (net.active) net.local.y = current.y;
    cat.root.rotation.y =
      priorAngle +
      Math.atan2(Math.sin(angle - priorAngle), Math.cos(angle - priorAngle)) *
        buffer *
        60;
    if (progress > 0) {
      const [hx, hz] = handles[boarding];
      const rear = boarding === 4;
      seat.set(
        rear ? 5.65 : hx + (boarding < 2 ? 0.62 : -0.62),
        rear ? 0.66 : 0.73,
        rear ? 10.16 : hz,
      );
      cat.root.position.lerp(seat, jump);
      cat.root.position.y += 0.32 * Math.sin(Math.PI * jump);
      const heading = rear ? 0 : boarding < 2 ? -Math.PI / 2 : Math.PI / 2;
      const turn = heading - cat.root.rotation.y;
      cat.root.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, jump * 4);
    }
    bump *= Math.exp(-dt * 10);
    if (nesting === 1 && spot !== 9) {
      angle = priorAngle = cat.root.rotation.y = 0;
    }
    nesting = nest(cat.root, spot === 9, dt);
    cat.root.rotation.x = (tilt * Math.PI) / 2 + bump * 0.09;
    if (nesting) {
      shadow.visible = true;
    }
    cat.root.scale.z = 1 - bump * 0.09;
    const hour = ((300 + t) % 1440) / 60;
    const night = seek
      ? [0, 0.37, 1][seek.light]
      : roaming()
        ? 1 -
          T.MathUtils.smoothstep(hour, 5, 7) +
          T.MathUtils.smoothstep(hour, 17, 19)
        : [6, 10, 15].includes(d.saga)
          ? 0.57
          : 0;
    const wetWeather = stormy(t, roaming());
    function exposure(
      root: T.Group,
      p: { x: number; y: number; z: number },
      cover: boolean,
    ) {
      const outside =
        p.z > 4.17 &&
        !(
          p.z > 34 &&
          Math.abs(p.x - 2) > 2.8 &&
          (Math.abs(p.z - 39) < 2.84 || Math.abs(p.z - 46) < 2.84)
        ) &&
        !(p.x > 4.5 && p.x < 6.8 && p.z > 6.5 && p.z < 10.75 && p.y < 1.5);
      root.userData.raining = wetWeather && outside && !cover;
      root.userData.darkness =
        cover || d.morning || (torch && d.chapter < 4)
          ? 0.96
          : Math.min(
              1,
              night * 0.91 + (outside ? 0.05 : 0.32) + (wetWeather ? 0.27 : 0),
            );
    }
    exposure(cat.root, d, !!spot);
    if (net.active) exposure(friends.remote.cat, net.remote, !!net.remote.hide);
    if (groupUpdate) {
      for (const [i, p] of peers)
        if (
          ["Jilat", "Gulat"].includes(gesture(i)) &&
          !p[6] &&
          Math.hypot(x - p[0], y - p[1], z - p[2]) < 0.75
        )
          cat.greet(p[0], p[2]);
      for (const [id, at] of voices) {
        const p = peers.get(id);
        if (
          p &&
          performance.now() - at < 1250 &&
          Math.hypot(x - p[0], z - p[2], y - p[1]) < 2.6 &&
          !spot &&
          !groupHunter()
        ) {
          cat.greet(p[0], p[2]);
        }
      }
    }
    cat.animate(
      d.morning ? d.minute : t,
      nesting > 0 && nesting < 1 ? 1 : Math.min(footSpeed, 2.25),
      Math.min(0.1, dt),
      (!ground && !extras.climb.active()) ||
        progress > 0 ||
        (d.snuggle === 1 && d.phase < 0.73),
      biting()
        ? "Gigit"
        : !d.morning && !nesting && !tilt && t < until
          ? action
          : socialAction(group.getState().slot),
      spot >= 10 ||
        d.carried ||
        biting() ||
        nesting === 1 ||
        (!tilt && (hold || !free(x, y, z, 0.12, 0.4))),
      spin / 12,
      tilt,
      ground && !spot && !d.carried ? floor : undefined,
    );
    if (d.snuggle) shadow.visible = false;
    physics.render(dt);
    const surface = (x: number, z: number) =>
      z > 4 && z < 19 && Math.abs(x - 1.97) < 0.91
        ? 0.031
        : z > 5.26 && z < 14 && x > 3.83 && x < 7.5
          ? 0.024
          : Math.abs(x) < 1.85 && Math.abs(z - 1.35) < 1
            ? 0.033
            : x < 0 && z < -0.7
              ? 0.009
              : 0.002;
    const base = floor(x, y, z);
    shadow.position.set(x, base ? base + pad + 0.004 : surface(x, z), z);
    if (nesting)
      shadow.position.set(
        cat.root.position.x,
        cat.root.position.y + 0.003,
        cat.root.position.z,
      );
    if (tilt) shadow.visible = false;
    shadow.rotation.z = angle;
    shadow.material.opacity = 0.69 / (1 + (y - base) * 5);
    glassRain(wetWeather);
    footprints(
      dt,
      !!cat.root.userData.raining,
      ground && !spot && !d.carried && !tilt && !portrait(),
      shadow.position.y,
    );
    const robot = world.robot.position;
    robotShadow.position.set(robot.x, surface(robot.x, robot.z), robot.z);
    world.robot.visible =
      !net.active && t >= 120 && camera.position.distanceTo(robot) > 0.43;
    robotShadow.visible = world.robot.visible;

    const overcast = seek
      ? seek.weather * 0.5
      : roaming()
        ? T.MathUtils.smoothstep(t % 720, 455, 480) *
          (1 - T.MathUtils.smoothstep(t % 720, 695, 720))
        : d.saga === 9 || d.day === 4
          ? 1
          : T.MathUtils.smoothstep(t, 340, 365);
    (scene.background as T.Color).copy(sky).lerp(storm, overcast);
    // Snap the light in shadow-map space to keep stationary edges stable during movement.
    lightDir.set(4 - overcast * 5, 6, 2);
    lightBasis.lookAt(lightDir, lightOrigin, up);
    graphics();
    const texels = Math.max(768, sun.shadow.mapSize.x) / 12;
    sun.target.position
      .set(x, y, z)
      .applyMatrix4(lightBasis.transpose())
      .multiplyScalar(texels)
      .round()
      .divideScalar(texels)
      .applyMatrix4(lightBasis.transpose());
    sun.target.updateMatrixWorld();
    sun.position.copy(sun.target.position).add(lightDir);
    const thunder =
      stormy(t, roaming()) &&
      z > 4 &&
      (!net.active || net.game !== 1 || seek?.weather === 2);
    const phase = t % 26;
    const flash = thunder && !profile.steady ? Math.exp(-phase * 5) * 0.68 : 0;
    if (thunder && phase >= 0.75 && phase - dt < 0.75) tone(84, 1.6, 32, 0.11);
    sun.intensity = 2.2 - 1.08 * overcast + flash;

    const watcher = peers.get(watching());
    const low = !free(x, y, z, 0.08, 0.65);
    followCamera(
      dt,
      low,
      angle,
      net.active || groupUpdate || (!d.free && d.day === 8 && d.chapter < 4)
        ? new T.Vector3(50, 50, 50)
        : friends.position(),
      watcher
        ? climbFocus.set(watcher[0], watcher[1], watcher[2])
        : tilt
          ? climbFocus
              .copy(current)
              .setZ(current.z + (extras.climb.roof() ? 0.21 : -0.21) * tilt)
          : current,
    );
    if (!watcher && (tilt > 0 || nesting > 0)) {
      carView.copy(camera.position);
      viewRotation.copy(camera.quaternion);
      if (tilt) {
        if (extras.climb.roof()) {
          camera.position.set(6.47, current.y + 0.21, 5.86);
          camera.lookAt(7.39, current.y + 0.06, 4.79);
        } else {
          camera.position.set(3.04, current.y + 0.24, 18.96);
          camera.lookAt(1.97, current.y + 0.05, 19.97);
        }
      } else {
        camera.position.set(0.7, 3.54, 19.39);
        camera.lookAt(0.68, 3.465, 20.83);
      }
      const weight = tilt || T.MathUtils.smoothstep(nesting, 0, 0.56);
      camera.position.lerp(carView, 1 - weight);
      camera.quaternion.slerp(viewRotation, 1 - weight);
    }
    events(t, cat.root, dt);
    if (
      (net.active && [20, 26, 29].includes(net.game)) ||
      (torch && !d.morning)
    ) {
      const light =
        torch && d.chapter === 4
          ? T.MathUtils.smootherstep(t - d.storyAt, 0, 1.65)
          : 0;
      if (torch) {
        torch.position.set(
          x - 0.32 * Math.sin(angle),
          y + 0.36,
          z - 0.32 * Math.cos(angle),
        );
        torch.intensity =
          (1 - light) * T.MathUtils.smoothstep(d.chapter, 0, 1) * 1.36;
      }
      sun.intensity = T.MathUtils.lerp(0.19, sun.intensity, light);
      sun.color.copy(moonlight).lerp(daySun, light);
      (scene.background as T.Color).lerp(midnight, 1 - light);
    } else if (d.morning) {
      sun.intensity = 0.65;
      sun.color.set("#ffc0a0");
      if (d.snuggle || !manualView()) morningCamera(camera);
    } else {
      sun.color
        .set(seek?.light === 1 ? "#ffa95a" : "#ffe2bd")
        .lerp(moonlight, night);
      sun.intensity = T.MathUtils.lerp(sun.intensity, 0.19, night);
      (scene.background as T.Color).lerp(midnight, night);
    }
    const weatherLight = T.MathUtils.clamp(
      (sun.intensity - flash - 0.19) / 2.01,
      0,
      1,
    );
    const lightLevel = d.morning
      ? 0.36
      : Math.min(
          weatherLight,
          roaming() || seek || d.saga
            ? 1
            : 1 - 0.9 * T.MathUtils.smoothstep(t, 345, 365),
        );
    daylight(lightLevel, t, d.curtainsClosed);
    fill.color.copy(skyNight).lerp(skyDay, lightLevel);
    fill.groundColor.copy(floorNight).lerp(floorDay, lightLevel);
    fill.intensity = 1.17 + 0.69 * lightLevel;
    windowLight.intensity =
      profile.graphics === 0
        ? 0
        : (d.curtainsClosed ? 0.19 : 1.15) * lightLevel;
    friends.update(dt, camera);
    visitor?.render(dt, cat.root, camera, shadow, footSpeed, friends.remote);
    if (net.active && net.game === 25 && net.match.extra.celebration >= 0) {
      const u = T.MathUtils.smootherstep(
        t - net.match.extra.celebration,
        0,
        1.15,
      );
      carView.copy(camera.position);
      viewRotation.copy(camera.quaternion);
      camera.position.set(1.55, 1.2, 0.06);
      camera.lookAt(1.6, 0.85, 2.85);
      camera.position.lerp(carView, 1 - u);
      camera.quaternion.slerp(viewRotation, 1 - u);
      friends.remote.tag.visible = false;
      // Face the gift from either player's view without changing network coordinates.
      for (const o of [cat.root, friends.remote.cat]) {
        const turn =
          Math.atan2(o.position.x - 1.83, o.position.z - 2.63) - o.rotation.y;
        o.rotation.y += u * Math.atan2(Math.sin(turn), Math.cos(turn));
      }
    }
    animateHide?.(dt, spot, cat.root);
    if (seek) {
      if (spot !== lastSpot) {
        lastSpot = spot;
        origin = yaw;
        net.peek = false;
      }
      if (keys.delete("KeyR") && spot >= first) net.peek = !net.peek;
      const place = shelters[spot - first];
      peek += ((place && net.peek ? 1 : 0) - peek) * (1 - Math.exp(-dt * 10));
      if (place && peek > 0.001) {
        const [px, py, pz] = place;
        const heading = T.MathUtils.clamp(
          Math.atan2(Math.sin(yaw - origin), Math.cos(yaw - origin)),
          -1.34,
          1.34,
        );
        port.set(px, py + 0.39, pz + 0.43);
        viewRotation.copy(camera.quaternion);
        carView.copy(camera.position);
        camera.position.copy(port);
        camera.lookAt(
          px + Math.sin(heading),
          py + 0.35,
          pz + 0.43 + Math.cos(heading),
        );
        camera.position.lerp(carView, 1 - peek);
        camera.quaternion.slerp(viewRotation, 1 - peek);
      }
    }
    groupUpdate?.(dt, camera, angle, footSpeed, tilt, !ground, floor);
    if (watcher) {
      cat.root.visible = false;
      shadow.visible = false;
    }
    if (portrait()) {
      const lens = camera as T.PerspectiveCamera;
      const distance =
        Math.max(1.24, 1.04 / lens.aspect) /
        Math.tan((lens.fov * Math.PI) / 360);
      camera.position.set(1.97, 1.13, 7.23 + distance);
      camera.lookAt(1.97, 0.92, 6.98);
      shadow.position.set(cat.root.position.x, 0.038, 7.23);
    }
    if (progress > 0) {
      const i = boarding;
      carView.copy(camera.position);
      viewRotation.copy(camera.quaternion);
      camera.position.set(
        i === 4 ? 5.65 : i < 2 ? 3.18 : 8.12,
        1.24,
        i === 4 ? 12.48 : i % 2 ? 10.08 : 7.52,
      );
      camera.lookAt(5.65, 0.89, i === 4 ? 10.1 : i % 2 ? 9.37 : 8.24);
      camera.position.lerp(carView, 1 - jump);
      camera.quaternion.slerp(viewRotation, 1 - jump);
    }
  };
  return Object.assign(frame, {
    render(gl: T.WebGLRenderer, dt: number) {
      if (d.mio) {
        road ??= roadView();
        road.render(gl, Math.min(0.1, dt));
        return;
      }
      skyEffects.update(camera, Math.min(0.1, dt));
      optics.render(
        gl,
        scene,
        camera,
        cat.head,
        dt,
        !away() && cat.root.visible && !hidden() && !portrait(),
      );
      if (!document.hidden && portrait() && !group.getState().photo) {
        tone(1130, 0.07, 370);
        group.setState({ photo: gl.domElement.toDataURL("image/jpeg", 0.94) });
      }
    },
    dispose() {
      engine?.stop();
      road?.dispose();
      skyEffects.dispose();
      optics.dispose();
      physics.dispose();
      sun.shadow.dispose();
    },
  });
}
