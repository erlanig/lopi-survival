import { create } from "zustand";
import * as T from "three";
import { d, roam, exitOnline, notify, ui } from "./day";
import { sunrise } from "./morning";
import { kitten, label } from "./model";
import { roostMotion } from "./orchard";
export const group = create(() => ({
  code: "",
  slot: -1,
  count: 0,
  error: "",
  connecting: false,
}));
const names = ["Lopi", "Iwing", "Milo", "Mochi"];
const peers = new Map<number, number[]>();
export function gardenDistance() {
  let range = Infinity;
  for (const [x, y, z] of peers.values())
    if (y < 2) range = Math.min(range, Math.hypot(x - 1.97, z - 4));
  return range;
}
let socket: WebSocket | undefined;
export function leaveGroup() {
  const was = group.getState().slot >= 0;
  const old = socket;
  socket = undefined;
  old?.close();
  peers.clear();
  group.setState({ slot: -1, code: "", count: 0, connecting: false });
  if (was) exitOnline();
}
export function openGroup(code: string, connected: () => void) {
  leaveGroup();
  const host = !code;
  if (host)
    code = Array.from(
      crypto.getRandomValues(new Uint8Array(7)),
      (v) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[v % 32],
    ).join("");
  group.setState({ connecting: true, error: "" });
  const url = new URL("/api/room", location.href);
  url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
  const ws = (socket = new WebSocket(url));
  const timeout = setTimeout(() => {
    if (group.getState().slot < 0) ws.close();
  }, 10000);
  ws.onopen = () => ws.send(JSON.stringify({ group: true, host, code }));
  ws.onmessage = (e) => {
    if (ws !== socket) return;
    const msg = JSON.parse(e.data);
    if (msg.event === "seat") {
      clearTimeout(timeout);
      group.setState({ slot: msg.slot, code, connecting: false });
      connected();
      roam();
      sunrise();
      d.x = -1.38 + 0.82 * msg.slot;
      d.z = 0.59;
      d.y = 0;
      notify(names[msg.slot] + " • Kode grup " + code);
    }
    if (msg.event === "members") {
      group.setState({ count: msg.seats.length });
      for (const i of peers.keys()) if (!msg.seats.includes(i)) peers.delete(i);
    }
    if (msg.event === "pose") peers.set(msg.slot, msg.pose);
    if (msg.event === "doors") d.doors = msg.value;
  };
  ws.onclose = () => {
    clearTimeout(timeout);
    if (socket !== ws) return;
    const active = group.getState().slot >= 0;
    leaveGroup();
    group.setState({
      error: "Grup penuh, tidak ditemukan, atau koneksi terputus.",
    });
    if (active) {
      ui.setState({ notice: "Grup terputus" });
      connected();
    }
  };
}
export function groupCats(scene: T.Scene) {
  const me = group.getState().slot;
  if (me < 0) return;
  const cats = names.map((name, i) => {
    if (i === me) return;
    const cat = kitten(scene, i % 2 === 1, true, i === 0);
    const tag = label(
      scene,
      name,
      0,
      0,
      0,
      0.34,
      i > 1 ? "#bb6740" : "#23695c",
      "#fff5dc",
    );
    return { cat, tag, nest: roostMotion(), anchor: new T.Vector3() };
  });
  let timer = 0,
    lastDoors = d.doors;
  return (dt: number, camera: T.Camera, a: number, v: number, tilt: number) => {
    timer += dt;
    if (
      timer >= 0.064 &&
      socket?.readyState === 1 &&
      socket.bufferedAmount < 24000
    ) {
      timer = 0;
      socket.send(
        JSON.stringify({
          pose: [d.x, d.y, d.z, a, v, tilt, d.hidden],
          doors: lastDoors !== d.doors ? d.doors : undefined,
        }),
      );
      lastDoors = d.doors;
    }
    cats.forEach((c, i) => {
      if (!c) return;
      const p = peers.get(i),
        o = c.cat.root;
      c.tag.visible = o.visible = !!p && (!p[6] || p[6] === 9);
      if (!p || !o.visible) return;
      const [x, y, z, angle, speed, climb, h] = p;
      const dest = new T.Vector3(x, y, z),
        k = 1 - Math.exp(-dt * 19);
      c.anchor.lerp(dest, c.anchor.distanceTo(dest) > 2 ? 1 : k);
      o.position.copy(c.anchor);
      o.rotation.y +=
        Math.atan2(
          Math.sin(angle - o.rotation.y),
          Math.cos(angle - o.rotation.y),
        ) * k;
      o.rotation.x = (climb * Math.PI) / 2;
      c.nest(o, h === 9, dt);
      c.cat.animate(d.t, speed, dt, false, "", h === 9, 0, climb);
      c.tag.visible = !h;
      c.tag.position.copy(o.position);
      c.tag.position.y += 0.6;
      c.tag.quaternion.copy(camera.quaternion);
    });
  };
}
