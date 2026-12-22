import { flowerRack, vases, vaseKey } from "./flowers";
import { fruit } from "./orchard";
import { put, cyl, egg } from "./model";
import * as C from "cannon-es";
import * as T from "three";
import type { house } from "./house";
import { d, interact, tone, mischief, save } from "./day";
import { action, net, prank } from "./online";
export function dynamics(room: ReturnType<typeof house>) {
  const flowers = flowerRack(room),
    first = 4 + fruit.length;
  const sim = new C.World({
    gravity: new C.Vec3(0, -9.81, 0),
    allowSleep: true,
  });
  sim.defaultContactMaterial.friction = 0.35;
  sim.defaultContactMaterial.restitution = 0.27;
  function obstacle(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
  ) {
    sim.addBody(
      new C.Body({
        shape: new C.Box(new C.Vec3(w / 2, h / 2, l / 2)),
        position: new C.Vec3(x, y, z),
      }),
    );
  }
  obstacle(-1, -0.1, 10, 22, 0.2, 30);
  sim.broadphase = new C.SAPBroadphase(sim);
  for (const { x, z, w, l, b, h } of room.walls)
    obstacle(x, (b + h) / 2, z, w, h - b, l);
  const ids = [
    "gelas",
    "pulpen",
    "tisu",
    "Main",
    ...fruit.map((_, i) => "apel" + i),
    ...vases.map((_, i) => vaseKey(i)),
  ];
  const apples = fruit.map(([x, y, z], i) => {
    const g = put(room.ball.parent!, new T.Group(), x, y, z);
    g.userData.dynamic = true;
    egg(g, i % 3 ? "#ca3431" : "#9fc236", 0, 0, 0, 0.091, 0.085, 0.091);
    cyl(g, "#7a4523", 0, 0.088, 0, 0.009, 0.065).rotation.z = 0.28;
    egg(g, "#428846", 0.029, 0.1, 0, 0.043, 0.012, 0.021).rotation.z = 0.32;
    return g;
  });
  const objects = [
    ...room.props,
    room.ball,
    ...apples,
    ...flowers.map((f) => f.root),
  ];
  const shapes = [
    new C.Cylinder(0.082, 0.062, 0.24, 14),
    new C.Box(new C.Vec3(0.013, 0.013, 0.12)),
    new C.Box(new C.Vec3(0.117, 0.075, 0.085)),
    new C.Sphere(0.135),
    ...fruit.map(() => new C.Sphere(0.09)),
    ...flowers.map(() => new C.Cylinder(0.092, 0.084, 0.26, 12)),
  ];
  const outcome = objects.map(() => 0),
    touched = objects.map(() => false);
  const bodies = objects.map((o, i) => {
    const p = o.position;
    const body = new C.Body({
      mass: [0.09, 0.025, 0.18, 0.21][i] ?? 0.115,
      shape: shapes[i],
      position: new C.Vec3(p.x, p.y, p.z),
      linearDamping: i >= first ? 0.19 : i >= 4 ? 0.73 : i === 3 ? 0.92 : 0.34,
      angularDamping: 0.76,
      sleepTimeLimit: 0.45,
      sleepSpeedLimit: 0.07,
    });
    sim.addBody(body);
    let last = -2;
    body.addEventListener("collide", (e: { contact: C.ContactEquation }) => {
      const v = Math.abs(e.contact.getImpactVelocityAlongNormal());
      if (
        i >= first &&
        touched[i] &&
        outcome[i] !== 2 &&
        body.position.y < body.initPosition.y - 0.17
      ) {
        const onBed =
          body.position.x < -1.49 &&
          body.position.z > -3.65 &&
          body.position.z < -0.65 &&
          body.position.y > 3.5;
        const broken = !onBed && v > 3.95;
        if (broken || !outcome[i]) {
          const previous = outcome[i];
          outcome[i] = broken ? 2 : 1;
          if (broken) {
            body.collisionResponse = false;
            body.collisionFilterMask = 0;
            body.sleep();
            tone(1620, 0.27, 890);
            tone(2100, 0.43, 430);
          }
          if (!net.active)
            mischief(
              broken ? (previous ? 10 : 15) : 5,
              broken ? "Vas pecah!" : "Vas jatuh, masih utuh",
            );
        }
      }
      if (v > 1 && clock - last > 0.12) {
        last = clock;
        tone(
          [730, 920, 165, 205][i] ?? 264,
          0.16,
          120,
          Math.min(0.08, v * 0.018),
        );
      }
    });
    return body;
  });
  const owners = objects.map(() => 0),
    next = objects.map(() => 0);
  let session = d;
  let clock = 0;
  function reset() {
    session = d;
    clock = 0;
    bodies.forEach((b, i) => {
      b.velocity.setZero();
      b.angularVelocity.setZero();
      b.position.copy(b.initPosition);
      b.quaternion.copy(b.initQuaternion);
      const data = d.objects[i];
      if (data) {
        b.position.set(data[0], data[1], data[2]);
        b.quaternion.set(data[3], data[4], data[5], data[6]);
      } else if (d.fallen.includes(ids[i])) {
        b.position.z += 0.56;
        b.position.y = 0.13;
      }
      outcome[i] = data?.[7] ?? 0;
      touched[i] =
        !!outcome[i] ||
        (i >= first && !!data && Math.abs(data[1] - b.initPosition.y) > 0.035);
      b.collisionResponse = outcome[i] !== 2;
      b.collisionFilterMask = outcome[i] === 2 ? 0 : -1;
      next[i] = 0;
      if (outcome[i] === 2) b.sleep();
      else b.wakeUp();
    });
  }
  reset();
  let lastGoal = -1;
  function tap(i: number, slot: number, manual: boolean, speed: number) {
    const b = bodies[i],
      p = b.position;
    const actor = slot === 0 ? d : net.remote;
    const x = p.x - actor.x,
      z = p.z - actor.z,
      r = Math.hypot(x, z);
    if (outcome[i] === 2) return;
    const top = i >= first ? 0.13 : ([0.12, 0.013, 0.075, 0.135][i] ?? 0.09);
    if (
      (!manual && clock < next[i]) ||
      p.y - top > actor.y + 0.32 ||
      p.y + top < actor.y - 0.035 ||
      r > (manual ? 0.81 : ([0.237, 0.21, 0.245, 0.27][i] ?? 0.225))
    )
      return;
    if (!manual && speed < 0.09) return;
    if (p.y > actor.y + 0.58) return;
    let dx = x / Math.max(0.01, r),
      dz = z / Math.max(0.01, r);
    if (manual || r < 0.04) {
      const yaw = slot === 0 ? d.yaw : net.remote.a;
      dx = [-0.92, 0.22, 0.96, -Math.sin(yaw)][i] ?? -Math.sin(yaw);
      dz = [0.39, 0.97, 0.23, -Math.cos(yaw)][i] ?? -Math.cos(yaw);
    }
    const power =
      (manual ? 2.55 : Math.min(3.8, 1.42 + speed * 1.04)) *
      (i === 3 ? 1.53 : 1);
    b.wakeUp();
    b.position.y += 0.006;
    if (i >= first) {
      touched[i] = true;
      if (manual) {
        dx = -1;
        dz = Math.max(-0.65, Math.min(0.65, z / Math.max(0.1, r)));
      }
      const f = manual
        ? 1.12 + Math.max(0, p.x - 0.32) * 3.4
        : Math.min(3.6, 0.49 + speed * 1.12);
      b.velocity.set(dx * f, 0.16 * f, dz * f);
      b.angularVelocity.set(dz * f * 2, 0, -dx * f * 2);
    } else if (i >= 4) {
      const impulse = (0.46 + Math.min(2.8, speed) * 0.82) * b.mass;
      b.applyImpulse(
        new C.Vec3(dx * impulse, 0.24 * impulse, dz * impulse),
        new C.Vec3(-dz * 0.024, 0.037, dx * 0.024),
      );
    } else b.velocity.set(dx * power, manual ? 1.04 : 0.49, dz * power);
    if (i === 1) b.angularVelocity.set(dz * 2, 8, -dx * 11);
    else if (i < 4) b.angularVelocity.set(dz * 10, dx * 2, -dx * 10);
    owners[i] = slot;
    next[i] = clock + 0.32;
    tone(370, 0.08, 220);
  }
  net.hit = (id) => {
    const i = ids.indexOf(id);
    if (i >= 0) tap(i, 1, true, 0);
  };
  function push(id: string) {
    const i = ids.indexOf(id);
    if (i < 0) return false;
    if (net.active && !net.host) action(id);
    else tap(i, 0, true, 0);
    if (i === 3 && !net.active) interact("Main");
    return true;
  }
  function step(speed: number) {
    if (net.active && !net.host) return;
    if (session !== d) reset();
    clock += 1 / 60;
    if (net.active && net.game === 6) {
      const ball = bodies[3],
        p = ball.position;
      if (
        lastGoal !== net.match.goal ||
        p.x < -2 ||
        p.x > 3.7 ||
        p.z < 5.1 ||
        p.z > 12.3
      ) {
        lastGoal = net.match.goal;
        ball.wakeUp();
        p.set(0.84, 0.36, 8.55);
        ball.velocity.setZero();
        ball.angularVelocity.setZero();
      }
    }
    bodies.forEach((_, i) => {
      if (outcome[i] === 2) return;
      tap(i, 0, false, speed);
      if (net.active) tap(i, 1, false, net.remote.v);
    });
    sim.step(1 / 120);
    sim.step(1 / 120);
    bodies.forEach((b, i) => {
      const p = b.position,
        q = b.quaternion;
      if (i < 3 && p.y < 0.54 && !d.fallen.includes(ids[i])) {
        if (net.active) {
          d.fallen.push(ids[i]);
          prank(ids[i], owners[i]);
        } else interact(ids[i]);
      }
      const changed = i >= first && (d.objects[i]?.[7] ?? 0) !== outcome[i];
      d.objects[i] = [p.x, p.y, p.z, q.x, q.y, q.z, q.w];
      if (i >= first) {
        d.objects[i].push(outcome[i]);
        if (changed && !net.active) save();
      }
    });
  }
  const temp = new T.Vector3(),
    rot = new T.Quaternion();
  function render(dt: number) {
    const guest = net.active && !net.host;
    const state = guest ? net.match.objects : d.objects;
    const k = 1 - Math.exp(-dt * (guest ? 24 : 55));
    objects.forEach((o, i) => {
      const pose = state[i];
      if (!pose) return;
      o.position.lerp(temp.fromArray(pose), k);
      o.quaternion.slerp(rot.fromArray(pose, 3), k);
      if (i >= first) {
        const { pieces } = flowers[i - first];
        o.visible = d.y > 1.9 && pose[7] !== 2;
        if (pose[7] !== 2) pieces.scale.setScalar(0.15);
        pieces.visible = d.y > 1.9 && pose[7] === 2;
        if (pieces.visible)
          pieces.scale.setScalar(T.MathUtils.damp(pieces.scale.x, 1, 10, dt));
        if (pieces.visible)
          pieces.position.set(
            pose[0],
            room.walls.reduce(
              (top, w) =>
                Math.abs(pose[0] - w.x) <= w.w / 2 &&
                Math.abs(pose[2] - w.z) <= w.l / 2 &&
                w.h < pose[1] + 0.03
                  ? Math.max(top, w.h)
                  : top,
              3,
            ) + 0.004,
            pose[2],
          );
        return;
      }
      if (i >= 4) {
        o.visible = d.z > 4;
        return;
      }
      const item = room.items[i === 3 ? 2 : i + 6];
      item[1] = o.position.x;
      item[2] = o.position.y - [0.12, 0.013, 0.075, 0.135][i];
      item[3] = o.position.z;
    });
  }
  function prompt() {
    const state = net.active && !net.host ? net.match.objects : d.objects;
    let best = 0.68,
      result = "";
    for (let i = first; i < objects.length; i++) {
      const p = state[i];
      if (!p || p[7] === 2 || Math.abs(p[1] - d.y) > 0.31) continue;
      const distance = Math.hypot(d.x - p[0], d.z - p[2]);
      if (distance < best) {
        best = distance;
        result = ids[i];
      }
    }
    return result;
  }
  return { push, step, render, prompt };
}
