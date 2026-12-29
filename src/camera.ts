import * as T from "three";
import { d, stick, profile, keys } from "./day";

// Geometry bounds include cushions, foliage and trim, even without game colliders.
export function follow(scene: T.Scene, camera: T.Camera) {
  scene.updateMatrixWorld(true);
  const blockers: { obj: T.Mesh; box: T.Box3; padding: T.Box3 }[] = [];
  scene.traverse((obj) => {
    if (
      obj.userData.dynamic ||
      obj.parent?.userData.dynamic ||
      obj instanceof T.InstancedMesh ||
      !(obj instanceof T.Mesh) ||
      !obj.visible ||
      obj.material.transparent
    )
      return;
    const box = new T.Box3().setFromObject(obj);
    if (box.max.y < 0.001 || box.min.y > 8.5) return;
    // Keep the real bounds separate: padding alone must never trap the focus.
    blockers.push({ obj, box, padding: box.clone().expandByScalar(0.078) });
  });
  const focus = new T.Vector3(),
    dir = new T.Vector3(),
    hit = new T.Vector3(),
    ray = new T.Ray(focus, dir);
  let boom = 1.32,
    acceleration = 0;
  const previous = new T.Vector3();
  const nearby: typeof blockers = [];
  const localBox = new T.Box3();
  let orbit = 0;
  function direction(a: number, p: number) {
    dir.set(Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p));
  }
  function allowed(limit: number) {
    let safe = limit;
    for (const { box, padding } of nearby) {
      // If the pivot touches a cushion or tread, allow the camera to move away.
      if (box.containsPoint(focus)) continue;
      const bounds = padding.containsPoint(focus) ? box : padding;
      if (!ray.intersectBox(bounds, hit)) continue;
      const gap = hit.distanceTo(focus) - (bounds === box ? 0.025 : 0.002);
      safe = Math.min(safe, Math.max(0.012, gap));
    }
    return safe;
  }
  let social = 0,
    side = 1,
    pitch = 0.42,
    sleep = 0,
    offset = 0,
    lastSleep = false,
    dist = 1.27,
    init = false,
    yaw = 0;
  return (
    dt: number,
    low: boolean,
    angle: number,
    friend: T.Vector3,
    player: T.Vector3,
    home = false,
  ) => {
    if (home) {
      init = false;
      return;
    }
    const travel = player.distanceTo(previous);
    if (!init || travel > 1.8) {
      orbit = 0;
      init = false;
      yaw = d.yaw;
      boom = 1.32;
      acceleration = 0;
    }
    acceleration = T.MathUtils.damp(
      acceleration,
      travel < 0.65
        ? T.MathUtils.smoothstep(travel / Math.max(dt, 0.001), 1.24, 2.25)
        : 0,
      4,
      dt,
    );
    previous.copy(player);
    const asleep = !!d.sleep;
    if (asleep && !lastSleep) {
      const delta = (d.y === 0.75 ? 0.49 : angle + 2.38) - d.yaw;
      offset = Math.atan2(Math.sin(delta), Math.cos(delta));
    }
    lastSleep = asleep;
    const k = 1 - Math.exp(-dt * 10);
    sleep += (+asleep - sleep) * (profile.steady ? 1 : 1 - Math.exp(-dt * 5));
    yaw = init
      ? yaw +
        Math.atan2(Math.sin(d.yaw - yaw), Math.cos(d.yaw - yaw)) *
          (1 - Math.exp(-dt * 24))
      : d.yaw;
    const near =
      1 - T.MathUtils.smoothstep(player.distanceTo(friend), 0.72, 1.2);
    const steering =
      stick.x !== 0 ||
      stick.z !== 0 ||
      [
        "KeyW",
        "KeyS",
        "KeyA",
        "KeyD",
        "ArrowLeft",
        "ArrowRight",
        "ArrowDown",
        "ArrowUp",
      ].some((k) => keys.has(k));
    const socialGoal =
      asleep || profile.steady || steering || manualView() ? 0 : near;
    if (social < 0.01)
      side =
        (friend.x - player.x) * Math.cos(yaw) -
          (friend.z - player.z) * Math.sin(yaw) >
        0
          ? -1
          : 1;
    social += (socialGoal - social) * (1 - Math.exp(-dt * 5));
    const heading = yaw + offset * sleep + side * 0.81 * social;
    const y = player.y + (low ? 0.144 : 0.226) - sleep * 0.082;
    focus.set(
      T.MathUtils.lerp(player.x, friend.x, social * 0.44),
      init && !profile.steady
        ? T.MathUtils.clamp(focus.y + (y - focus.y) * k, y - 0.09, y + 0.09)
        : y,
      T.MathUtils.lerp(player.z, friend.z, social * 0.44),
    );
    init = true;

    let desired = low
      ? 0.025
      : Math.max(
          d.z > 4 && player.y < 0.4 ? -0.115 : 0.045,
          stick.pitch * (1 - sleep) + 0.31 * sleep,
        );
    const reach =
      (low ? 0.86 : 1.32) -
      0.38 * sleep +
      0.12 * social +
      (profile.steady || low ? 0 : 0.15 * acceleration);
    // A short broad phase keeps the extra camera probes local to the player.
    nearby.length = 0;
    localBox.min.copy(focus).addScalar(-1.85);
    localBox.max.copy(focus).addScalar(1.85);
    for (const b of blockers) {
      if (!localBox.intersectsBox(b.padding) || !b.obj.visible) continue;
      let parent = b.obj.parent;
      while (parent?.visible) parent = parent.parent;
      if (!parent) nearby.push(b);
    }
    // Look over furniture or along the underside of a shelf. No world mesh
    // is ever hidden by the camera, including merged meshes and stair landings.
    dist += (reach - dist) * k;
    const wanted = desired;
    let best = -Infinity,
      targetYaw = 0;
    function probe(delta: number, elevation: number) {
      direction(heading + delta, elevation);
      const length = allowed(dist);
      const value =
        Math.min(length, 1.13) -
        0.18 * Math.abs(elevation - wanted) -
        0.26 * Math.abs(delta) -
        0.1 * Math.abs(delta - orbit) -
        0.09 * Math.abs(elevation - pitch);
      if (value > best) {
        best = value;
        desired = elevation;
        targetYaw = delta;
      }
      return length;
    }
    if (probe(0, wanted) < Math.min(dist, 1.08)) {
      probe(0, 0);
      if (!low)
        for (const p of [0.35, 0.58, 0.82, 1.04, 1.23, 1.39, 1.49]) probe(0, p);
      if (best < 0.58) {
        for (const sign of [1, -1])
          for (const delta of [0.62, 1.17, 1.52]) {
            probe(sign * delta, 0.015);
            if (!low) probe(sign * delta, 0.46);
          }
      }
    }
    pitch = T.MathUtils.damp(pitch, desired, 12, dt);
    orbit = T.MathUtils.damp(orbit, targetYaw, 10, dt);
    direction(heading + orbit, pitch);
    let clearance = allowed(dist);
    // A sharp turn can put the old angle inside a wall before easing finishes.
    if (clearance < 0.52) {
      direction(heading + targetYaw, desired);
      const alt = allowed(dist);
      if (alt > clearance + 0.12) {
        pitch = desired;
        orbit = targetYaw;
        clearance = alt;
      } else direction(heading + orbit, pitch);
    }
    boom = Math.min(clearance, T.MathUtils.damp(boom, clearance, 7, dt));
    camera.position.copy(focus).addScaledVector(dir, boom);
    camera.position.y = Math.max(0.085, camera.position.y);
    camera.lookAt(focus);
  };
}

export const manualView = () => performance.now() < stick.manualUntil;
// A held direction stays in world space while the lens catches up.
export function steeringFrame() {
  let anchor = 0,
    active = false,
    input = 0,
    duration = 0;
  return (a: number, b: number, dt: number, locked: boolean) => {
    const direction = Math.atan2(-a, b);
    if (
      locked ||
      !profile.follow ||
      profile.steady ||
      manualView() ||
      b < -0.05 ||
      Math.hypot(a, b) < 0.12
    ) {
      active = false;
      return d.yaw;
    }
    if (!active || Math.abs(direction - input) > 0.55) {
      anchor = d.yaw;
      duration = 0;
      active = true;
      input = direction;
    }
    duration += dt;
    if (duration > 0.22) {
      const target = anchor + direction;
      d.yaw +=
        Math.atan2(Math.sin(target - d.yaw), Math.cos(target - d.yaw)) *
        (1 - Math.exp(-dt * 2.4));
    }
    return anchor;
  };
}
