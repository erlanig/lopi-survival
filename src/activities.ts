export type Spot = [number, number, number, string];
export const trail: Spot[] = [
  [1.95, 0, 3.25, "Pintu taman"],
  [1.97, 0, 7, "Jalan taman"],
  [5.7, 0, 5.78, "Depan Raize"],
  [6.91, 0, 3, "Kaki tangga"],
  [6.87, 3, -3.46, "Atas tangga"],
  [3.4, 3, 0.34, "Karpet atas"],
  [-0.38, 3, -2.15, "Kamar tidur"],
];
export const coins: Spot[] = [
  ...trail,
  [-1.55, 0, 0.43, "Karpet"],
  [-2.08, 0, -2, "Dapur"],
  [-2.64, 0, -3.68, "Mangkuk"],
  [2, 0, -1.3, "Ruang kerja"],
  [2.88, 0.75, -3.97, "Laptop"],
  [0.41, 0, 1.51, "Bola"],
  [-3.5, 0.78, 2.3, "Rak"],
  [4.9, 0, 2.62, "Lorong"],
  [5.37, 0, -2.06, "Gorden"],
  [-1.79, 3.62, -1.36, "Kasur"],
  [-2.21, 3.45, 1.95, "Perpustakaan"],
  [4.8, 4.294, -1.18, "Panjatan"],
  [1.62, 3, 2.4, "Loteng"],
  [3.34, 0, 9.43, "Terowongan"],
  [-2.65, 0.54, 7.75, "Bangku"],
  [-0.43, 0, 11.26, "Pondok"],
  [1.98, 0, 12.67, "Pagar"],
  [8, 0, 8.92, "Parkiran"],
  [0.28, 0, 5.9, "Rumput"],
  [-1.49, 0, 9.99, "Kebun"],
];
export const zones: Spot[] = [
  [0, 0, 1.26, "Karpet bawah"],
  [1.98, 0, 6.27, "Jalan taman"],
  [5.4, 0, 2.51, "Lorong"],
  [3.44, 3, 0.24, "Karpet atas"],
  [-0.66, 3, 2.19, "Perpustakaan"],
  [6.92, 3, -3.75, "Atas tangga"],
];
export const duration = [120, 150, 180, 120, 150, 150, 120];
export const nearSpot = (
  p: { x: number; y: number; z: number },
  s: Spot,
  r = 0.45,
) => Math.abs(p.y - s[1]) < 0.47 && Math.hypot(s[0] - p.x, s[2] - p.z) < r;
export const zoneAt = (t: number) =>
  zones[Math.min(zones.length - 1, Math.floor(t / 25))];
export function zoneName(x: number, y: number, z: number) {
  if (z > 4) return x > 4 ? "Parkiran" : "Taman";
  if (x > 6.1 && z > -2.9 && z < 2.63) return "Tangga";
  if (y >= 2.9)
    return x > 1 ? "Ruang main" : z > 0.4 ? "Perpustakaan" : "Kamar tidur";
  if (x > 4) return "Lorong tangga";
  return z < -0.65 ? (x < 0 ? "Dapur" : "Ruang kerja") : "Ruang keluarga";
}
