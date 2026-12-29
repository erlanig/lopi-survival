import { flowerRack, vases, vaseKey } from "./flowers";
import { fruit } from "./orchard";
import { put, cyl, egg } from "./model";
let R: typeof import("@dimforge/rapier3d-compat").default;
export const physicsReady = import("@dimforge/rapier3d-compat").then(
  async (engine) => {
    R = engine.default;
    await R.init();
  },
);
import * as T from "three";
import type { house } from "./house";
import { d, interact, tone, mischief, save } from "./day";
import { action, net, prank } from "./online";
export function dynamics(room: ReturnType<typeof house>) {
  const flowers = flowerRack(room),
    first = 4 + fruit.length;

  const sim = new R.World({ x: 0, y: -9.81, z: 0 }),
    events = new R.EventQueue(true);
  sim.timestep = 1 / 120;
  function obstacle(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    l: number,
  ) {
    if (w > 0 && l > 0 && h > 0)
      sim.createCollider(
        R.ColliderDesc.cuboid(w / 2, h / 2, l / 2)
          .setTranslation(x, y, z)
          .setFriction(0.45),
      );
  }
  obstacle(-1, -0.1, 25.5, 22, 0.2, 61);
  // Props rest on the finished surface instead of sinking below rugs and tiles.
  const finishes = [
    [0, 1.35, 3.95, 2.25, 0, 0.031],
    [-2, -2.84, 3.91, 4.26, 0, 0.006],
    [3.4, -0.15, 4.1, 3.2, 3, 0.022],
    [5.67, 9.61, 3.71, 8.72, 0, 0.022],
  ];
  for (const [x, z, w, l, b, h] of finishes) obstacle(x, b + h / 2, z, w, h, l);
  function support(p: number[]) {
    let y = 0;
    for (const w of room.walls) {
      if (
        w.h <= p[1] + 0.03 &&
        Math.abs(p[0] - w.x) <= w.w / 2 &&
        Math.abs(p[2] - w.z) <= w.l / 2
      )
        y = Math.max(y, w.h);
    }
    for (const [x, z, w, l, b, h] of finishes) {
      if (
        b + h <= p[1] + 0.03 &&
        Math.abs(p[0] - x) <= w / 2 &&
        Math.abs(p[2] - z) <= l / 2
      )
        y = Math.max(y, b + h);
    }
    return y;
  }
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
    R.ColliderDesc.cylinder(0.12, 0.078),
    R.ColliderDesc.cuboid(0.013, 0.013, 0.12),
    R.ColliderDesc.cuboid(0.117, 0.075, 0.085),
    R.ColliderDesc.ball(0.135),
    ...fruit.map(() => R.ColliderDesc.ball(0.09)),
    ...flowers.map(() => R.ColliderDesc.cylinder(0.13, 0.088)),
  ];
  const outcome = objects.map(() => 0),
    touched = objects.map(() => false),
    last = objects.map(() => -2);
  const starts = objects.map((o) => o.position.clone());
  const indexes = new Map<number, number>();
  const bodies = objects.map((o, i) => {
    const { x, y, z } = o.position;
    const rb = sim.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(x, y, z)
        .setCcdEnabled(true)
        .setLinearDamping(
          i >= first ? 0.21 : i >= 4 ? 1.31 : i === 3 ? 2.48 : 0.41,
        )
        .setAngularDamping(1.43),
    );
    const collider = sim.createCollider(
      shapes[i]
        .setMass([0.09, 0.025, 0.18, 0.21][i] ?? 0.115)
        .setFriction(i === 3 ? 0.31 : 0.39)
        .setRestitution(i === 3 ? 0.53 : i === 0 ? 0.16 : 0.22)
        .setActiveEvents(R.ActiveEvents.COLLISION_EVENTS),
      rb,
    );
    indexes.set(collider.handle, i);
    return rb;
  });
  const fragile = (i: number) => i === 0 || i >= first;
  const velocities = objects.map(() => new T.Vector3());
  function impact(handle: number, other: number) {
    const i = indexes.get(handle);
    if (i === undefined || outcome[i] === 2) return;
    const b = bodies[i],
      p = b.translation(),
      j = indexes.get(other);
    const v = velocities[i],
      u = j === undefined ? undefined : velocities[j];
    let speed = 0;
    sim.contactPair(sim.getCollider(handle), sim.getCollider(other), (m) => {
      const n = m.normal();
      speed = Math.max(
        speed,
        Math.abs(
          (v.x - (u?.x ?? 0)) * n.x +
            (v.y - (u?.y ?? 0)) * n.y +
            (v.z - (u?.z ?? 0)) * n.z,
        ),
      );
    });
    if (fragile(i) && touched[i] && p.y < starts[i].y - 0.17) {
      const soft =
        (p.x < -1.49 && p.z > -3.65 && p.z < -0.65 && p.y > 3.5) ||
        (p.y < 0.26 && Math.abs(p.x) < 1.83 && Math.abs(p.z - 1.35) < 1);
      const broken = !soft && speed > (i === 0 ? 3.05 : 3.95);
      const prev = outcome[i];
      if (broken || !prev) {
        outcome[i] = broken ? 2 : 1;
        if (broken) {
          b.setEnabled(false);
          tone(1620, 0.27, 890);
          tone(2100, 0.43, 430);
        }
        if (!net.active) {
          if (i === 0) {
            if (broken) mischief(5, "Gelas pecah!");
          } else
            mischief(
              broken ? (prev ? 10 : 15) : 5,
              broken ? "Vas pecah!" : "Vas jatuh, masih utuh",
            );
        }
      }
    }
    if (speed > 1 && clock - last[i] > 0.12) {
      last[i] = clock;
      tone(
        [730, 920, 165, 205][i] ?? 264,
        0.16,
        120,
        Math.min(0.08, speed * 0.018),
      );
    }
  }
  function substep() {
    bodies.forEach((b, i) => {
      if (b.isEnabled() && !b.isSleeping()) {
        const v = b.linvel();
        velocities[i].set(v.x, v.y, v.z);
      } else velocities[i].set(0, 0, 0);
    });
    sim.step(events);
    events.drainCollisionEvents((a, b, start) => {
      if (start) {
        impact(a, b);
        impact(b, a);
      }
    });
  }
  const owners = objects.map(() => 0),
    next = objects.map(() => 0);
  let session = d,
    clock = 0;
  const zero = { x: 0, y: 0, z: 0 };
  function reset() {
    session = d;
    clock = 0;
    bodies.forEach((b, i) => {
      const data = d.objects[i],
        p = starts[i].clone();
      if (data) p.fromArray(data);
      else if (d.fallen.includes(ids[i])) {
        p.z += 0.56;
        p.y = 0.13;
      }
      outcome[i] = data?.[7] ?? 0;
      touched[i] =
        !!outcome[i] ||
        (fragile(i) && !!data && Math.abs(data[1] - starts[i].y) > 0.035);
      b.setEnabled(outcome[i] !== 2);
      b.setTranslation(p, true);
      b.setRotation(
        data
          ? { x: data[3], y: data[4], z: data[5], w: data[6] }
          : { ...zero, w: 1 },
        true,
      );
      b.setLinvel(zero, true);
      b.setAngvel(zero, true);
      last[i] = -2;
      next[i] = 0;
    });
  }
  reset();
  let lastGoal = -1;
  function tap(i: number, slot: number, manual: boolean, speed: number) {
    const b = bodies[i],
      p = b.translation();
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
    touched[i] = true;
    if (i >= first) {
      if (manual) {
        dx = -1;
        dz = Math.max(-0.65, Math.min(0.65, z / Math.max(0.1, r)));
      }
      const f = manual
        ? 1.12 + Math.max(0, p.x - 0.32) * 3.4
        : Math.min(3.6, 0.49 + speed * 1.12);
      b.setLinvel({ x: dx * f, y: 0.16 * f, z: dz * f }, true);
      b.setAngvel({ x: dz * f * 2, y: 0, z: -dx * f * 2 }, true);
    } else if (i >= 4) {
      const impulse = (0.46 + Math.min(2.8, speed) * 0.82) * b.mass();
      b.applyImpulseAtPoint(
        { x: dx * impulse, y: 0.24 * impulse, z: dz * impulse },
        { x: p.x - dz * 0.024, y: p.y + 0.037, z: p.z + dx * 0.024 },
        true,
      );
    } else {
      const f =
        i === 0 && !manual ? Math.min(power, 0.45 + speed * 1.33) : power;
      b.setLinvel({ x: dx * f, y: manual ? 1.04 : 0.49, z: dz * f }, true);
      b.setAngvel(
        i === 1
          ? { x: dz * 2, y: 8, z: -dx * 11 }
          : { x: dz * 10, y: dx * 2, z: -dx * 10 },
        true,
      );
    }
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
        p = ball.translation();
      if (
        lastGoal !== net.match.goal ||
        p.x < -2 ||
        p.x > 3.7 ||
        p.z < 5.1 ||
        p.z > 12.3
      ) {
        lastGoal = net.match.goal;
        ball.wakeUp();
        ball.setTranslation({ x: 0.84, y: 0.36, z: 8.55 }, true);
        ball.setLinvel(zero, true);
        ball.setAngvel(zero, true);
      }
    }
    bodies.forEach((_, i) => {
      if (outcome[i] === 2) return;
      tap(i, 0, false, speed);
      if (net.active) tap(i, 1, false, net.remote.v);
    });

    substep();
    substep();
    bodies.forEach((b, i) => {
      if (
        b.isSleeping() &&
        d.objects[i] &&
        d.objects[i].length === (fragile(i) ? 8 : 7)
      )
        return;
      const p = b.translation(),
        q = b.rotation();
      if (i < 3 && p.y < 0.54 && !d.fallen.includes(ids[i])) {
        if (net.active) {
          d.fallen.push(ids[i]);
          prank(ids[i], owners[i]);
        } else interact(ids[i]);
      }
      const changed = fragile(i) && (d.objects[i]?.[7] ?? 0) !== outcome[i];
      d.objects[i] = [p.x, p.y, p.z, q.x, q.y, q.z, q.w];
      if (fragile(i)) {
        d.objects[i].push(outcome[i]);
        if (changed && !net.active) save();
      }
    });
  }
  const shards = put(room.ball.parent!, new T.Group());
  shards.visible = false;
  shards.userData.dynamic = true;
  const fragments = Array.from({ length: 15 }, (_, i) => {
    const piece = put(
      shards,
      new T.Mesh(
        new T.TetrahedronGeometry(0.026),
        new T.MeshStandardMaterial({
          color: i % 3 ? "#ed8c83" : "#ffceaa",
          roughness: 0.21,
        }),
      ),
    );
    piece.scale.set(1.2, 0.21, 0.68);
    piece.castShadow = true;
    return piece;
  });
  let scatter = 0,
    firstFrame = true;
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
      if (i === 0) {
        const broken = pose[7] === 2;
        o.visible = !broken;
        shards.visible = broken;
        if (broken) {
          scatter = firstFrame ? 1 : Math.min(1, scatter + dt * 1.86);
          shards.position.set(pose[0], support(pose) + 0.009, pose[2]);
          fragments.forEach((piece, j) => {
            const a = j * 2.39996,
              radius = (0.088 + 0.019 * j) * (1 - (1 - scatter) ** 3);
            const hop =
              Math.abs(Math.sin(Math.PI * scatter * 2)) *
              (1 - scatter) *
              (0.09 + j * 0.009);
            piece.position.set(Math.cos(a) * radius, hop, Math.sin(a) * radius);
            piece.rotation.set(hop * 18, a + scatter * (j % 4), hop * 14);
          });
          return;
        } else scatter = 0;
      }
      if (i >= first) {
        const { pieces } = flowers[i - first];
        o.visible = pose[7] !== 2;
        if (pose[7] !== 2) pieces.scale.setScalar(0.15);
        pieces.visible = pose[7] === 2;
        if (pieces.visible)
          pieces.scale.setScalar(T.MathUtils.damp(pieces.scale.x, 1, 10, dt));
        if (pieces.visible)
          pieces.position.set(pose[0], support(pose) + 0.004, pose[2]);
        return;
      }
      if (i >= 4) return;
      const item = room.items[i === 3 ? 2 : i + 6];
      item[1] = o.position.x;
      item[2] = o.position.y - [0.12, 0.013, 0.075, 0.135][i];
      item[3] = o.position.z;
    });
    firstFrame = false;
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
  return {
    push,
    step,
    render,
    prompt,
    dispose() {
      events.free();
      sim.free();
    },
  };
}
