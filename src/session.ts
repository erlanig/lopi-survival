export const seekOptions = {
  hide: [15, 30, 60, 90, 120],
  search: [60, 120, 180, 300, 600],
  rounds: [2, 4, 6, 8],
  first: [0, 1, 2],
  clues: [0, 30, 45, 60],
  area: [0, 1, 2],
  light: [0, 1, 2],
  weather: [0, 1, 2],
};
export const defaults = {
  hide: 60,
  search: 180,
  rounds: 4,
  first: 0,
  clues: 45,
  area: 0,
  light: 0,
  weather: 0,
};
export type Rules = typeof defaults;
export function settings(raw: Partial<Rules> | undefined) {
  const result = { ...defaults };
  for (const k of Object.keys(result) as (keyof Rules)[]) {
    const v = raw?.[k];
    if (typeof v === "number" && seekOptions[k].includes(v)) result[k] = v;
  }
  return result;
}
export type Listing = {
  code: string;
  game: number;
  iwing: boolean;
  group?: boolean;
  count?: number;
  take?: () => WebSocket | undefined;
};
export function watchRooms(onList: (rows: Listing[] | null) => void) {
  let ws: WebSocket | undefined,
    closed = false,
    timer = 0,
    heard = 0;
  function connect() {
    if (closed) return;
    const url = new URL("/api/room", location.href);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    try {
      ws = new WebSocket(url);
    } catch {
      onList(null);
      return;
    }
    const socket = ws;
    heard = performance.now();
    socket.onopen = () => socket.send(JSON.stringify({ directory: true }));
    socket.onmessage = (e) => {
      if (closed) return;
      const msg = JSON.parse(e.data);
      if (msg.event === "rooms" && Array.isArray(msg.entries)) {
        heard = performance.now();
        onList(
          msg.entries
            .filter(
              (r: Listing) =>
                /^[A-Z2-9]{7}$/.test(r?.code) && Number.isInteger(r.game),
            )
            .map((row: Listing) => ({
              ...row,
              take() {
                if (
                  closed ||
                  ws !== socket ||
                  socket.readyState !== WebSocket.OPEN
                )
                  return;
                closed = true;
                clearInterval(poll);
                clearTimeout(timer);
                ws = undefined;
                socket.onmessage = socket.onopen = socket.onclose = null;
                return socket;
              },
            })),
        );
      }
    };
    socket.onclose = () => {
      if (!closed) {
        onList(null);
        timer = window.setTimeout(connect, 4500);
      }
    };
  }
  connect();
  const poll = window.setInterval(() => {
    if (performance.now() - heard > 16000) ws?.close();
    else if (ws?.readyState === WebSocket.OPEN)
      ws.send(JSON.stringify({ directory: true }));
  }, 6000);
  return () => {
    closed = true;
    clearInterval(poll);
    clearTimeout(timer);
    ws?.close();
  };
}
