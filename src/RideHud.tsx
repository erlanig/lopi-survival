import { CityMap } from "./CityMap";
import { d, keys, mode } from "./day";
import { changeTravel, goHome, lengthM } from "./mio";
import { districtAt, fork } from "./streets";
import { cityPeers, names, group } from "./party";
import { ChevronLeft, ChevronRight, Pause, Star } from "lucide-react";
export function RideHud({ paused }: { paused: boolean }) {
  const r = d.mio!;
  if (paused && r.map)
    return (
      <section className="ride">
        <CityMap large />
      </section>
    );
  const dest = r.old ? "Alun-Alun Bandung" : "Gedung Sate";
  const team = group.getState();
  return (
    <section className="ride">
      <div className="rideRoute">
        <strong>{districtAt(r.distance, r.old)}</strong>
        <small>
          {Math.ceil(lengthM - r.distance)} m · {dest}
        </small>
        <progress value={r.distance} max={lengthM} />
        {!paused && !r.done && <CityMap />}
      </div>
      <div className="rideStats">
        <Star size={18} fill="#ffc238" /> {r.stars}/12{" "}
        <button aria-label="Jeda perjalanan" onClick={() => mode("pause")}>
          <Pause size={18} fill="currentColor" />
        </button>
      </div>
      {r.done || paused ? (
        <div className="rideEnd">
          <strong>{r.done ? "Tiba di " + dest : "Perjalanan dijeda"}</strong>
          {r.done ? (
            <span>
              {r.stars} bintang · +{5 + 2 * r.stars} koin
            </span>
          ) : (
            <button className="primary" onClick={() => mode("play")}>
              {r.walk ? "Lanjut jalan" : "Lanjut menyetir"}
            </button>
          )}
          <button onClick={goHome}>Pulang ke rumah</button>
        </div>
      ) : (
        <>
          <div className="roadTools">
            <button onClick={changeTravel}>
              {r.walk ? "Naik Mio" : "Turun & jalan"}
            </button>
            {r.distance < fork && (
              <button onClick={() => (r.old = !r.old)}>
                {r.old ? "↑ Via Gasibu" : "→ Via Braga"}
              </button>
            )}
            {r.walk && (
              <button
                onClick={() => {
                  r.turn = 0;
                  keys.add("jump");
                }}
              >
                Lompat
              </button>
            )}
          </div>
          {team.slot >= 0 && (
            <div className="convoy">
              {team.recovering
                ? "Menyambung…"
                : [...cityPeers].map(([i, v]) => (
                    <span key={i}>
                      {names[i]} ·{" "}
                      {v.old !== r.old && Math.max(v.s, r.distance) > fork
                        ? "beda jalur"
                        : Math.round(v.s - r.distance) + " m"}
                    </span>
                  ))}
            </div>
          )}
          <div className="speed">
            <b>{Math.round(3.6 * r.speed)}</b> km/jam
          </div>
          {r.time < r.until && <div className="rideFlash">{r.flash}</div>}
          <div className="rideKeys">
            {r.walk
              ? "WASD Jalan · Shift Lari · Spasi Lompat"
              : "W Gas · S Rem · A / D Belok"}
          </div>
          {["left", "right", "brake", "gas"].map((code, i) => (
            <button
              key={code}
              className={"pedal " + code}
              aria-label={
                (r.walk
                  ? ["Kiri", "Kanan", "Mundur", "Maju"]
                  : ["Belok kiri", "Belok kanan", "Rem", "Gas"])[i]
              }
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                keys.add(code);
              }}
              onPointerUp={() => keys.delete(code)}
              onPointerCancel={() => keys.delete(code)}
              onLostPointerCapture={() => keys.delete(code)}
            >
              {
                [
                  <ChevronLeft />,
                  <ChevronRight />,
                  r.walk ? "↓" : "Rem",
                  r.walk ? "↑" : "Gas",
                ][i]
              }
            </button>
          ))}
        </>
      )}
    </section>
  );
}
