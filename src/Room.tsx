import { group, openGroup, leaveGroup } from "./party";
import { cooperative, red, marker, coins, trail, zoneAt } from "./activities";
import { hint } from "./adventures";
import { episode } from "./episodes";
import { switchGame } from "./online";
import { d, sofa } from "./day";
import { conceal } from "./online";
import {
  Crosshair,
  Handshake,
  TrafficCone,
  Package,
  Crown,
  Coins,
  Flag,
  Target,
  Volleyball,
} from "lucide-react";
import { useState } from "react";
import {
  Check,
  Copy,
  X,
  Users,
  EyeOff,
  Cat,
  Pause,
  Footprints,
  Heart,
  LogOut,
} from "lucide-react";
import { audio, ui } from "./day";
import {
  net,
  room,
  invited,
  valid,
  invite,
  leave,
  openRoom,
  choose,
  begin,
  ready,
  blind,
  pauseRoom,
  again,
  remaining,
  catName,
  winTeam,
  games,
  rules,
} from "./online";
export function Room() {
  const party = group();
  const s = room(),
    m = ui((x) => x.mode);
  const [code, setCode] = useState(valid(invited) ? invited : ""),
    [copied, copy] = useState("");
  const icons = [
    Footprints,
    EyeOff,
    Heart,
    Coins,
    Flag,
    Target,
    Volleyball,
    Crosshair,
    Handshake,
    TrafficCone,
    Package,
    Crown,
  ];
  if (s.page === "closed") return null;
  if (s.recovering)
    return (
      <div className="veil">
        <article>
          <h2>Menyambung kembali…</h2>
          <p>
            Room tetap terbuka selama 20 detik. Biarkan kedua tab game terbuka.
          </p>
          <button className="link" onClick={() => leave()}>
            Keluar room
          </button>
        </article>
      </div>
    );
  if (net.active) {
    const a = net.match,
      team = cooperative(net.game),
      seek = net.game === 1;
    const title = games[net.game],
      me = net.game === 23 && net.host ? "Melati" : catName(net.slot);
    const count = Math.max(0, Math.ceil(a.until - a.time)),
      left = remaining();
    const score =
      net.game === 25
        ? "Hadiah untuk Melati • " + a.extra.stage + "/2"
        : net.game === 12
          ? "Tanpa batas waktu"
          : net.game === 13
            ? episode(a.extra.episode).title + " • " + a.extra.stage + "/4"
            : net.game === 14
              ? "Jejak " + a.extra.stage + "/3"
              : net.game === 17
                ? "Kunci " + Math.min(3, a.extra.stage) + "/3"
                : net.game === 21
                  ? "Kucing diusir " + a.extra.stage + "/6"
                  : net.game === 23
                    ? "Melati " + a.points[0] + "/3"
                    : net.game === 8
                      ? "Tahap " + a.points[0] + " / 4"
                      : team
                        ? "Benda " +
                          a.fallen.length +
                          "/3  •  " +
                          (a.meow ? "Pemilik terkecoh" : "Meong dekat pintu")
                        : "Lopi " +
                          a.points[net.iwing ? 1 - net.slot : net.slot] +
                          "　:　" +
                          a.points[net.iwing ? net.slot : 1 - net.slot] +
                          " Iwing";
    const goal = marker(net.game, a.time, a.points, net.slot);
    const objective =
      net.game === 7
        ? "Dekati cahaya merah di taman"
        : net.game === 8
          ? "Tunggu bersama • " + (goal?.[3] || "Selesai")
          : net.game === 9
            ? red(a.time)
              ? "Merah • Diam!"
              : a.time % 10 >= 5
                ? "Bersiap berhenti…"
                : "Hijau • Ambil koin"
            : net.game === 10
              ? d.crate[3] === 1
                ? "Antar • " + (goal?.[3] || "Selesai")
                : "Bawa kardus di karpet"
              : net.game === 11
                ? "Mahkota • " +
                  catName(a.seeker) +
                  (count ? " · Kebal " + count + " dtk" : "")
                : net.game === 3
                  ? `${a.found.length}/${coins.length} koin ditemukan`
                  : net.game === 4
                    ? `Tujuan • ${trail[a.points[net.slot]]?.[3] || "Finis"}`
                    : net.game === 5
                      ? `Zona • ${zoneAt(a.time)[3]} · ${25 - (Math.floor(a.time) % 25)} dtk`
                      : net.game === 6
                        ? `Bidik gawang ${net.iwing ? "pink" : "hijau"}`
                        : "";
    const line =
      hint(net.game, a, net.slot) ||
      objective ||
      (a.seeker !== net.slot && net.local.hide
        ? net.local.hide === 9
          ? "Di kandang burung"
          : net.local.hide === 7
            ? "Di bagasi"
            : net.local.hide >= 3 && net.local.hide <= 6
              ? "Di dalam mobil"
              : "Di dalam kardus"
        : team
          ? a.actors !== 3 && a.fallen.length === 3
            ? "Kedua pemain harus beraksi"
            : ["gelas", "pulpen", "tisu"]
                .filter((k) => !a.fallen.includes(k))
                .join(" · ") || "Tekan F dekat pemilik"
          : seek
            ? count
              ? "Sembunyi sekarang! " + count
              : a.seeker === net.slot
                ? "Cari dan sentuh temanmu!"
                : "Jangan sampai ditemukan!"
            : (a.seeker === net.slot
                ? "Kamu mengejar"
                : "Lari dari " + catName(a.seeker)) +
              (count ? " • Aman " + count + " dtk" : ""));
    if (m === "play")
      return (
        <>
          <div
            className="match"
            data-signal={
              net.game === 9
                ? red(a.time)
                  ? "stop"
                  : a.time % 10 >= 5
                    ? "wait"
                    : "go"
                : undefined
            }
          >
            <b>
              {me} · {title}
              {seek ? " " + (a.turn + 1) + "/2" : ""}
            </b>
            <span>{score}</span>
            <small>{line}</small>
          </div>
          <div className="top">
            <b className="time">
              {net.game === 12
                ? "∞"
                : Math.floor(left / 60) +
                  ":" +
                  String(left % 60).padStart(2, "0")}
            </b>
            <button aria-label="Jeda" onClick={() => pauseRoom(true)}>
              <Pause />
            </button>
          </div>
          {(!net.started || blind()) && (
            <div className="blind">
              <EyeOff size={48} />
              <h2>
                {net.started ? "Tutup mata…" : "Menyiapkan kedua pemain…"}
              </h2>
              {net.started && <strong>{count}</strong>}
              <button className="link" onClick={() => leave()}>
                Keluar room
              </button>
            </div>
          )}
        </>
      );
    return (
      <div className="veil">
        <article className="room">
          <h2>
            {m === "pause"
              ? "Jeda bersama"
              : team
                ? winTeam()
                  ? "Misi berhasil!"
                  : "Waktu habis"
                : net.game === 23
                  ? a.extra.winner === 0
                    ? "Melati menang!"
                    : "Kucing lolos!"
                  : a.points[0] === a.points[1]
                    ? "Seri!"
                    : catName(a.points[0] > a.points[1] ? 0 : 1) + " menang!"}
          </h2>
          <p>
            {title} • {me}
          </p>
          <b>{score}</b>
          {m !== "pause" && net.game === 25 && winTeam() && (
            <p>
              Melati tersenyum. “Bunga kuning dari kebun kita! Terima kasih,
              kalian berdua.”
            </p>
          )}
          {net.paid > 0 && <p>+{net.paid} koin</p>}
          {net.host && (
            <label>
              Ganti permainan
              <select
                aria-label="Ganti permainan"
                value={net.game}
                onChange={(e) => switchGame(+e.target.value)}
              >
                {games.map((name, i) => (
                  <option key={name} value={i}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {m === "pause" ? (
            <>
              <p>{rules[net.game]}</p>
              <button className="primary" onClick={() => pauseRoom(false)}>
                Lanjutkan
              </button>
              <button
                className="link"
                onClick={() => {
                  net.local.wantsLift = false;
                  conceal(0);
                  sofa();
                  if ([6, 7, 11].includes(net.game)) {
                    d.x = net.iwing ? 2.5 : -1.1;
                    d.z = 8.55;
                    d.y = 0;
                  }
                  pauseRoom(false);
                }}
              >
                Atur ulang posisi saya
              </button>
            </>
          ) : net.host ? (
            <div>
              <button className="primary" onClick={again}>
                Main lagi
              </button>
            </div>
          ) : (
            <p>Menunggu pembuat room memilih main lagi.</p>
          )}
          <button className="link" onClick={() => leave()}>
            <LogOut />
            Keluar room
          </button>
        </article>
      </div>
    );
  }
  return (
    <div className="veil">
      <article className="room">
        <button className="close" aria-label="Tutup" onClick={() => leave()}>
          <X />
        </button>
        <h2>{s.page === "lobby" ? "Room berdua" : "Main online"}</h2>
        {s.page === "setup" ? (
          <>
            <p>Buat room dan undang satu teman.</p>
            <button
              className="primary"
              onClick={() => {
                audio();
                copy("");
                openRoom(true);
              }}
            >
              <Users size={22} />
              Buat room
            </button>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                audio();
                openRoom(false, code);
              }}
            >
              <label htmlFor="code">Sudah punya kode?</label>
              <input
                id="code"
                value={code}
                placeholder="Kode room"
                maxLength={7}
                autoComplete="off"
                onChange={(e) => setCode(e.target.value.trim().toUpperCase())}
              />
              <button className="join" disabled={!valid(code)}>
                Gabung
              </button>
            </form>
            <details>
              <summary>Jelajah grup · 2–4 pemain</summary>
              <p>
                Gunakan kolom kode di atas untuk grup. Setiap pemain punya benda
                sendiri. Posisi dan pintu dibagikan.
              </p>
              <button
                className="daily"
                disabled={party.connecting}
                onClick={() => openGroup("", () => leave())}
              >
                Buat grup
              </button>
              <button
                className="daily"
                disabled={party.connecting || !valid(code)}
                onClick={() => openGroup(code, () => leave())}
              >
                Gabung grup
              </button>
              {party.connecting && (
                <button className="daily" onClick={leaveGroup}>
                  Batalkan
                </button>
              )}
            </details>
            <p className="error">{s.error || party.error}</p>
            <small>
              Koneksi lewat server atau langsung antarperangkat. Bagikan kode
              hanya kepada teman tepercaya.
            </small>
          </>
        ) : s.page === "connecting" ? (
          <p>{s.status}</p>
        ) : (
          <>
            <div className="invite">
              <strong>{s.code}</strong>
              <button
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(invite());
                    copy("Tersalin");
                  } catch {
                    copy("Bagikan kode");
                  }
                }}
              >
                <Copy />
                {copied || "Salin tautan"}
              </button>
            </div>
            <div className="players">
              {["Lopi", "Iwing"].map((name, i) => (
                <button
                  key={name}
                  className={s.iwing === !!i ? "selected" : ""}
                  disabled={!s.host}
                  onClick={() => choose(s.game, !!i)}
                >
                  <Cat />
                  <span>
                    {name}
                    <small>
                      {s.iwing === !!i ? "Kamu" : s.linked ? "Teman" : "Kosong"}
                    </small>
                  </span>
                </button>
              ))}
            </div>
            <div className="modes">
              {games.map((game, i) => {
                const Icon = icons[i % icons.length];
                return (
                  <button
                    key={game}
                    className={s.game === i ? "selected" : ""}
                    disabled={!s.host}
                    onClick={() => choose(i, s.iwing)}
                  >
                    <Icon />
                    {game}
                  </button>
                );
              })}
            </div>
            <p className="rules">{rules[s.game]}</p>
            {s.linked && (
              <small data-route={s.route}>
                Terhubung lewat{" "}
                {s.route === "server" ? "server game" : "koneksi langsung"}
              </small>
            )}
            <div className="status">
              {s.linked ? <Check size={17} /> : null}
              {s.status ||
                (s.host
                  ? s.ready
                    ? "Teman siap bermain"
                    : "Menunggu konfirmasi teman"
                  : "Kamu bermain sebagai " + (s.iwing ? "Iwing" : "Lopi"))}
            </div>
            {s.host ? (
              <button
                className="primary"
                disabled={!s.linked || !s.ready}
                onClick={begin}
              >
                Mulai berdua
              </button>
            ) : (
              <button className="primary" disabled={s.ready} onClick={ready}>
                {s.ready ? "Siap!" : "Saya siap"}
              </button>
            )}
          </>
        )}
      </article>
    </div>
  );
}
