// A single active browser runs Rapier. A new pilot resumes from the last
// accepted frame, including momentum. Old pilot packets cannot overwrite it.
const vector = (a, n, max) =>
  Array.isArray(a) &&
  a.length === n &&
  a.every((x) => Number.isFinite(x) && Math.abs(x) < max);
export function worldSync(g, broadcast, previous = null) {
  let pilot = -1,
    lease = 0,
    seen = 0,
    frame = previous;
  g.frame = () => frame;
  const send = (i, m) => {
    const ws = g.seats[i];
    if (ws?.readyState === 1) ws.send(JSON.stringify(m));
  };
  g.worldJoin = (i) => send(i, { event: "authority", pilot, lease, frame });
  g.worldPose = (i, pose, crate, air) => {
    const now = Date.now();
    if (!g.seats[pilot] || now - seen > 2200) {
      pilot = i;
      lease++;
      broadcast(g, { event: "authority", pilot, lease, frame });
    }
    if (pilot === i) seen = now;
    broadcast(g, {
      event: "pose",
      slot: i,
      pose,
      air: air === true,
      crate:
        vector(crate, 4, 80) && [0, 1].includes(crate[3]) ? crate : undefined,
    });
  };
  g.worldMessage = (i, msg) => {
    if (msg.type === "pushProp") {
      if (
        i !== pilot &&
        Number.isInteger(msg.index) &&
        msg.index >= 0 &&
        msg.index < 16
      )
        send(pilot, { event: "pushProp", slot: i, index: msg.index });
      return;
    }
    if (i !== pilot || msg.lease !== lease) return;
    const { objects, velocity, fallen } = msg;
    if (
      !Array.isArray(objects) ||
      objects.length !== 16 ||
      !objects.every((p, k) => vector(p, k === 0 || k >= 10 ? 8 : 7, 100)) ||
      !Array.isArray(velocity) ||
      velocity.length !== 16 ||
      !velocity.every((v) => vector(v, 6, 1000)) ||
      !Array.isArray(fallen) ||
      fallen.length > 16 ||
      !fallen.every((n) => ["gelas", "pulpen", "tisu"].includes(n))
    )
      return;
    frame = { objects, velocity, fallen };
    for (let j = 0; j < 4; j++)
      if (j !== pilot && g.seats[j]?.bufferedAmount < 24000)
        send(j, { event: "world", frame, lease });
  };
}
