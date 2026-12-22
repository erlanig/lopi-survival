import { d, earn, badge, relationship, notify, tone, save } from "./day";
import * as T from "three";
export const breath = (t: number) => 0.008 * Math.sin(t * 1.62);
export function dawn() {
  Object.assign(d, {
    morning: true,
    minute: 0,
    biteAt: -99,
    x: -1.04,
    y: 3,
    z: -2.7,
    yaw: Math.PI / 2,
    sleep: 0,
    snuggle: 0,
  });
}
export function sunrise() {
  const free = d.free;
  Object.assign(d, {
    morning: false,
    snuggle: 0,
    sleep: 0,
    t: free ? 60 : 0,
    x: free ? -1.13 : -1.6,
    y: free ? 3 : 0.45,
    z: free ? -2.07 : 2.66,
    yaw: 0,
  });
  notify(
    free
      ? "Melati bangun. Ikuti kegiatan paginya."
      : "Melati berangkat kerja. Buka jurnal untuk melihat misi hari ini.",
  );
  save();
}
export function morningPrompt() {
  if (d.snuggle)
    return d.snuggle === 2 && d.phase >= 4 && d.cuddled ? "Bangun bersama" : "";
  if (d.y < 2.95 || Math.hypot(d.x + 2.32, d.z + 2.78) > 1.62) return "";
  return d.y < 3.55 ? "Naik kasur" : "Tidur di dada Melati";
}
export function snuggle() {
  if (d.snuggle) {
    sunrise();
    return;
  }
  d.snuggle = d.y < 3.55 ? 1 : 2;
  d.approach = [d.x, d.y, d.z, d.yaw];
  d.phase = 0;
}
export function tickMorning(dt: number) {
  d.minute += dt;
  if (!d.snuggle) {
    if (d.minute >= 60) sunrise();
    return;
  }
  d.phase += dt;
  const nap = d.snuggle === 2;
  const [x, y, z, a] = d.approach;
  const f = T.MathUtils.smootherstep(d.phase, 0, nap ? 1.24 : 0.8);
  d.x = T.MathUtils.lerp(x, nap ? -2.15 : -1.75, f);
  d.z = T.MathUtils.lerp(z, nap ? -2.78 : -2.69, f);
  d.y =
    T.MathUtils.lerp(y, nap ? 3.944 + breath(d.minute) : 3.68, f) +
    Math.sin(Math.PI * f) * (nap ? 0.136 : 0.32);
  d.yaw = T.MathUtils.lerp(a, nap ? -1.95 : Math.PI / 2, f);
  if (f === 1 && !nap) {
    d.snuggle = 0;
    d.y = 3.62;
  }
  if (nap && f === 1) {
    d.sleep = 999;
    if (d.phase >= 4 && !d.cuddled) {
      d.cuddled = true;
      relationship(0, 10);
      if (!d.free) {
        earn(20);
        badge("Pelukan jam lima");
      }
      tone(523, 0.64, 659);
      notify(
        d.free
          ? "Melati tersenyum dalam tidurnya."
          : "Pelukan jam lima • +20 koin",
      );
    }
    if (d.phase > 11) sunrise();
  }
}
export function morningCamera(camera: T.Camera) {
  const f = T.MathUtils.smoothstep(d.snuggle === 2 ? d.phase : 0, 0, 1.8);
  const eye = new T.Vector3(-0.16, 4.87, -1.25).lerp(
    new T.Vector3(-1.32, 4.59, -2.24),
    f,
  );
  const focus = new T.Vector3(
    -2.12,
    3.36 + 0.44 * T.MathUtils.smoothstep(d.y, 3, 3.62),
    -2.58,
  ).lerp(new T.Vector3(-2.15, 4.02, -2.945), f);
  const foot =
    T.MathUtils.smoothstep(d.z, -2.44, -1.48) *
    T.MathUtils.smoothstep(d.y, 3.38, 3.6) *
    (1 - f);
  eye.lerp(new T.Vector3(-0.65, 4.73, -0.37), foot);
  focus.lerp(new T.Vector3(-2.12, 3.86, -1.76), foot);
  const k = d.snuggle
    ? 1
    : (1 -
        T.MathUtils.smoothstep(
          Math.hypot(d.x + 2.15, d.z + 2.81 - foot),
          1.25,
          2.1,
        )) *
      T.MathUtils.smoothstep(d.y, 2.5, 3);
  if (!k) return;
  const q = camera.quaternion.clone();
  camera.position.lerp(eye, k);
  camera.lookAt(focus);
  camera.quaternion.slerp(q, 1 - k);
}
