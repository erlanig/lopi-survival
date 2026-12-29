import {
  group,
  groupSeek,
  groupHunter,
  action as groupAction,
  peers,
  crates,
  frozen,
} from "./party";
import { atRoost, treeClimb } from "./orchard";
import { nook, nooks } from "./online";
import { floodHeight, objective } from "./adventures";
import { storyPrompt, collectStory, keepsakes } from "./story";
import * as T from "three";
import { d, earn, keys, notify, tone, ui, set } from "./day";
import {
  blind,
  carSpot,
  conceal,
  doors,
  handles,
  hidden,
  moveDoor,
  net,
  searchVehicle,
} from "./online";
import { marker, nearSpot, coins, trail, zoneAt } from "./activities";
import { box, cyl, egg, put } from "./model";
function makeCrate(scene: T.Scene) {
  const g = put(scene, new T.Group());
  box(g, "#cf8f52", 0, 0.205, 0, 0.57, 0.41, 0.61, 0.016);
  box(g, "#f3c68b", 0, 0.413, 0, 0.114, 0.012, 0.61);
  for (const i of [-1, 1]) {
    box(g, "#7f4728", i * 0.286, 0.331, 0, 0.006, 0.035, 0.141, 0.003);
    box(g, "#bd7843", 0, 0.31, i * 0.307, 0.56, 0.008, 0.01);
    egg(g, "#40262a", 0, 0.171, i * 0.304, 0.131, 0.14, 0.005);
    for (const j of [-1, 1])
      box(
        g,
        "#40262a",
        j * 0.077,
        0.28,
        i * 0.306,
        0.071,
        0.072,
        0.007,
      ).rotation.z = j * 0.77;
  }
  return g;
}
export function secondary() {
  if (frozen() || d.carried || d.sleep || (blind() && net.active)) return "";
  if (
    (hidden() === 9 || (!hidden() && atRoost(d))) &&
    (!net.active || net.game === 1 || net.game === 12)
  )
    return doors() & 32 ? "Tutup kandang" : "Buka kandang";
  if (hidden()) return "";
  const idx = carSpot(d);
  if (idx >= 0 && doors() & (1 << idx))
    return idx === 4 ? "Tutup bagasi" : "Tutup pintu";
  if (d.crate[3] === 1) return "Taruh kardus";
  if (Math.hypot(d.x - d.crate[0], d.y - d.crate[1], d.z - d.crate[2]) < 0.91)
    return "Bawa kardus";
  return "";
}
function coinField(scene: T.Scene) {
  const g = new T.CylinderGeometry(0.115, 0.115, 0.036, 32);
  g.rotateX(Math.PI / 2);
  const batch = put(
    scene,
    new T.InstancedMesh(
      g,
      new T.MeshStandardMaterial({
        color: "#ffc330",
        emissive: "#9c4c02",
        roughness: 0.28,
      }),
      coins.length,
    ),
  );
  const inset = put(
    scene,
    new T.InstancedMesh(
      g,
      new T.MeshStandardMaterial({ color: "#ffe585", emissive: "#9c6308" }),
      coins.length,
    ),
  );
  const star = new T.OctahedronGeometry(0.059);
  const gems = put(
    scene,
    new T.InstancedMesh(
      star,
      new T.MeshStandardMaterial({ color: "#fc9829", emissive: "#b64205" }),
      coins.length,
    ),
  );
  const dummy = new T.Object3D();
  return (t: number) => {
    const seen = net.active ? net.match.found : d.found;
    let count = 0;
    if (
      (!net.active && !d.free && !d.morning) ||
      (net.active && (net.game === 3 || net.game === 9))
    )
      coins.forEach(([x, y, z], i) => {
        if (seen.includes(i)) return;
        dummy.position.set(x, y + 0.24 + 0.044 * Math.sin(2.7 * t + i), z);
        dummy.rotation.y = t * 1.94 + i;
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        batch.setMatrixAt(count, dummy.matrix);
        dummy.scale.set(0.79, 0.79, 1.1);
        dummy.updateMatrix();
        inset.setMatrixAt(count, dummy.matrix);
        dummy.scale.set(0.81, 1.18, 0.61);
        dummy.updateMatrix();
        gems.setMatrixAt(count++, dummy.matrix);
      });
    for (const m of [batch, inset, gems]) {
      m.count = count;
      m.frustumCulled = false;
      m.instanceMatrix.needsUpdate = true;
    }
  };
}
export function playground(scene: T.Scene) {
  const flood =
    net.active && net.game === 28
      ? put(
          scene,
          new T.Mesh(
            new T.PlaneGeometry(24, 41),
            new T.MeshStandardMaterial({
              color: "#499aca",
              transparent: true,
              opacity: 0.5,
              depthWrite: false,
              side: T.DoubleSide,
            }),
          ),
          -1,
          0,
          14,
        )
      : null;
  if (flood) flood.rotation.x = -Math.PI / 2;
  const climb = treeClimb();
  const keepsake = net.active ? null : keepsakes(scene);
  const local = makeCrate(scene),
    remote = makeCrate(scene);
  const companions =
    group.getState().slot >= 0
      ? Array.from({ length: 4 }, () => makeCrate(scene))
      : [];
  const renderCoins = coinField(scene);
  const ring = put(
    scene,
    new T.Mesh(
      new T.TorusGeometry(1, 0.045, 8, 56),
      new T.MeshStandardMaterial({ color: "#ffbf20", emissive: "#ea7409" }),
    ),
  );
  ring.rotation.x = Math.PI / 2;
  const beacon = put(
    scene,
    new T.Mesh(
      new T.CylinderGeometry(1, 1, 0.68, 40, 1, true),
      new T.MeshBasicMaterial({
        color: "#ffcb54",
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    ),
  );
  if (net.active && net.game === 6)
    for (const i of [-1, 1]) {
      const x = i < 0 ? -1.37 : 2.94,
        c = i < 0 ? "#ff4a73" : "#117b9c";
      for (const z of [7.55, 9.55]) cyl(scene, c, x, 0.411, z, 0.048, 0.822);
      box(scene, c, x, 0.815, 8.55, 0.09, 0.09, 2.095);
      for (let k = 0; k < 10; k++)
        box(
          scene,
          "#fffceb",
          x + i * 0.24,
          0.391,
          7.58 + k * 0.213,
          0.016,
          0.767,
          0.016,
        );
    }
  const inspect = (spot: number) =>
    groupHunter()
      ? groupAction({ type: "inspect", spot })
      : searchVehicle(spot);
  const isHunter = () =>
    groupHunter() ||
    (net.active && net.game === 1 && net.match.seeker === net.slot);
  const visits: [number, number, string, string][] = [
    [
      -2.55,
      39,
      "Sapa Bu Sari",
      "Bu Sari • Embun suka berjemur di bangku taman.",
    ],
    [7.1, 39, "Cicipi camilan", "Penjaga toko • Coba biskuit ikan ini, Pi!"],
    [-3, 46, "Periksa telapak", "Dokter • Telapaknya bersih. Boleh main lagi."],
    [
      5.7,
      46,
      "Istirahat di penitipan",
      "Lopi meregangkan kaki di atas bantal.",
    ],
    [2, 51, "Main air", "Cipratan air membasahi kumis Lopi!"],
  ];
  const stop = () =>
    !d.vet && !hidden() && (d.free || (net.active && net.game === 12))
      ? visits.findIndex(([x, z]) => Math.hypot(d.x - x, d.z - z) < 1.16)
      : -1;
  function prompt() {
    const index = stop();
    if (
      groupHunter() &&
      [...peers.values()].some(
        (p) =>
          p[6] === 8 && Math.hypot(p[0] - d.x, p[1] - d.y, p[2] - d.z) < 0.94,
      )
    )
      return "Cek kardus";
    if (index >= 0) return visits[index][2];
    if (net.active && blind()) return "";
    const h = hidden(),
      i = carSpot(d);
    if (!h && d.saga && !d.vet && !d.morning && storyPrompt())
      return storyPrompt();
    if (h >= 10) return "Keluar persembunyian";
    if (!h && (groupSeek() || (net.active && net.game === 1)) && nook(d) >= 0)
      return (isHunter() ? "Periksa " : "Sembunyi · ") + nooks[nook(d)][3];
    if (
      group.getState().slot >= 0 &&
      !h &&
      ["tag", "zones"].includes(group.getState().round?.mode ?? "") &&
      group.getState().round?.phase === "play"
    )
      return !climb.prompt() ? "" : climb.prompt();
    if (h === 9) return "Keluar kandang";
    if (!h && atRoost(d) && (!net.active || net.game === 1 || net.game === 12))
      return isHunter() ? "Periksa kandang" : "Masuk kandang";
    if (!h && climb.prompt()) return climb.prompt();
    if (h === 8) return "Keluar dari kardus";
    if (h >= 3) return h === 7 ? "Keluar bagasi" : "Keluar mobil";
    if (
      isHunter() &&
      net.remote.hide === 8 &&
      Math.hypot(net.remote.x - d.x, net.remote.y - d.y, net.remote.z - d.z) <
        0.9
    )
      return "Cek kardus";
    if (!net.active && !d.free && !d.vet && !d.morning && storyPrompt())
      return storyPrompt();
    if (!net.active && !d.free && d.day === 8 && d.chapter < 4 && i >= 0)
      return "";
    if (i >= 0) {
      const name =
        i === 4 ? "bagasi" : i % 2 ? "pintu belakang" : "pintu depan";
      if (isHunter()) return "Periksa " + name;
      if (!(doors() & (1 << i))) return "Buka " + name;
      if (!net.active || net.game === 1 || net.game === 12)
        return i === 4 ? "Masuk bagasi" : "Masuk mobil";
    }
    if (
      d.crate[3] === 1 &&
      !isHunter() &&
      (!net.active || net.game === 1 || net.game === 12)
    )
      return "Berlindung";
    return "";
  }
  function use(id: string) {
    if (!id || id !== prompt()) return false;
    const index = stop();
    if (index >= 0) {
      const stat = [3, 0, 3, 2, 3][index];
      d.stats[stat] = Math.min(100, d.stats[stat] + 15);
      notify(visits[index][3]);
      tone(486, 0.32, 834);
      return true;
    }
    if (d.saga && !d.vet && id === storyPrompt()) {
      collectStory();
      return true;
    }
    if (hidden() >= 10) {
      conceal(0);
      return true;
    }
    if (
      id !== "Cek kardus" &&
      (groupSeek() || (net.active && net.game === 1)) &&
      nook(d) >= 0 &&
      !hidden()
    ) {
      const spot = nook(d) + 10;
      if (isHunter()) inspect(spot);
      else conceal(spot);
      return true;
    }
    if (climb.begin(id)) return true;
    if (id === "Periksa kandang") {
      moveDoor(5, true);
      inspect(9);
      return true;
    }
    if (id === "Masuk kandang" || id === "Keluar kandang") {
      moveDoor(5, true);
      conceal(hidden() ? 0 : 9);
      return true;
    }
    if (!net.active && id === storyPrompt()) {
      collectStory();
      return true;
    }
    const h = hidden(),
      idx = carSpot(d);
    if (h === 8) {
      conceal(0);
      return true;
    }
    if (h >= 3) {
      moveDoor(h - 3, true);
      conceal(0);
      return true;
    }
    if (id === "Berlindung") {
      conceal(8);
      return true;
    }
    if (id === "Cek kardus") {
      inspect(8);
      return true;
    }
    if (idx >= 0) {
      if (isHunter()) {
        moveDoor(idx, true);
        inspect(idx + 3);
      } else if (doors() & (1 << idx)) {
        conceal(idx + 3);
        moveDoor(idx, false);
      } else moveDoor(idx, true);
      return true;
    }
    return false;
  }
  function step(
    ground: boolean,
    angle: number,
    free: (x: number, y: number, z: number, r: number, h: number) => boolean,
    floor: (x: number, y: number, z: number) => number,
  ) {
    if (keys.delete("KeyQ") && secondary()) {
      const i = carSpot(d);
      if (secondary().endsWith("kandang")) moveDoor(5, !(doors() & 32));
      else if (i >= 0 && doors() & (1 << i)) moveDoor(i, false);
      else if (d.crate[3] === 1) {
        const x = d.x - 0.54 * Math.sin(angle),
          z = d.z - 0.54 * Math.cos(angle),
          y = floor(x, d.y + 0.07, z);
        const stack = [...crates.values()].find(
          (b) =>
            !b[3] &&
            Math.hypot(x - b[0], z - b[2]) < 0.32 &&
            Math.abs(b[1] - d.y) < 0.14,
        );
        if (
          ground &&
          stack &&
          free(stack[0], stack[1] + 0.41, stack[2], 0.29, 0.42)
        ) {
          d.crate.splice(0, 4, stack[0], stack[1] + 0.41, stack[2], 0);
          tone(193, 0.2, 90);
        } else if (
          ground &&
          free(x, y, z, 0.29, 0.42) &&
          ![...peers.values()].some(
            (p) => Math.hypot(p[0] - x, p[1] - y, p[2] - z) < 0.49,
          )
        ) {
          d.crate.splice(0, 4, x, y, z, 0);
          tone(168, 0.25, 80);
        } else notify("Cari ruang kosong untuk menaruh kardus.");
      } else {
        if (
          [...crates.values()].some(
            (b) =>
              !b[3] &&
              b[1] > d.crate[1] + 0.3 &&
              Math.hypot(b[0] - d.crate[0], b[2] - d.crate[2]) < 0.38,
          )
        ) {
          notify("Angkat kardus atas dulu.");
          return;
        }
        d.crate[3] = 1;
        tone();
      }
    }
    if (!net.active && !d.morning && !d.free) {
      coins.forEach((s, i) => {
        if (!d.found.includes(i) && nearSpot(d, s)) {
          d.found.push(i);
          earn(5);
          notify("+5 koin • " + s[3]);
        }
      });
    }
  }
  const crown = put(scene, new T.Group());
  if (net.active && net.game === 11) {
    cyl(crown, "#ee960a", 0, 0, 0, 0.106, 0.047);
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      egg(
        crown,
        "#ffcb34",
        0.085 * Math.sin(a),
        0.032,
        0.085 * Math.cos(a),
        0.027,
        0.052,
        0.027,
      );
    }
  }
  if (net.active && net.game === 7) {
    for (const mat of [ring.material, beacon.material]) {
      mat.color.set("#ff1637");
      if (mat instanceof T.MeshStandardMaterial) mat.emissive.set("#ed001f");
    }
  }
  function render(t: number, angle: number) {
    if (net.active && net.game === 11) {
      const p = net.match.seeker === net.slot ? d : net.remote;
      crown.position.set(p.x, p.y + 0.65 + 0.025 * Math.sin(t * 5), p.z);
      crown.rotation.y = t;
    }
    if (flood) {
      flood.visible = t > 30;
      flood.position.y = floodHeight(t) + 0.014 * Math.sin(t * 3);
    }
    renderCoins(t);
    keepsake?.(t);
    const target = net.active
      ? (objective(net.game, net.match, net.slot) ??
        marker(net.game, t, net.match.points, net.slot))
      : null;
    beacon.visible = ring.visible = !!(net.active && target);
    if (target) {
      const [x, y, z] = target,
        r = net.game === 7 ? 0.61 : net.game === 5 ? 1.03 : 0.76;
      ring.position.set(x, y + 0.063, z);
      beacon.position.set(x, y + 0.392, z);
      ring.scale.setScalar(r);
      beacon.scale.set(r, net.game === 7 ? 0.09 : 1, r);
      if (net.game === 7) beacon.position.y = 0.07;
    }
    companions.forEach((o, i) => {
      const b = crates.get(i),
        p = peers.get(i);
      o.visible = !!(b && p && (!b[3] || !p[6] || p[6] === 8));
      if (!b || !p || !o.visible) return;
      const held = !!b[3],
        covered = p[6] === 8,
        r = covered ? 0 : 0.32;
      o.scale.setScalar(!held ? 1 : covered ? 1.14 : 0.67);
      o.rotation.y = held ? p[3] : 0;
      if (held)
        o.position.set(
          p[0] - Math.sin(p[3]) * r,
          p[1] + (covered ? 0 : 0.121),
          p[2] - Math.cos(p[3]) * r,
        );
      else o.position.fromArray(b);
    });
    for (const [i, crate] of [local, remote].entries()) {
      if (i && !net.active) {
        crate.visible = false;
        continue;
      }
      const p = i ? net.remote : d,
        hide = i ? net.remote.hide : hidden();
      const [x, y, z, held] = p.crate;
      crate.visible = held >= 0 && (!held || !hide || hide === 8);
      if (!held) {
        crate.position.set(x, y, z);
        crate.rotation.y = 0;
        crate.scale.setScalar(1);
      } else {
        const a = i ? net.remote.a : angle;
        crate.rotation.y = a;
        const r = hide === 8 ? 0 : 0.32;
        crate.position.set(
          p.x - Math.sin(a) * r,
          p.y + (hide === 8 ? 0 : 0.121),
          p.z - Math.cos(a) * r,
        );
        crate.scale.setScalar(hide === 8 ? 1.14 : 0.67);
      }
    }
  }
  return { render, step, prompt, use, climb };
}
