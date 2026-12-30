import { quality, latency } from "./link";
import { group, openGroup, leaveGroup, recentGroup } from "./party";
import { cooperative, red, marker, coins, trail, zoneAt } from "./activities";
import { hint } from "./adventures";
import { episode } from "./episodes";
import {
  voteReplay,
  swapsRole,
  savedMatch,
  resumeMatch,
  switchGame,
} from "./online";
import { profile, d, sofa } from "./day";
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
import { watchRooms, seekOptions, type Listing, type Rules } from "./session";
import {
  signal,
  signals,
  nooks,
  propose,
  configure,
  readyHidden,
} from "./online";
import { useState, useEffect } from "react";
import {
  Check,
  Copy,
  X,
  Users,
  MessageCircle,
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
function SeekSettings() {
  const s = room();
  const labels = {
    hide: "Sembunyi",
    search: "Mencari",
    rounds: "Ronde",
    first: "Pencari pertama",
    clues: "Petunjuk tiap",
    area: "Area",
    light: "Waktu",
    weather: "Cuaca",
  };
  return (
    <div className="seekSettings">
      {(Object.keys(labels) as (keyof Rules)[]).map((k) => (
        <label key={k}>
          {labels[k]}
          <select
            aria-label={labels[k]}
            disabled={!s.host}
            value={s.seek[k]}
            onChange={(e) => configure({ ...s.seek, [k]: +e.target.value })}
          >
            {seekOptions[k].map((n) => (
              <option key={n} value={n}>
                {k === "area"
                  ? ["Seluruh peta", "Dalam rumah", "Halaman dan kebun"][n]
                  : k === "light"
                    ? ["Pagi", "Senja", "Malam"][n]
                    : k === "weather"
                      ? ["Cerah", "Hujan", "Hujan deras"][n]
                      : k === "first"
                        ? n === 2
                          ? "Acak"
                          : n
                            ? "Tamu"
                            : "Pembuat room"
                        : k === "rounds"
                          ? n
                          : n === 0
                            ? "Mati"
                            : n % 60 === 0
                              ? n / 60 + " menit"
                              : n + " detik"}
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}
function Remaining({ until }: { until: number }) {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    const t = setInterval(() => set(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  return (
    <strong>
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
    </strong>
  );
}
function Recent() {
  const [b, set] = useState(savedMatch);
  useEffect(() => {
    if (!b) return;
    const timer = setTimeout(
      () => set(savedMatch()),
      Math.max(0, b.until - Date.now() + 1),
    );
    return () => clearTimeout(timer);
  }, [b]);
  return (
    <>
      {b && (
        <div className="replay">
          <button
            className="daily"
            onClick={() => {
              audio();
              resumeMatch();
            }}
          >
            Lanjutkan pertandingan
          </button>
          <small>
            {b.game} · {b.cat} · <Remaining until={b.until} />
          </small>
        </div>
      )}
      {profile.duoHistory.length > 0 && (
        <details className="duoHistory">
          <summary>
            Riwayat berdua · {profile.duoWins} kemenangan dari{" "}
            {profile.duoPlayed}
          </summary>
          {profile.duoHistory.map((h) => (
            <div key={h.at}>
              <span>
                {games[h.game]} · {h.cat}
              </span>
              <b>{h.result}</b>
            </div>
          ))}
        </details>
      )}
    </>
  );
}
function Directory() {
  const [rows, update] = useState<Listing[] | null>();
  useEffect(() => watchRooms(update), []);
  return (
    <section className="roomList">
      <b>Room terbuka {rows?.length ? "· " + rows.length : ""}</b>
      {rows?.length ? (
        rows.map((r) => (
          <button
            key={(r.group ? "group" : "duo") + r.code}
            onClick={() => {
              audio();
              if (r.group) openGroup(r.code, () => leave(), false, r.take?.());
              else openRoom(false, r.code, false, undefined, r.take?.());
            }}
          >
            <span>
              {r.group ? "Jelajah grup" : games[r.game] || "Main berdua"}
              <small>
                {r.code} ·{" "}
                {r.group
                  ? r.count + "/4 pemain"
                  : (r.iwing ? "Lopi" : "Iwing") + " tersedia"}
              </small>
            </span>
            <strong>Gabung →</strong>
          </button>
        ))
      ) : (
        <small>
          {rows === undefined
            ? "Mencari teman…"
            : rows === null
              ? "Daftar belum terhubung. Coba kode undangan."
              : "Belum ada room kosong. Buat room untuk mengajak pemain lain."}
        </small>
      )}
    </section>
  );
}
export function Room() {
  const [listed, setListed] = useState(true);
  const party = group();
  const prior = room.getState().page === "setup" ? recentGroup() : undefined;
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
            Permainan dijeda. Menunggu kedua pemain ·{" "}
            <Remaining until={s.recoverUntil} />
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
      me =
        net.game === 23 && net.slot === a.seeker ? "Melati" : catName(net.slot);
    const count = Math.max(0, Math.ceil(a.until - a.time)),
      left = seek && count ? count : remaining();
    const score =
      net.game === 26
        ? "Suara " +
          Math.round(a.extra.meter) +
          "% · Bekal " +
          a.extra.delivered.filter(Boolean).length +
          "/2"
        : net.game === 27 || net.game === 28
          ? (net.game === 28
              ? "Napas " + Math.round(100 - a.extra.meter) + "% · "
              : "Kunci " + a.extra.stage + "/2 · ") +
            "Bersama " +
            a.extra.hold.toFixed(1) +
            "/2 dtk"
          : net.game === 29
            ? "Petunjuk " + a.extra.stage + "/6"
            : net.game === 25
              ? "Hadiah untuk Melati • " + a.extra.stage + "/2"
              : net.game === 12
                ? "Tanpa batas waktu"
                : net.game === 13
                  ? episode(a.extra.episode).title +
                    " • " +
                    a.extra.stage +
                    "/4"
                  : net.game === 14
                    ? "Jejak " + a.extra.stage + "/3"
                    : net.game === 17
                      ? "Kunci " + Math.min(3, a.extra.stage) + "/3"
                      : net.game === 21
                        ? "Kucing diusir " + a.extra.stage + "/6"
                        : net.game === 23
                          ? "Melati " + a.points[a.seeker] + "/3"
                          : net.game === 8
                            ? "Tahap " + a.points[0] + " / 4"
                            : team
                              ? "Benda " +
                                a.fallen.length +
                                "/3  •  " +
                                (a.meow
                                  ? "Pemilik terkecoh"
                                  : "Meong dekat pintu")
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
        ? net.local.hide >= 10
          ? "Di " + nooks[net.local.hide - 10][3]
          : net.local.hide === 9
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
              {seek
                ? " " +
                  (a.turn + 1) +
                  "/" +
                  a.seek.rounds +
                  ["", " · Rumah", " · Luar"][a.seek.area]
                : ""}
            </b>
            <span>{score}</span>
            <small>{line}</small>
          </div>
          <div className="top">
            <b className="time">
              {s.ping > 0 && (
                <small className="latency" data-slow={s.ping > 250}>
                  {s.ping} ms
                </small>
              )}
              {net.game === 12
                ? "∞"
                : Math.floor(left / 60) +
                  ":" +
                  String(left % 60).padStart(2, "0")}
            </b>
            {net.started && !blind() && (
              <label className="signal">
                <MessageCircle />
                <select
                  aria-label="Pesan cepat"
                  value=""
                  onChange={(e) => signal(+e.target.value)}
                >
                  <option disabled value="">
                    Pesan cepat
                  </option>
                  {signals.map((line, i) => (
                    <option value={i} key={line}>
                      {line}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <button
              hidden={blind()}
              aria-label="Jeda"
              onClick={() => pauseRoom(true)}
            >
              <Pause />
            </button>
          </div>
          {net.started && seek && count > 0 && !blind() && (
            <button className="hiddenReady" onClick={readyHidden}>
              Sudah sembunyi
            </button>
          )}
          {net.started &&
            seek &&
            count <= 0 &&
            net.local.hide >= 15 &&
            !blind() && (
              <button
                className="hiddenReady"
                onClick={() => {
                  net.peek = !net.peek;
                }}
              >
                {net.peek ? "Berhenti intip" : "Intip"} · R
              </button>
            )}
          {(!net.started || blind()) && (
            <div className="blind">
              <EyeOff size={48} />
              <h2>
                {net.started ? "Tutup mata…" : "Menyiapkan kedua pemain…"}
              </h2>
              {net.started && (
                <>
                  <strong>{count}</strong>
                  <button className="link" onClick={() => pauseRoom(true)}>
                    Jeda
                  </button>
                </>
              )}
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
                  : a.extra.meter >= 100
                    ? "Misi gagal"
                    : "Waktu habis"
                : net.game === 23
                  ? a.extra.winner === a.seeker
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
          {m === "finish" && (
            <section className="replay">
              <small>
                {swapsRole(net.game) ? "Tukar peran awal" : "Tukar kucing"} ·{" "}
                {Number(s.wantsReplay) + Number(s.otherReplay)}/2 siap
              </small>
              <button
                className="daily"
                aria-pressed={s.wantsReplay}
                onClick={voteReplay}
              >
                {s.wantsReplay ? "Batalkan kesiapan" : "Siap tanding ulang"}
              </button>
              <small>
                {s.otherReplay
                  ? "Teman sudah siap"
                  : s.wantsReplay
                    ? "Menunggu teman…"
                    : "Mulai otomatis saat keduanya siap"}
              </small>
            </section>
          )}
          {m !== "pause" && net.game === 25 && winTeam() && (
            <p>
              Melati tersenyum. “Bunga kuning dari kebun kita! Terima kasih,
              kalian berdua.”
            </p>
          )}
          {m !== "pause" && net.game >= 26 && net.game <= 29 && (
            <>
              <p>
                {winTeam()
                  ? [
                      "Melati masih tidur. Di dalam kantong bekal, Lan menyelipkan dua potongan peta.",
                      "Gembok terbuka. Dari kejauhan terdengar guntur. Melati memanggil kalian pulang.",
                      "Kalian selamat. Di antara buku, Iwing menemukan peta Lan yang sempat hilang.",
                      "Lampion menyala! Melati dan Lan menyiapkan pesta kecil untuk kedua kucing.",
                    ][net.game - 26]
                  : "Coba bagi tugas dan perhatikan posisi temanmu."}
              </p>
              {net.host && winTeam() && (
                <button
                  className="primary"
                  onClick={() => switchGame(net.game + 1)}
                >
                  Lanjut · {games[net.game + 1]}
                </button>
              )}
            </>
          )}
          {net.paid > 0 && (
            <p>
              +{net.paid} koin{" "}
              {net.paid === 50 ? "· Kemenangan pertama di mode ini" : ""}
            </p>
          )}
          {net.host && s.proposal >= 0 && (
            <button className="daily" onClick={() => switchGame(s.proposal)}>
              Terima usulan · {games[s.proposal]}
            </button>
          )}
          {!net.host && (
            <label>
              Usulkan permainan
              <select
                aria-label="Usulkan permainan"
                value={s.proposal}
                onChange={(e) => propose(+e.target.value)}
              >
                <option value={-1} disabled>
                  Pilih mode bersama
                </option>
                {games.map((name, i) => (
                  <option key={i} value={i}>
                    {name}
                  </option>
                ))}
              </select>
              {s.proposal >= 0 && (
                <small>Menunggu persetujuan pembuat room</small>
              )}
            </label>
          )}
          {net.host && (
            <details>
              <summary>Atur petak umpet</summary>
              <SeekSettings />
              <button className="daily" onClick={() => switchGame(1)}>
                Mulai petak umpet
              </button>
            </details>
          )}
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
              <small>
                {latency.duo ? quality(latency.duo) : "Koneksi berdua"}
              </small>
              <button className="primary" onClick={() => pauseRoom(false)}>
                Lanjutkan
              </button>
              <button
                className="link"
                onClick={() => {
                  net.local.wantsLift = false;
                  conceal(0);
                  sofa();
                  if (net.game === 1 && a.seek.area === 2) {
                    d.x = net.iwing ? 1.35 : 2.45;
                    d.z = 6.3;
                    d.y = 0;
                    d.yaw = Math.PI;
                  } else if ([6, 7, 11].includes(net.game)) {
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
              <button className="daily" onClick={() => switchGame(net.game)}>
                Ulangi langsung
              </button>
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
        <button
          className="close"
          aria-label="Tutup"
          onClick={() => {
            if (party.connecting) leaveGroup();
            leave();
          }}
        >
          <X />
        </button>
        <h2>{s.page === "lobby" ? "Room berdua" : "Main online"}</h2>
        {party.connecting ? (
          <>
            <p>Menghubungkan ke grup…</p>
            <button className="daily" onClick={() => leaveGroup()}>
              Batalkan
            </button>
          </>
        ) : s.page === "setup" ? (
          <>
            {prior && (
              <button
                className="daily"
                onClick={() =>
                  openGroup(prior.code, () => leave(), false, undefined, prior)
                }
              >
                Lanjutkan grup {prior.code}
              </button>
            )}
            <Recent />
            <Directory />
            <label className="visibility">
              <input
                type="checkbox"
                checked={listed}
                onChange={(e) => setListed(e.target.checked)}
              />
              {listed
                ? "Publik · siapa pun bisa masuk"
                : "Privat · hanya lewat kode atau tautan"}
            </label>
            <button
              className="primary"
              onClick={() => {
                audio();
                copy("");
                openRoom(true, "", listed);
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
                14 permainan termasuk Manekin, Perang Bantal dan Foto Keluarga.
                Tekan kode grup untuk bermain atau bertukar karakter.
              </p>
              <button
                className="daily"
                disabled={party.connecting}
                onClick={() => openGroup("", () => leave(), listed)}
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
                <button className="daily" onClick={() => leaveGroup()}>
                  Batalkan
                </button>
              )}
            </details>
            <p className="error">{s.error || party.error}</p>
            <small>
              Daftar publik menampilkan room dan grup yang bisa dimasuki di
              server ini.
            </small>
          </>
        ) : s.page === "connecting" ? (
          <p>{s.status}</p>
        ) : (
          <>
            {s.host && !s.linked && (
              <small className="lobbyVisibility">
                {s.listed
                  ? "Publik · menunggu pemain"
                  : "Privat · bagikan undangan"}
              </small>
            )}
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
            {s.game === 1 && <SeekSettings />}
            <div className="readyRow">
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
                  onClick={() => begin()}
                >
                  Mulai berdua
                </button>
              ) : (
                <button className="primary" disabled={s.ready} onClick={ready}>
                  {s.ready ? "Siap!" : "Saya siap"}
                </button>
              )}
            </div>
          </>
        )}
      </article>
    </div>
  );
}
