import { newRide } from "./mio";
import { quality, latency } from "./link";
import { modes, festivalHint, type Festival } from "./festival";
import { action, group, names, reward, type Round } from "./party";
import { mode, d } from "./day";

const title = {
  ...(Object.fromEntries(
    Object.entries(modes).map(([k, v]) => [k, v[0]]),
  ) as Record<Festival, string>),
  photo: "Foto Keluarga",
  crown: "Rebut Mahkota",
  bouquet: "Buket untuk Melati",
  free: "Jelajah bebas",
  seek: "Petak Umpet Pro",
  tag: "Kejar Estafet",
  zones: "Rebut Zona 2 vs 2",
};
const team = (i: number) => (i % 2 ? "Biru" : "Merah");
function result(s: Round) {
  if (!s.win)
    return s.mode === "quiet" && s.noise >= 100
      ? "Melati terbangun!"
      : "Waktu habis";
  if (s.mode === "quiet" || s.mode === "escape")
    return "Misi bersama berhasil!";
  if (s.mode === "photo") return "Melati • Foto pertama kita semua!";
  if (s.mode === "bouquet")
    return "Melati menerima buket kalian. “Kalian ingat bunga kesukaanku!”";
  if (s.mode === "zones")
    return s.score[0] === s.score[1]
      ? "Kedua tim seri"
      : "Tim " + team(s.score[0] > s.score[1] ? 0 : 1) + " menang!";
  const leaders = s.players.filter((i) => s.score[i] === Math.max(...s.score));
  return (
    (leaders.length > 1 ? "Seri · " : "Juara · ") +
    leaders.map((i) => names[i]).join(" & ")
  );
}
function rules(s: Round) {
  if (s.mode in modes) return modes[s.mode as Festival][1];
  switch (s.mode) {
    case "photo":
      return "Lan ingin foto bersama. Dua kucing berbeda harus mengeong (F) di dekat Melati dan Lan di taman. Lalu semua masuk lingkaran selama 2 detik. Hadiah 60 koin per kucing.";
    case "seek":
      return "Setiap kucing bergiliran mencari selama 75 detik. Sentuh lawan atau periksa tempat sembunyi dengan E. Dapat 10 poin tiap menemukan teman atau bertahan sampai waktu habis.";
    case "tag":
      return "Pemakai mahkota mengejar. Sentuh teman untuk mendapat satu poin dan menyerahkan giliran. Raih 5 poin atau unggul dalam 90 detik.";
    case "zones":
      return "Empat pemain. Jaga lingkaran tanpa lawan untuk menambah waktu tim. Zona berpindah tiap 30 detik dari karpet bawah ke taman lalu lantai atas.";
    case "bouquet":
      return "Lan ingin memberi Melati kejutan. Dekati bunga di kebun, rumput, depan Raize dan karpet atas. Antar satu per satu ke sofa, lalu berkumpul di pintu taman.";
    case "crown":
      return "Ambil mahkota di pintu taman. Sentuh pemegangnya untuk merebut. Kumpulkan 30 detik atau unggul saat waktu habis. Jika bersembunyi, mahkota kembali ke pintu.";
    default:
      return "Ajak 2–4 pemain. Semua harus siap sebelum mulai.";
  }
}
function instruction(s: Round, i: number) {
  if (s.phase === "free") return "Pilih permainan";
  if (s.phase === "done")
    return s.win
      ? s.mode === "photo"
        ? "Buka untuk simpan foto"
        : "Lihat hasil"
      : "Waktu habis";
  if (s.waiting.length)
    return "Jeda · Menunggu " + s.waiting.map((n) => names[n]).join(", ");
  if (s.phase === "vote")
    return s.ready.includes(i) ? "Menunggu teman" : "Tekan untuk siap";
  if (s.phase === "count") return "Mulai dalam " + Math.ceil(s.left / 1000);
  if (s.mode in modes) return festivalHint(s, i, names);
  if (s.mode === "photo") {
    if (s.calls.every((n) => n >= 0))
      return s.hold
        ? "Diam sebentar · " + Math.ceil((2000 - s.hold) / 1000)
        : "Lingkaran taman · " + s.together + "/" + s.players.length;
    if (s.calls.includes(i))
      return "Tunggu teman memanggil " + s.people[s.calls.indexOf(-1)][3];
    const k = s.people.findIndex(
      ([x, , z], j) =>
        s.calls[j] < 0 && d.y < 0.44 && Math.hypot(d.x - x, d.z - z) < 1.05,
    );
    if (k >= 0) return "Meong (F) · " + s.people[k][3];
    return (
      "Taman · Panggil " +
      s.people
        .filter((_, j) => s.calls[j] < 0)
        .map((p) => p[3])
        .join(" / ")
    );
  }
  if (s.mode === "seek") {
    if (s.grace > 0) return s.seeker === i ? "Tutup mata…" : "Cepat sembunyi!";
    if (s.caught.includes(i)) return "Menonton " + names[s.seeker];
    return s.seeker === i
      ? "Cari " +
          (s.players.length - s.caught.length - 1) +
          " teman" +
          (s.clue ? " · " + s.clue : "")
      : "Hindari " + names[s.seeker];
  }
  if (s.mode === "tag")
    return (
      (s.seeker === i ? "Kejar teman" : "Hindari " + names[s.seeker]) +
      " · " +
      s.score[i] +
      "/5"
    );
  if (s.mode === "zones")
    return (
      team(i) +
      " · " +
      s.zone?.[3] +
      " · " +
      Math.floor(s.score[0] / 1000) +
      "–" +
      Math.floor(s.score[1] / 1000)
    );
  if (s.mode === "crown")
    return s.holder < 0
      ? "Ambil di pintu taman"
      : s.holder === i
        ? "Lari! " + Math.floor(s.score[i] / 1000) + "/30 dtk"
        : "Kejar " + names[s.holder];
  if (s.items.every((n) => n === -2))
    return "Pintu taman · " + s.together + "/" + s.players.length;
  if (s.items.includes(i)) return "Bawa ke sofa";
  const next = s.flowers
    .filter((_, k) => s.items[k] === -1)
    .sort(
      (a, b) =>
        Math.hypot(d.x - a[0], d.z - a[2], d.y - a[1]) -
        Math.hypot(d.x - b[0], d.z - b[2], d.y - b[1]),
    )[0];
  return next ? "Bunga · " + next[3] : "Tunggu di pintu taman";
}
export function GroupButton({ open }: { open: () => void }) {
  const { round: s, slot, count, code, recovering } = group();
  const blind =
    s?.mode === "seek" &&
    s.phase === "play" &&
    s.grace > 0 &&
    slot === s.seeker;
  return (
    <>
      {blind && (
        <div className="blind">
          <h2>Tutup mata…</h2>
          <strong>{Math.ceil(s.grace / 1000)}</strong>
          <p>
            {recovering
              ? "Menyambung kembali…"
              : s.waiting.length
                ? instruction(s, slot)
                : "Teman sedang bersembunyi"}
          </p>
          <button className="link" onClick={open}>
            Menu grup
          </button>
        </div>
      )}
      <button
        className="where groupButton"
        onClick={open}
        aria-label="Permainan grup"
      >
        <b>
          {!s || s.phase === "free"
            ? code + " · " + count + "/4"
            : title[s.mode] +
              (s.phase === "play"
                ? " · " + Math.ceil((s.grace || s.left) / 1000) + " dtk"
                : "")}
        </b>
        <small>
          {recovering ? "Menyambung kembali…" : s && instruction(s, slot)}
        </small>
      </button>
    </>
  );
}
export function GroupPanel() {
  const { round: s, slot, seats, code, recovering, photo } = group();
  if (!s || recovering) return <p>Menyambung ke grup…</p>;
  const host = slot === seats[0],
    ready = s.ready.includes(slot);
  const active = s.phase === "play" || s.phase === "count";
  const min = s.mode === "zones" ? 4 : 2;
  return (
    <section className="groupPanel">
      <strong>
        Grup {code} · {title[s.mode]} · {quality(latency.group)}
      </strong>
      <p>{s.phase === "done" ? result(s) : rules(s)}</p>
      {s.phase === "free" && !d.hidden && d.crate[3] !== 1 && (
        <button
          className="daily"
          onClick={() => {
            d.mio = newRide(true);
            mode("play");
          }}
        >
          Jalan kaki ke kota
        </button>
      )}
      {s.phase === "free" && seats.length > 1 && (
        <details>
          <summary>Tukar karakter</summary>
          {seats
            .filter((i) => i !== slot)
            .map((i) => (
              <button
                className="daily"
                key={i}
                onClick={() => action({ type: "swap", other: i })}
              >
                {s.swap?.[0] === i && s.swap[1] === slot
                  ? "Terima dari "
                  : s.swap?.[0] === slot && s.swap[1] === i
                    ? "Menunggu "
                    : "Tukar dengan "}
                {names[i]}
              </button>
            ))}
        </details>
      )}
      {s.mode === "seek" && s.phase === "vote" && (
        <label>
          Waktu sembunyi
          <select
            disabled={!host}
            value={s.hideTime}
            onChange={(e) =>
              action({ type: "hideTime", value: +e.target.value })
            }
          >
            {[20, 30, 60].map((t) => (
              <option key={t} value={t * 1000}>
                {t} detik
              </option>
            ))}
          </select>
        </label>
      )}
      {s.mode === "seek" && active && (
        <p>
          Ronde {s.turn + 1}/{s.players.length} · {names[s.seeker]} mencari
        </p>
      )}
      {seats.map((i) => (
        <div className="groupMember" key={i}>
          <b>
            {names[i]}
            {s.mode === "heist" && s.players.includes(i)
              ? s.players.indexOf(i) % 2
                ? " · Pencuri"
                : " · Polisi"
              : ""}
            {s.mode === "zones" ? " · " + team(i) : ""}
            {i === slot ? " (kamu)" : ""}
            {i === seats[0] ? " ★" : ""}
          </b>
          <span>
            {s.phase === "vote"
              ? s.ready.includes(i)
                ? "Siap"
                : "Belum siap"
              : ["tag", "seek", "pillow", "statue", "heist"].includes(s.mode)
                ? s.score[i] + " poin"
                : ["crown", "zones", "box", "lava", "lan"].includes(s.mode)
                  ? (s.score[i] / 1000).toFixed(1) + " dtk"
                  : s.mode === "bouquet"
                    ? s.items.includes(i)
                      ? "Membawa bunga"
                      : s.score[i] + " diantar"
                    : ""}
          </span>
        </div>
      ))}
      {s.phase === "done" && s.win && <p>+{reward(s, slot)} koin</p>}
      {photo && (
        <a href={photo} download="Lopi-Foto-Keluarga.jpg" className="daily">
          Simpan foto keluarga
        </a>
      )}
      {active && (
        <p>
          {instruction(s, slot)}
          {s.phase === "play" &&
            " · " + Math.ceil((s.grace || s.left) / 1000) + " dtk"}
        </p>
      )}
      {s.phase === "vote" && (
        <button
          className="primary"
          disabled={seats.length < min}
          onClick={() => {
            action({ type: "ready", ready: !ready });
            if (!ready) mode("play");
          }}
        >
          {ready
            ? "Batal siap"
            : seats.length < min
              ? "Menunggu teman"
              : "Saya siap"}
        </button>
      )}
      {host && !active && (
        <div>
          {(
            [
              "photo",
              "seek",
              "tag",
              "zones",
              "crown",
              "bouquet",
              ...(Object.keys(modes) as Festival[]),
            ] as const
          ).map((k) =>
            s.phase === "vote" && s.mode === k ? null : (
              <button
                key={k}
                className="daily"
                onClick={() => action({ type: "select", mode: k })}
              >
                {s.phase === "done" && s.mode === k ? "Main lagi" : title[k]}
              </button>
            ),
          )}
        </div>
      )}
      {host && s.phase !== "free" && (
        <button
          className="link"
          onClick={() => action({ type: "select", mode: "free" })}
        >
          {active ? "Akhiri ronde · " : ""}Jelajah bebas
        </button>
      )}
      {!host && s.phase === "free" && (
        <small>{names[seats[0]]} memilih permainan</small>
      )}
    </section>
  );
}
