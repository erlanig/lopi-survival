// All lobby, duo and group sockets must share the same directory.
export function roomURL() {
  const url = new URL(
    import.meta.env.VITE_ROOM_URL || "/api/room",
    location.href,
  );
  url.protocol =
    url.protocol === "http:" || url.protocol === "ws:" ? "ws:" : "wss:";
  return url;
}
export const latency = { duo: 0, group: 0 };
export function quality(ms: number) {
  return !ms
    ? "Mengukur ping…"
    : Math.round(ms) +
        " ms · " +
        (ms < 120 ? "Baik" : ms < 260 ? "Sedang" : "Lambat");
}
