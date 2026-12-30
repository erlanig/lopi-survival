import { group, shared, peers, freshPeer, worldSend, crates } from "./party";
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
  for (const wall of room.walls) {
    if (wall === room.slider) continue;
    const { x, z, w, l, b, h } = wall;
    obstacle(x, (b + h) / 2, z, w, h - b, l);
  }
  const slide = room.interactive
    ? sim.createRigidBody(
        R.RigidBodyDesc.kinematicPositionBased().setTranslation(
          room.slider.x,
          0.4,
          2,
        ),
      )
    : null;
  if (slide)
    sim.createCollider(
      R.ColliderDesc.cuboid(0.26, 0.08, 0.455).setFriction(0.65),
      slide,
    );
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
  // Boxes are kinematic supports, so a prop can land on a stack.
  const supports = Array.from({ length: 4 }, () =>
    sim.createCollider(
      R.ColliderDesc.cuboid(0.285, 0.205, 0.305).setEnabled(false),
    ),
  );
  function updateBoxes() {
    const me = group.getState().slot;
    supports.forEach((collider, i) => {
      const b =
        me >= 0
          ? i === me
            ? d.crate
            : crates.get(i)
          : i === 0
            ? d.crate
            : i === 1 && net.active
              ? net.remote.crate
              : null;
      const resting = !!b && b[3] === 0;
      if (resting && b) {
        const p = collider.translation();
        if (
          p.x !== Math.fround(b[0]) ||
          p.z !== Math.fround(b[2]) ||
          p.y !== Math.fround(b[1] + 0.205)
        )
          collider.setTranslation({ x: b[0], y: b[1] + 0.205, z: b[2] });
      }
      if (collider.isEnabled() !== resting) collider.setEnabled(resting);
    });
  }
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
    if (j !== undefined && touched[j] && speed > 0.32) {
      touched[i] = true;
      owners[i] = owners[j];
    }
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
  function tap(
    i: number,
    slot: number,
    manual: boolean,
    speed: number,
    vx = 0,
    vz = 0,
  ) {
    const b = bodies[i],
      p = b.translation();
    const peer = slot >= 2 ? peers.get(slot - 2) : null;
    const actor = peer
      ? { x: peer[0], y: peer[1], z: peer[2], a: peer[3] }
      : slot === 0
        ? d
        : net.remote;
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
      const yaw = slot === 0 ? d.yaw : (peer?.[3] ?? net.remote.a);
      dx = [-0.92, 0.22, 0.96, -Math.sin(yaw)][i] ?? -Math.sin(yaw);
      dz = [0.39, 0.97, 0.23, -Math.cos(yaw)][i] ?? -Math.cos(yaw);
    }
    const localMotion =
      slot === 0 && !manual && speed > 0.09 && Math.hypot(vx, vz) > 0.09;
    if (localMotion) {
      const relative = (vx - b.linvel().x) * dx + (vz - b.linvel().z) * dz;
      if (relative <= 0.025) return;
      speed = Math.min(3.2, relative);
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
    } else if (!manual) {
      // A glancing contact transfers less energy than running straight at a prop.
      const a = peer?.[3] ?? (slot === 0 ? d.yaw : net.remote.a);
      const approach = localMotion
        ? 1
        : Math.max(0, -Math.sin(a) * dx - Math.cos(a) * dz);
      const strength =
        b.mass() *
        Math.min(
          4.8,
          (0.18 + speed * (0.5 + 0.9 * approach)) * (i === 3 ? 1.55 : 1),
        );
      b.applyImpulseAtPoint(
        { x: dx * strength, y: 0.12 * strength, z: dz * strength },
        { x: p.x - dz * 0.026, y: p.y + top * 0.56, z: p.z + dx * 0.026 },
        true,
      );
    } else {
      b.setLinvel({ x: dx * power, y: 1.04, z: dz * power }, true);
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
    if (group.getState().slot >= 0 && shared.pilot !== group.getState().slot)
      worldSend({ type: "pushProp", index: i });
    else if (net.active && !net.host) action(id);
    else tap(i, 0, true, 0);
    if (i === 3 && !net.active) interact("Main");
    return true;
  }
  let lease = -1,
    frames = 0;
  function step(speed: number, vx = 0, vz = 0) {
    slide?.setNextKinematicTranslation({ x: room.slider.x, y: 0.4, z: 2 });
    if (d.free && d.newToy) {
      d.newToy = false;
      const toy = bodies[3];
      toy.setTranslation({ x: 0.58, y: 0.61, z: 2.13 }, true);
      toy.setLinvel({ x: -0.73, y: 0.45, z: -1.85 }, true);
      toy.setAngvel({ x: -9, y: 0, z: 4 }, true);
      if (!room.ball.getObjectByName("lan-band")) {
        const stripe = new T.Mesh(
          new T.TorusGeometry(1, 0.069, 6, 30),
          new T.MeshStandardMaterial({ color: "#ffdc79" }),
        );
        stripe.name = "lan-band";
        room.ball.add(stripe);
      }
    }
    const { slot } = group.getState();
    if (slot >= 0) {
      if (shared.pilot !== slot) return;
      if (lease !== shared.lease) {
        lease = shared.lease;
        reset();
        shared.velocity.forEach(([x, y, z, a, b, c], i) => {
          bodies[i].setLinvel({ x, y, z }, true);
          bodies[i].setAngvel({ x: a, y: b, z: c }, true);
        });
      }
    }
    updateBoxes();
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
      tap(i, 0, false, speed, vx, vz);
      if (net.active) tap(i, 1, false, net.remote.v);
    });

    if (slot >= 0) {
      for (const [id, p] of peers) {
        if (!freshPeer(id) || p[6]) continue;
        const push = shared.pushes.get(id);
        if (push !== undefined) tap(push, id + 2, true, 0);
        bodies.forEach((_, i) => {
          if (i !== push) tap(i, id + 2, false, Math.min(3, p[4]));
        });
      }
      shared.pushes.clear();
    }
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
    if (slot >= 0 && ++frames % 4 === 0) {
      const velocity = bodies.map((b) => {
        const v = b.linvel(),
          w = b.angvel();
        return [v.x, v.y, v.z, w.x, w.y, w.z].map(
          (n) => Math.round(n * 1000) / 1000,
        );
      });
      worldSend({
        type: "world",
        lease,
        objects: d.objects.map((row) =>
          row.map((n) => Math.round(n * 100000) / 100000),
        ),
        fallen: d.fallen.filter((n) => ["gelas", "pulpen", "tisu"].includes(n)),
        velocity,
      });
    }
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
    const k =
      1 -
      Math.exp(
        -dt *
          (guest ||
          (group.getState().slot >= 0 && shared.pilot !== group.getState().slot)
            ? 24
            : 55),
      );
    objects.forEach((o, i) => {
      const pose = state[i];
      if (!pose) return;
      o.position.lerp(temp.fromArray(pose), k);
      o.quaternion.slerp(rot.fromArray(pose, 3), k);
      const clean = d.free && d.cleaned.includes(i);
      const remaining = d.free && d.sweeping === i ? 1 - d.sweepProgress : 1;
      if (i === 0) {
        const broken = pose[7] === 2;
        o.visible = !broken;
        shards.visible = broken && !clean;
        shards.scale.setScalar(remaining);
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
        const { pieces, bouquet } = flowers[i - first];
        const dx = d.x - pose[0],
          dz = d.z - pose[2];
        const bend =
          1 -
          T.MathUtils.smoothstep(
            Math.hypot(dx, d.y + 0.25 - pose[1], dz),
            0.12,
            0.49,
          );
        bouquet.rotation.x = T.MathUtils.damp(
          bouquet.rotation.x,
          -dz * bend * 1.4,
          12,
          dt,
        );
        bouquet.rotation.z = T.MathUtils.damp(
          bouquet.rotation.z,
          dx * bend * 1.4,
          12,
          dt,
        );
        o.visible = pose[7] !== 2;
        if (pose[7] !== 2) pieces.scale.setScalar(0.15);
        pieces.visible = pose[7] === 2 && !clean;
        if (pieces.visible)
          pieces.scale.setScalar(
            T.MathUtils.damp(pieces.scale.x, remaining, 10, dt),
          );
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
