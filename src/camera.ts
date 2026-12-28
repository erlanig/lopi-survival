import * as T from "three";
import { d, stick, profile, keys } from "./day";

// Geometry bounds include cushions, foliage and trim, even without game colliders.
export function follow(scene: T.Scene, camera: T.Camera) {
  scene.updateMatrixWorld(true);
  const blockers: { obj: T.Mesh; box: T.Box3 }[] = [];
  scene.traverse((obj) => {
    if (
      obj.userData.dynamic ||
      obj.parent?.userData.dynamic ||
      !(obj instanceof T.Mesh) ||
      !obj.visible ||
      obj.material.transparent
    )
      return;
    const box = new T.Box3().setFromObject(obj);
    if (box.max.y < 0.06 || box.min.y > 5.9) return;
    blockers.push({ obj, box: box.expandByScalar(0.046) });
  });
  const focus = new T.Vector3(),
    dir = new T.Vector3(),
    hit = new T.Vector3(),
    ray = new T.Ray(focus, dir);
  let boom = 1.32,
    acceleration = 0;
  const screenClearance = new T.Box3(),
    previous = new T.Vector3();
  let social = 0,
    side = 1,
    pitch = 0.42,
    sleep = 0,
    offset = 0,
    lastSleep = false,
    dist = 1.27,
    init = false,
    yaw = 0;
  const cut = new Map<T.Mesh, number>();
  const releaseBox = new T.Box3();
  return (
    dt: number,
    low: boolean,
    angle: number,
    friend: T.Vector3,
    player: T.Vector3,
    home = false,
  ) => {
    if (home) {
      for (const mesh of cut.keys()) mesh.visible = true;
      cut.clear();
      return;
    }
    const travel = player.distanceTo(previous);
    if (!init || travel > 1.8) {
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
    const sx = Math.sin(heading),
      sz = Math.cos(heading);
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
    // Raise the boom over low furniture. A wall near the player calls for an overhead view.
    dir.set(sx, 0, sz);
    for (const { box, obj } of blockers) {
      if (!obj.parent?.visible) continue;
      if (
        low ||
        box.max.y < focus.y ||
        box.min.y > focus.y + 0.46 ||
        !ray.intersectBox(box, hit)
      )
        continue;
      const r = hit.distanceTo(focus);
      if (r > reach || box.containsPoint(focus)) continue;
      if (box.max.y > focus.y + 1.13)
        desired = Math.max(
          desired,
          Math.acos(Math.min(1, Math.max(0.09, r - 0.03) / reach)),
        );
      else if (box.max.y < focus.y + 1)
        desired = Math.max(
          desired,
          Math.atan2(box.max.y - focus.y + 0.025, Math.max(0.12, r)),
        );
    }
    desired = Math.min(desired, 1.48);
    pitch += (desired - pitch) * k;
    dist += (reach - dist) * k;
    dir.set(sx * Math.cos(pitch), Math.sin(pitch), sz * Math.cos(pitch));
    // Contract the boom before the near plane crosses a wall, ease out after clearance.
    let clearance = dist;
    for (const { box, obj } of blockers) {
      if (
        !obj.parent?.visible ||
        box.max.y < focus.y - 0.1 ||
        box.min.y > focus.y + dist + 0.1
      )
        continue;
      screenClearance.copy(box).expandByScalar(0.056);
      if (
        screenClearance.containsPoint(focus) ||
        !ray.intersectBox(screenClearance, hit)
      )
        continue;
      const distance = hit.distanceTo(focus);
      if (distance > 0.86 && distance < clearance) clearance = distance;
    }
    boom = Math.min(clearance, T.MathUtils.damp(boom, clearance, 6, dt));
    // Keep a safe framing distance. Cut away only the actual pieces crossing the sight line.
    // Hide immediately on contact, but require clearance and a short stable interval to restore.
    for (const { obj, box } of blockers) {
      const pending = cut.get(obj);
      const bounds =
        pending === undefined
          ? box
          : releaseBox.copy(box).expandByScalar(0.045);
      if (
        obj.parent?.visible &&
        bounds.max.y >= focus.y - 0.06 &&
        (bounds.containsPoint(focus) ||
          (ray.intersectBox(bounds, hit) &&
            hit.distanceToSquared(focus) <= boom * boom))
      ) {
        cut.set(obj, 0);
        obj.visible = false;
      } else if (pending !== undefined) {
        if (pending + dt >= 0.14) {
          cut.delete(obj);
          obj.visible = true;
        } else cut.set(obj, pending + dt);
      }
    }
    camera.position.copy(focus).addScaledVector(dir, boom);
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
