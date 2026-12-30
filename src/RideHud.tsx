import { d, keys, mode } from "./day";
import { goHome, lengthM } from "./mio";
import { districtName } from "./city";
import { ChevronLeft, ChevronRight, Pause, Star } from "lucide-react";
export function RideHud({ paused }: { paused: boolean }) {
  const r = d.mio!;
  return (
    <section className="ride">
      <div className="rideRoute">
        <strong>{districtName(r.distance)}</strong>
        <small>{Math.ceil(lengthM - r.distance)} m · Gedung Sate</small>
        <progress value={r.distance} max={lengthM} />
      </div>
      <div className="rideStats">
        <Star size={18} fill="#ffc238" /> {r.stars}/12{" "}
        <button aria-label="Jeda perjalanan" onClick={() => mode("pause")}>
          <Pause size={18} fill="currentColor" />
        </button>
      </div>
      {r.done || paused ? (
        <div className="rideEnd">
          <strong>
            {r.done ? "Tiba di Gedung Sate" : "Perjalanan dijeda"}
          </strong>
          {r.done ? (
            <span>
              {r.stars} bintang · +{5 + 2 * r.stars} koin
            </span>
          ) : (
            <button className="primary" onClick={() => mode("play")}>
              Lanjut menyetir
            </button>
          )}
          <button onClick={goHome}>Pulang ke rumah</button>
        </div>
      ) : (
        <>
          <div className="speed">
            <b>{Math.round(3.6 * r.speed)}</b> km/jam
          </div>
          {r.time < r.until && <div className="rideFlash">{r.flash}</div>}
          <div className="rideKeys">W Gas · S Rem · A / D Belok</div>
          {["left", "right", "brake", "gas"].map((code, i) => (
            <button
              key={code}
              className={"pedal " + code}
              aria-label={["Belok kiri", "Belok kanan", "Rem", "Gas"][i]}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                keys.add(code);
              }}
              onPointerUp={() => keys.delete(code)}
              onPointerCancel={() => keys.delete(code)}
              onLostPointerCapture={() => keys.delete(code)}
            >
              {[<ChevronLeft />, <ChevronRight />, "Rem", "Gas"][i]}
            </button>
          ))}
        </>
      )}
    </section>
  );
}
