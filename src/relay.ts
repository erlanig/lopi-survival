type Handlers = {
  registered: () => void;
  paired: (restored: boolean) => void;
  waiting: () => void;
  packet: (msg: any) => void;
  failed: (why: string) => void;
};

// Keep a seat during short network interruptions. A replacement socket must
// present the same private token, never the public invite code alone.
export function relay(host: boolean, code: string, h: Handlers) {
  const token = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  let socket: WebSocket | undefined,
    closed = false,
    paired = false,
    online = false,
    attempt = 0,
    retry = 0,
    timer = 0,
    deadline = 0;
  function stop() {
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
    if (!paired || deadline) return;
    h.waiting();
    deadline = window.setTimeout(() => fail("lost"), 20000);
  }
  function open() {
    if (closed) return;
    const url = new URL("/api/room", location.href);
    url.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
      socket = ws;
    } catch {
      return fail("offline");
    }
    timer = window.setTimeout(() => ws.close(), 5200);
    ws.onopen = () => {
      if (!closed) ws.send(JSON.stringify({ host, code, token }));
    };
    ws.onmessage = (e) => {
      if (closed || ws !== socket) return;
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
          if (!paired) h.registered();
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
        case "missing":
          ws.close();
          break;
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
      clearTimeout(timer);
      waiting();
      if (!paired && ++attempt >= 3) return fail("offline");
      retry = window.setTimeout(open, paired ? 650 : attempt * 400);
    };
  }
  open();
  return {
    stop,
    send(type: string, data?: unknown) {
      if (!closed && online && socket?.readyState === WebSocket.OPEN)
        socket.send(JSON.stringify({ type, data }));
    },
  };
}
