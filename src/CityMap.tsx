import { zoneName } from "./activities";
import { d, mode } from "./day";
import { cityPeers, names } from "./party";
import { fork } from "./streets";
import { lengthM } from "./mio";

const shared = [
  [0, 28, 84],
  [76, 83, 76],
  [143, 123, 95],
  [189, 165, 94],
  [255, 209, 71],
  [301, 252, 71],
  [395, 312, 85],
  [fork, 380, 85],
];
const routes = [
  shared.concat([
    [550, 428, 58],
    [lengthM, 519, 48],
  ]),
  shared.concat([
    [526, 399, 127],
    [579, 458, 145],
    [lengthM, 519, 146],
  ]),
];
function spot(distance: number, old: boolean) {
  const path = routes[+old];
  for (let i = 1; i < path.length; i++) {
    const [s, x, y] = path[i],
      [a, b, c] = path[i - 1];
    if (s >= distance) {
      const k = (distance - a) / (s - a);
      return [b + (x - b) * k, c + (y - c) * k];
    }
  }
  return [519, old ? 146 : 48];
}
export function CityMap({ large = false }: { large?: boolean }) {
  const r = d.mio!;
  const [x, y] = spot(r.distance, r.old);
  const path = (i: number) =>
    routes[i].map((p) => p.slice(1).join(",")).join(" ");
  const graphic = (
    <svg viewBox="0 0 552 186" aria-label="Peta Cimahi dan Bandung">
      <rect width="552" height="186" rx="17" fill="#fdf0d9" />
      <path
        fill="#cbe3bd"
        d="M0 0H188L147 55 66 43 0 69ZM316 186L233 122 118 186ZM552 106L459 87 525 60 552 62Z"
      />
      <path
        d="M227 -5 Q195 89 274 103 T340 191"
        stroke="#91cbd9"
        strokeWidth="13"
        fill="none"
      />
      {[0, 1].map((i) => (
        <polyline
          key={i}
          points={path(i)}
          stroke="#ba9982"
          fill="none"
          strokeWidth="10"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      ))}
      <polyline
        points={path(+r.old)}
        stroke="#df2854"
        fill="none"
        strokeWidth="7"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      {[
        [0, "Cimahi", 1, 25],
        [154, "Cimindi", 1, 26],
        [295, "Pasteur", 1, -18],
        [396, "Pasupati", 1, 28],
        [550, "Gasibu", 1, 25],
        [lengthM, "Gedung Sate", 1, -17],
        [526, "Braga", 0, 32],
        [579, "Asia Afrika", 0, -17],
        [lengthM, "Alun-Alun", 0, 27],
      ].map(([s, name, old, dy], i) => {
        const [cx, cy] = spot(+s, old === 0);
        return (
          <g key={name}>
            <circle
              cx={cx}
              cy={cy}
              r={large ? 5 : 9}
              stroke="#765448"
              strokeWidth="2"
              fill="#fff"
            />
            {large && (
              <text
                x={cx}
                y={cy + +dy}
                fontSize="13"
                fontWeight="900"
                fill="#57392e"
                textAnchor={
                  i === 0 ? "start" : i === 5 || i === 8 ? "end" : "middle"
                }
              >
                {name}
              </text>
            )}
          </g>
        );
      })}
      {[...cityPeers].map(([i, v]) => {
        const [cx, cy] = spot(v.s, v.old);
        return (
          <circle
            key={i}
            cx={cx}
            cy={cy}
            r={large ? 7 : 13}
            fill="#fdad18"
            stroke="#fff"
            strokeWidth="3"
          >
            <title>{names[i]}</title>
          </circle>
        );
      })}
      <circle
        cx={x}
        cy={y}
        r={large ? 9 : 18}
        fill="#086359"
        stroke="white"
        strokeWidth={large ? 3 : 5}
      />
    </svg>
  );
  if (!large)
    return (
      <button
        className="tinyMap"
        aria-label="Buka peta"
        onClick={() => {
          r.map = true;
          mode("pause");
        }}
      >
        {graphic}
      </button>
    );
  return (
    <div className="atlas">
      <strong>Peta perjalanan</strong>
      {graphic}
      <small>Hijau · Kamu　 Kuning · Teman　 Merah · Jalur pilihan</small>
      {r.distance < fork ? (
        <div>
          {["Gedung Sate", "Alun-Alun Bandung"].map((s, i) => (
            <button
              key={i}
              aria-pressed={+r.old === i}
              onClick={() => {
                r.old = !!i;
                r.map = false;
                mode("play");
              }}
            >
              {s}
            </button>
          ))}
        </div>
      ) : (
        <p>Tujuan · {r.old ? "Alun-Alun Bandung" : "Gedung Sate"}</p>
      )}
      <button
        onClick={() => {
          r.map = false;
          mode("play");
        }}
      >
        Tutup peta
      </button>
    </div>
  );
}

export function HomeMap() {
  const upper = d.y > 2.86;
  const places = upper
    ? ["Kamar tidur", "Ruang main", "Perpustakaan"]
    : ["Dapur", "Ruang kerja", "Ruang keluarga"];
  const inside = d.z < 4 && d.x >= -4;
  const pin = (x: number, y: number) => (
    <circle cx={x} cy={y} r={6} fill="#e73056" stroke="#fff" strokeWidth={2} />
  );
  return (
    <section className="journal">
      <strong>
        {zoneName(d.x, d.y, d.z)} ·{" "}
        {inside ? (upper ? "Lantai 2" : "Lantai 1") : "Luar rumah"}
      </strong>
      <svg
        viewBox="0 0 378 233"
        style={{ width: "100%" }}
        fontSize={11}
        fontWeight={900}
        fill="#50382a"
        textAnchor="middle"
      >
        <rect x="3" y="8" width="212" height="217" rx="14" fill="#eed8bd" />
        <rect x="9" y="14" width="70" height="87" rx="5" fill="#ffd1bf" />
        <rect x="83" y="14" width="70" height="87" rx="5" fill="#bed9dc" />
        <rect x="9" y="105" width="144" height="106" rx="5" fill="#fff6dd" />
        <rect x="158" y="14" width="51" height="197" rx="5" fill="#e2b082" />
        <text x="44" y="53">
          {places[0]}
        </text>
        <text x="118" y="53">
          {places[1]}
        </text>
        <text x="81" y="160">
          {places[2]}
        </text>
        <text x="183" y="116">
          Tangga
        </text>
        {inside && pin(9 + (d.x + 4) * 16.6, 14 + (d.z + 5) * 21.8)}
        <rect x="222" y="8" width="153" height="217" fill="#c1dfb5" rx="14" />
        <rect x="287" y="8" width="19" height="217" fill="#fff1da" />
        {[
          "Rumah",
          "Taman · Raize",
          "Kebun",
          "Taman lampion",
          "Kampung",
          "Kota →",
        ].map((s, i) => (
          <text x="298" y={24 + i * 37} key={s}>
            {s}
          </text>
        ))}
        {pin(
          Math.max(230, Math.min(367, 296 + (d.x - 2) * 6)),
          Math.max(13, Math.min(219, 22 + d.z * 3.68)),
        )}
      </svg>
      <small>
        Titik merah menunjukkan posisimu. Ikuti jalan melewati taman lampion
        sampai zebra cross dekat air mancur untuk ke kota.
      </small>
    </section>
  );
}
