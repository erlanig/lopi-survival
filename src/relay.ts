import { roomURL, latency } from "./link";
type Handlers = {
  registered: (recovery: string) => void;
  paired: (restored: boolean) => void;
  waiting: () => void;
  packet: (msg: any) => void;
  failed: (why: string) => void;
};

// Keep a seat during short network interruptions. A replacement socket must
// present the same private token, never the public invite code alone.
export function relay(
  host: boolean,
  code: string,
  h: Handlers,
  listed = false,
  token: string = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join(""),
  rejoining = false,
  recovery = "",
  listing?: WebSocket,
) {
  let socket: WebSocket | undefined,
    closed = false,
    paired = false,
    online = false,
    attempt = 0,
    retry = 0,
    timer = 0,
    deadline = 0;
  latency.duo = 0;
  let sent = 0;
  let heard = 0,
    lastCheck = performance.now(),
    probing = false;
  const heartbeat = window.setInterval(() => {
    if (!socket || socket.readyState !== WebSocket.OPEN) return;
    const now = performance.now();
    // A stalled tab can have a pong queued behind the timer. Probe again
    // before assuming a dead socket after a long render or device sleep.
    const delayed = now - lastCheck > 8000;
    lastCheck = now;
    if (delayed && !probing && now - heard > 14000) {
      probing = true;
      heard = now - 9500;
    }
    if (now - heard > 14000) {
      const stale = socket;
      socket = undefined;
      stale.close();
      waiting();
      open();
      return;
    }
    sent = performance.now();
    socket.send(JSON.stringify({ type: "ping" }));
  }, 4000);
  function stop() {
    clearInterval(heartbeat);
    listing?.close();
    closed = true;
    clearTimeout(timer);
    clearTimeout(retry);
    clearTimeout(deadline);
    socket?.close();
  }
  function fail(why: string) {
    if (!closed) {
      stop();
      h.failed(why);
    }
  }
  function waiting() {
    online = false;
    if ((!paired && !rejoining) || deadline) return;
    h.waiting();
    deadline = window.setTimeout(() => fail("lost"), 600000);
  }
  function open() {
    if (closed) return;
    const url = roomURL();
    let ws: WebSocket;
    try {
      ws = listing?.readyState === 1 ? listing : new WebSocket(url);
      listing = undefined;
      socket = ws;
    } catch {
      if (paired || rejoining) {
        waiting();
        retry = window.setTimeout(open, 1300);
        return;
      }
      return fail("offline");
    }
    timer = window.setTimeout(() => ws.close(), 5200);
    const join = () => {
      probing = false;
      heard = lastCheck = performance.now();
      if (!closed && socket === ws)
        ws.send(
          JSON.stringify({
            host,
            code,
            token,
            listed,
            rejoining: rejoining || paired,
            recovery: rejoining || paired ? recovery : undefined,
          }),
        );
    };
    if (ws.readyState === 1) join();
    else ws.onopen = join;
    ws.onmessage = (e) => {
      if (closed || ws !== socket) return;
      probing = false;
      heard = performance.now();
      let msg;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      switch (msg?.event) {
        case "registered":
          clearTimeout(timer);
          attempt = 0;
          if (typeof msg.recovery === "string") recovery = msg.recovery;
          if (!paired) h.registered(recovery);
          break;
        case "paired": {
          if (online) return;
          clearTimeout(deadline);
          deadline = 0;
          const restored = paired;
          paired = online = true;
          h.paired(restored);
          break;
        }
        case "waiting":
          waiting();
          break;
        case "pong":
          if (sent) latency.duo = performance.now() - sent;
          return;
        case "missing":
          ws.close();
          break;
        case "replaced":
        case "left":
        case "busy":
          fail(msg.event);
          break;
        default:
          if (online && typeof msg?.type === "string") h.packet(msg);
      }
    };
    ws.onerror = () => ws.close();
    ws.onclose = () => {
      if (closed || ws !== socket) return;
      socket = undefined;
      clearTimeout(timer);
      waiting();
      if (!paired && !rejoining && ++attempt >= 3) return fail("offline");
      retry = window.setTimeout(open, paired ? 650 : attempt * 400);
    };
  }
  queueMicrotask(open);
  return {
    stop,
    send(type: string, data?: unknown) {
      if (
        !closed &&
        (online || type === "options" || type === "bye") &&
        socket?.readyState === WebSocket.OPEN
      )
        socket.send(JSON.stringify({ type, data }));
    },
  };
}
