import { HomeMap } from "./CityMap";
import { RideHud } from "./RideHud";
import { newRide } from "./mio";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Play,
  Settings,
  BookOpen,
  Shirt,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  X,
  PawPrint,
  Cat,
  Pause,
  Clock,
  Heart,
  Drumstick,
  Droplet,
  Zap,
  Coins,
  House,
  Check,
  Star,
} from "lucide-react";
import {
  ui,
  profile as p,
  load,
  save,
  d,
  keys,
  stick,
  tone,
  mode,
  set,
  start,
  sofa,
  breakfast,
  roam,
  exitOnline,
} from "./day";
import { GroupButton, GroupPanel } from "./GroupPanel";
import {
  group,
  leaveGroup,
  action as groupAction,
  gestures,
  frozen,
} from "./party";
import { dailyActivity } from "./events";
import { sunrise } from "./morning";
import { beginSerial, presets, setGraphics } from "./day";
import { scenes, scene as serialScene, faceStory, decide } from "./serial";
import { journal, endingLine } from "./story";
import { invite, visit, gifts } from "./lan";
import { checkpoint, recoverTab } from "./online";
import { Room } from "./Room";
import { net, invited, valid, room, lobby, pauseRoom, leave } from "./online";
import { secondary } from "./playground";
import { zoneName } from "./activities";
import { faceGoal, stage, away, driving, tripHint } from "./vet";
import { game } from "./game";
import "@fontsource-variable/nunito";
import "./style.css";

import { physicsReady } from "./physics";
// Profile reads protect existing saves. Only the 3D world needs Rapier.
physicsReady.then(
  () => set({ engine: "ready" }),
  () => set({ engine: "failed" }),
);
load().then(() => {
  set({ loaded: true });
  if (!recoverTab() && valid(invited)) lobby();
});
function Startup({ profileOnly = false }: { profileOnly?: boolean }) {
  const failed = ui((s) => s.engine === "failed") && !profileOnly;
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const handle = setTimeout(() => setSlow(true), 12000);
    return () => clearTimeout(handle);
  }, []);
  function back() {
    if (group.getState().slot >= 0) leaveGroup();
    else if (net.active) leave();
    else exitOnline();
  }
  return (
    <div className="cover">
      <div className="veil">
        <article role="status" aria-live="polite">
          <h2>
            {profileOnly
              ? "Membaca progres…"
              : failed
                ? "Game belum bisa dimuat"
                : "Menyiapkan permainan…"}
          </h2>
          {!failed && <progress aria-label="Memuat" />}
          {!profileOnly && !failed && (
            <p>Mesin fisika sedang dimuat. Permainan akan terbuka otomatis.</p>
          )}
          {(failed || slow) && (
            <>
              <p>
                {profileOnly
                  ? "Penyimpanan browser belum merespons."
                  : failed
                    ? "Mesin fisika gagal dimuat. Periksa koneksi lalu coba lagi."
                    : "Unduhan masih berjalan. Kamu bisa menunggu atau mencoba lagi."}
              </p>
              <button className="primary" onClick={() => location.reload()}>
                Muat ulang
              </button>
            </>
          )}
          {!profileOnly && (
            <button className="link" onClick={back}>
              Kembali ke menu
            </button>
          )}
        </article>
      </div>
    </div>
  );
}
function Scene() {
  const { scene, camera, setDpr } = useThree();
  const sampling = useRef({
    frames: 0,
    time: 0,
    level: -1,
    ratio: 1,
    auto: true,
  });
  const loop = useRef<ReturnType<typeof game> | null>(null);
  useEffect(() => {
    const update = game(scene, camera);
    loop.current = update;
    set({ ready: true });
    return () => {
      loop.current = null;
      update.dispose();
    };
  }, []);
  useFrame(({ gl }, dt) => {
    const tick = loop.current;
    if (!tick) return gl.render(scene, camera);
    const q = sampling.current,
      limit = Math.max(
        0.8,
        Math.min(devicePixelRatio, presets[p.graphics].dpr),
      );
    if (q.level !== p.graphics || q.auto !== p.adaptive) {
      q.auto = p.adaptive;
      q.level = p.graphics;
      q.ratio = limit;
      q.frames = q.time = 0;
      setDpr(limit);
    }
    if (p.adaptive && !document.hidden && dt > 0 && dt < 0.35) {
      q.frames++;
      q.time += dt;
      if (q.time > 3) {
        const fps = q.frames / q.time;
        const ratio = Math.max(
          0.8,
          Math.min(limit, q.ratio + (fps < 30 ? -0.2 : fps > 53 ? 0.1 : 0)),
        );
        if (Math.abs(ratio - q.ratio) > 0.04) {
          q.ratio = ratio;
          setDpr(ratio);
        }
        q.frames = q.time = 0;
      }
    }
    tick(dt);
    tick.render(gl, dt);
  }, 1);
  return null;
}
let stickOwner: number | null = null;
const press = (key: string) => keys.add(key);
function pause() {
  if (ui.getState().mode === "play" && ui.getState().engine === "ready") {
    if (net.active) pauseRoom(true);
    else mode("pause");
  }
}
function App() {
  const party = group();
  const session = room();
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const alternate = d.carried ? "" : secondary();
  const { mode: m, notice, prompt, error, ready, loaded, engine } = ui();
  const [commands, toggleCommands] = useState(false);
  const [panel, show] = useState(""),
    [full, fullscreen] = useState(false);
  const refresh = () => set({ tick: performance.now() });
  const play = m === "play",
    menu = m === "menu",
    resume = !!d.vet || d.morning || (d.t > 0 && d.t < 480);
  useEffect(() => {
    const resetInput = () => {
      pointer.current = null;
      stickOwner = null;
      keys.clear();
      keys.add("CancelHold");
      stick.x = stick.z = 0;
      document.querySelector(".stick div")?.removeAttribute("style");
    };
    const endStick = (e: PointerEvent) => {
      if (e.pointerId === stickOwner) {
        stickOwner = null;
        stick.x = stick.z = 0;
        document.querySelector(".stick div")?.removeAttribute("style");
      }
    };
    const unsubscribe = group.subscribe((next, previous) => {
      if (
        next.recovering !== previous.recovering ||
        !!next.round?.waiting.length !== !!previous.round?.waiting.length
      )
        resetInput();
    });
    window.addEventListener("pointerup", endStick, true);
    window.addEventListener("pointercancel", endStick, true);
    window.addEventListener("resize", resetInput);
    document.onfullscreenchange = () =>
      fullscreen(!!document.fullscreenElement);
    document.onvisibilitychange = () => {
      if (document.hidden) {
        resetInput();
        checkpoint();
        if (group.getState().slot < 0) pause();
      }
    };
    window.onblur = () => {
      resetInput();
      if (!net.active && group.getState().slot < 0) pause();
    };
    window.onpagehide = () => {
      if (net.active) checkpoint();
      else if (group.getState().slot < 0) pause();
      save();
    };
    window.onkeyup = (e) => {
      if (["KeyE", "KeyF", "KeyG", "KeyR", "KeyQ"].includes(e.code)) return;
      if (e.code === "Space" && keys.has("Space")) press("JumpTap");
      keys.delete(e.code);
    };
    const timer = setInterval(() => {
      if (ui.getState().mode === "play") refresh();
    }, 125);
    return () => {
      unsubscribe();
      clearInterval(timer);
      window.removeEventListener("pointerup", endStick, true);
      window.removeEventListener("pointercancel", endStick, true);
      window.removeEventListener("resize", resetInput);
    };
  }, []);
  useEffect(() => {
    if (!play) {
      toggleCommands(false);
      stickOwner = null;
      pointer.current = null;
    }
    window.onkeydown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.repeat) {
        if (play && (e.code.startsWith("Arrow") || e.code === "Space"))
          e.preventDefault();
        return;
      }
      if (
        play &&
        d.free &&
        !d.vet &&
        !d.mio &&
        group.getState().slot < 0 &&
        e.code === "KeyM"
      ) {
        pause();
        show("Peta rumah");
        return;
      }
      if (play && d.mio && e.code === "KeyM") {
        d.mio.map = true;
        mode("pause");
        return;
      }
      if (play && e.code === "KeyC") {
        toggleCommands((v) => !v);
        return;
      }
      if (e.code === "Escape") {
        if (net.active) {
          if (m === "play" || m === "pause") pauseRoom(m === "play");
          return;
        }
        if (group.getState().connecting) {
          leaveGroup();
          return;
        }
        if (session.page !== "closed") {
          leave();
          return;
        }
        if (d.mio) d.mio.map = false;
        if (panel) show("");
        else if (m === "pause") mode("play");
        else pause();
      } else if (
        play &&
        [
          "KeyQ",
          "ArrowUp",
          "ArrowDown",
          "ArrowRight",
          "ArrowLeft",
          "KeyW",
          "KeyS",
          "KeyA",
          "KeyD",
          "Space",
          "ShiftLeft",
          "ShiftRight",
          "KeyE",
          "KeyF",
          "KeyG",
          "KeyR",
        ].includes(e.code)
      ) {
        e.preventDefault();
        press(e.code);
      }
    };
  }, [panel, m, session.page]);
  function toggle(
    k: "music" | "sound" | "invert" | "steady" | "follow" | "dof",
  ) {
    p[k] = !p[k];
    save();
    refresh();
    tone();
  }
  const sound = (
    <button
      aria-label="Efek suara"
      title="Efek suara"
      onClick={() => toggle("sound")}
    >
      {p.sound ? <Volume2 /> : <VolumeX />}
    </button>
  );
  const tools = (
    <>
      <button
        aria-label="Panduan"
        title="Panduan"
        onClick={() => show("Panduan")}
      >
        <BookOpen />
      </button>
      <button
        aria-label="Pakaian"
        title="Pakaian"
        onClick={() => show("Pakaian")}
      >
        <Shirt />
      </button>
      <button
        aria-label="Pengaturan"
        title="Pengaturan"
        onClick={() => show("Pengaturan")}
      >
        <Settings />
      </button>
    </>
  );
  const story = d.morning
    ? {
        title: "Pelukan jam lima",
        line: "Panjat kasur sebelum pukul enam. Dekati Melati lalu pilih Tidur di dada Melati. Tunggu sampai ia tersenyum. Atau dekati ujung selimut di kaki Melati untuk mengusilinya.",
        place: [0, 0, 0, "Kamar Melati"],
      }
    : journal();
  const minutes = d.morning
    ? 300 + Math.floor(d.minute)
    : d.free
      ? (300 + Math.floor(d.t)) % 1440
      : (([6, 10, 15].includes(d.saga) ? 1080 : 540) + Math.floor(d.t)) % 1440;
  const today = new Date().toDateString();
  const familyTasks = !net.active &&
    party.slot < 0 &&
    !d.morning &&
    (d.free || d.t !== 480) && (
      <div className="journal">
        <b>Lan dan Melati · {d.pranks} poin usil</b>
        <p>
          Lan, kekasih Melati, datang pukul {d.free ? "17.00" : "16.30"}. Dekati
          Lan di dekat sofa untuk minta digendong.
        </p>
        <small>
          Gigit pelan kaki Melati (+5) atau jatuhkan vas di rak kamar (+5 utuh,
          +15 pecah).
        </small>
        {d.free && (
          <p>
            {d.lanOuting
              ? "Temui Lan di sisi kiri Raize di halaman."
              : visit()
                ? gifts[d.lanGift] || "Lan siap menggendong Lopi."
                : "Pilih kegiatan untuk kunjungan Lan."}
          </p>
        )}
        {d.free &&
          !visit() &&
          !d.lanOuting &&
          gifts.slice(1).map((name, i) => (
            <button
              key={name}
              className="daily"
              onClick={() => {
                invite(i + 1);
                show("");
                mode("play");
              }}
            >
              {name}
            </button>
          ))}
        {!visit() && !d.lanOuting && (
          <button
            className="daily"
            onClick={() => {
              invite();
              show("");
              mode("play");
            }}
          >
            Undang Lan sekarang
          </button>
        )}
      </div>
    );
  const tasks =
    d.free && !d.morning ? (
      <section>
        <div className="journal">
          <b>
            Hari Melati ·{" "}
            {d.lanOuting ? "Temui Lan di Raize" : d.chore || dailyActivity(d.t)}
          </b>
          <p>
            06.30 memberi makan, 07.00 memasak, 08.00 berangkat kerja. Melati
            pulang pukul 17.00 dan tidur pukul 22.00.
          </p>
          <small>
            Tekan E atau ketuk tombol interaksi di dekat laci samping sofa,
            lampu meja kerja, atau gorden jendela ruang keluarga.
          </small>
        </div>
        {familyTasks}
      </section>
    ) : (
      <section>
        <div className="journal">
          <b>
            {story.title}{" "}
            {d.morning
              ? d.cuddled
                ? "♥"
                : "· 05.00"
              : "· " + d.chapter + "/4 langkah"}
          </b>
          <p>{story.line}</p>
          <small>
            {story.place?.[3] || "Selesai"}{" "}
            {!d.free && (d.morning ? "· +20 koin" : "· +30 koin")}
          </small>
        </div>
        {familyTasks}
        {!d.free &&
          !d.morning &&
          [
            [
              d.day === 10
                ? "Temukan Lopi"
                : d.day === 8
                  ? "Bebaskan Iwing"
                  : "Teman satu rumah",
              [8, 10].includes(d.day) ? d.chapter === 4 : !!d.friend,
              [8, 10].includes(d.day)
                ? "Ikuti petunjuk di jurnal untuk menyelesaikan episode."
                : d.friend
                  ? d.friend === "Usil"
                    ? "Rawing berhasil diusili"
                    : "Bermain bersama Rawing"
                  : "Ajak Rawing bermain atau usili dia di karpet lantai satu",
              15,
            ],
            [
              "Penyambut setia",
              d.greeted,
              "Mulai 16.45, dekati pintu cokelat dan pilih Sambut",
              15,
            ],
            ["Sarapan dulu", breakfast(), "Makan dan minum di dapur", 15],
            [
              "Asisten kantor",
              d.keys === 3,
              "Ketik di laptop (" + d.keys + "/3)",
              10,
            ],
            [
              "Pemburu kecil",
              d.mouse === 2,
              "Bawa tikus dari ruang kerja ke karpet setelah 13.00",
              20,
            ],
          ].map(([name, done, detail, n]) => (
            <div className="task" key={String(name)}>
              {done ? <Check color="#449765" /> : <Star color="#f49e35" />}
              <div>
                <b>{name}</b>
                <small>{detail}</small>
              </div>
              <b>+{n}</b>
            </div>
          ))}
      </section>
    );
  if (!loaded) return <Startup profileOnly />;
  if (!menu && engine !== "ready") return <Startup />;
  return (
    <main>
      {!menu && (
        <div
          className="world"
          onLostPointerCapture={(e) => {
            if (pointer.current?.id === e.pointerId) pointer.current = null;
          }}
          onPointerDown={(e) => {
            pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const drag = pointer.current;
            if (
              play &&
              (!d.mio || d.mio.walk) &&
              drag?.id === e.pointerId &&
              e.currentTarget.hasPointerCapture(e.pointerId)
            ) {
              const dx = e.clientX - drag.x,
                dy = e.clientY - drag.y;
              drag.x = e.clientX;
              drag.y = e.clientY;
              if (d.mio) {
                d.mio.turn += dx * 0.007;
                return;
              }
              stick.manualUntil = performance.now() + 1200;
              d.yaw += dx * 0.006 * p.sens;
              stick.pitch = Math.max(
                -0.2,
                Math.min(
                  1.13,
                  stick.pitch + dy * 0.005 * p.sens * (p.invert ? -1 : 1),
                ),
              );
            }
          }}
        >
          <Canvas
            key={
              session.serial +
              "-" +
              d.day +
              "-" +
              (party.round?.skins?.join("") ?? "0123")
            }
            shadows="percentage"
            camera={{ fov: 54, near: 0.04, far: 32 }}
            dpr={[0.8, presets[p.graphics].dpr]}
            frameloop={
              play || m === "home" || m === "decision" || m === "serialEnd"
                ? "always"
                : "never"
            }
            fallback={<h2>Aktifkan WebGL untuk bermain.</h2>}
          >
            <Scene />
          </Canvas>
        </div>
      )}
      {menu && (
        <div className="cover">
          <div className="glints">
            {Array.from({ length: 24 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 41) % 100) + "%",
                  top: ((i * 73) % 100) + "%",
                  animationDelay: -i * 0.71 + "s",
                }}
              />
            ))}
          </div>
          <div className="top">
            {sound}
            {document.fullscreenEnabled && (
              <button
                aria-label="Layar penuh"
                title="Layar penuh"
                onClick={() =>
                  full
                    ? document.exitFullscreen()
                    : document.documentElement.requestFullscreen()
                }
              >
                {full ? <Minimize /> : <Maximize />}
              </button>
            )}
          </div>
          <div className="menu">
            <button
              className="primary hero"

              onClick={() => start(!resume)}
            >
              <Play fill="currentColor" />
              {resume ? "Lanjutkan" : "Mulai"}
            </button>
            <button className="online" onClick={lobby}>
              <Cat /> Main online
            </button>
            <button
              className="online serial"

              onClick={() => show("Kisah Lopi")}
            >
              <BookOpen />
              Kisah Lopi
            </button>
            <button className="online roam" onClick={roam}>
              <House />
              Free Roam
            </button>
            <div className="row">{tools}</div>
            {resume && (
              <button className="new" onClick={() => show("Hari baru")}>
                Hari baru
              </button>
            )}
          </div>
        </div>
      )}
      {d.mio && (play || m === "pause") && <RideHud paused={!play} />}
      {play && !d.mio && (
        <>
          {!ready && <div className="veil">Menyiapkan rumah…</div>}
          {!net.active && (
            <>
              <div hidden={away()} className="stats">
                {[Drumstick, Droplet, Zap, Heart].map((Icon, i) => (
                  <div
                    key={i}
                    style={{
                      color: ["#ec9143", "#3fa9df", "#e6b22b", "#ec517c"][i],
                    }}
                  >
                    <Icon fill="currentColor" />
                    <span>
                      {["Kenyang", "Cairan", "Energi", "Suasana hati"][i]}
                      <em style={{ width: d.stats[i] + "%" }} />
                    </span>
                  </div>
                ))}
              </div>
              <div className="top">
                <b hidden={away()} className="time">
                  <Clock /> {String(Math.floor(minutes / 60)).padStart(2, "0")}.
                  {String(minutes % 60).padStart(2, "0")}
                </b>
                <button
                  aria-label="Misi"
                  onClick={() => {
                    pause();
                    show("Misi");
                  }}
                >
                  <Star />
                </button>
                <button aria-label="Jeda" onClick={pause}>
                  <Pause fill="currentColor" />
                </button>
              </div>
            </>
          )}
          {d.morning && !d.snuggle && (
            <button className="skipDawn" onClick={sunrise}>
              Lewati pagi
            </button>
          )}
          {(notice || d.sleep > 0 || Math.min(...d.stats) < 15) && (
            <div className={d.carried ? "notice holding" : "notice"}>
              {notice ||
                (d.sleep
                  ? d.morning
                    ? "Pelukan jam lima ♥"
                    : "Zzz… " + Math.ceil(d.sleep - d.t)
                  : "⚠ " +
                    ["Lopi lapar", "Lopi haus", "Lopi lelah", "Ayo bermain"][
                      d.stats.indexOf(Math.min(...d.stats))
                    ])}
            </div>
          )}
          {!net.active && (
            <button
              className="story"
              aria-label="Jurnal Melati"
              onClick={() => {
                pause();
                show("Misi");
              }}
            >
              <BookOpen size={17} />
              <span>
                {d.vet
                  ? d.vet === 10
                    ? "Jalan bersama Lan"
                    : "Kunjungan klinik"
                  : d.morning
                    ? story.title
                    : d.free
                      ? "Free Roam"
                      : story.title + " · " + d.chapter + "/4"}
                <small>
                  {d.vet
                    ? d.vet === 10
                      ? "Keliling kompleks"
                      : "Tahap " + d.vet + " dari 9"
                    : d.free && !d.morning
                      ? d.lanOuting
                        ? "Temui Lan di Raize"
                        : d.chore || dailyActivity(d.t)
                      : story.place?.[3] || "Selesai"}
                </small>
              </span>
            </button>
          )}
          {party.slot >= 0 ? (
            <GroupButton open={pause} />
          ) : d.vet ? (
            <button
              type="button"
              className="where vetHint"
              disabled={driving()}
              onClick={faceGoal}
              title="Arahkan kamera ke tujuan"
            >
              {!driving() && "◎ "}
              {tripHint()}
            </button>
          ) : d.saga && !d.morning && story.place ? (
            <button className="where vetHint" onClick={faceStory}>
              ◎ {journal().action} ·{" "}
              {Math.ceil(
                Math.hypot(
                  Number(story.place[0]) - d.x,
                  Number(story.place[2]) - d.z,
                ),
              )}{" "}
              m
            </button>
          ) : d.free ? (
            <button
              aria-label="Peta rumah"
              className="where homeMap"
              onClick={() => {
                pause();
                show("Peta rumah");
              }}
            >
              🗺 {zoneName(d.x, d.y, d.z)} · {p.coins}
            </button>
          ) : (
            <div className="where">
              <Coins size={16} /> {p.coins + " · " + zoneName(d.x, d.y, d.z)}
            </div>
          )}{" "}
          {!d.morning && !away() && !frozen() && !d.sleep && !d.hidden && (
            <div className="catCommands">
              <button
                aria-label="Aksi kucing"
                aria-expanded={commands}
                onClick={() => toggleCommands(!commands)}
              >
                🐾 Aksi
              </button>
              {commands && (
                <div>
                  {[
                    ...(party.slot >= 0 ? ["Halo", "Ikuti aku", "Tolong"] : []),
                    "Jilat",
                    "Gulat",
                    "Tidur",
                    "Guling",
                    ...(party.slot >= 0 ? ["Mainan"] : []),
                    "Garuk",
                    "Intai",
                  ].map((name) => (
                    <button
                      key={name}
                      onClick={() => {
                        if (party.slot >= 0)
                          groupAction({ type: "gesture", name });
                        else
                          gestures.set(-1, {
                            name,
                            until:
                              performance.now() +
                              (["Tidur", "Intai", "Mainan"].includes(name)
                                ? 9000
                                : 2600),
                          });
                        toggleCommands(false);
                      }}
                    >
                      {name}
                    </button>
                  ))}
                  <small>
                    Dekati teman untuk main bersama. Intai lalu lompat untuk
                    menerkam.
                  </small>
                </div>
              )}
            </div>
          )}
          {!away() && alternate && (
            <button className="alternate" onPointerDown={() => press("KeyQ")}>
              <kbd>Q</kbd>
              {alternate}
            </button>
          )}
          <div className="desktop">
            {driving()
              ? "Geser untuk melihat sekitar"
              : away()
                ? "WASD • Gerak　 Geser • Kamera　 F • Meong"
                : "WASD • Gerak　 ← → • Belok　 Spasi • Lompat　 Shift • Lari　 F • Meong"}
          </div>
          {prompt === "Rawing" && (
            <div className="choices">
              <button className="primary" onPointerDown={() => press("KeyE")}>
                <kbd>E</kbd>Main bareng
              </button>
              <button onPointerDown={() => press("KeyG")}>
                <kbd>G</kbd>Usili Rawing
              </button>
            </div>
          )}
          {prompt && prompt !== "Rawing" && (
            <button
              className="primary action"
              onPointerDown={() => press("KeyE")}
            >
              <kbd>E</kbd>
              {["tisu", "gelas", "pulpen"].includes(prompt)
                ? "Senggol " + prompt
                : prompt}
            </button>
          )}
          <div className="touch" hidden={driving()}>
            <div
              className="stick"
              onPointerDown={(e) => {
                if (stickOwner !== null) return;
                stickOwner = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                joystick(e);
              }}
              onPointerUp={releaseStick}
              onPointerCancel={releaseStick}
              onPointerMove={joystick}
              onLostPointerCapture={releaseStick}
            >
              <div />
            </div>
            <button aria-label="Meong" onPointerDown={() => press("KeyF")}>
              <Cat />
            </button>
            <button
              hidden={away()}
              aria-label="Lompat"
              onPointerDown={(e) => {
                press("Space");
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerUp={() => {
                if (keys.delete("Space")) press("JumpTap");
              }}
              onLostPointerCapture={() => {
                if (keys.delete("Space")) keys.add("CancelJump");
              }}
            >
              <PawPrint fill="currentColor" />
            </button>
          </div>
        </>
      )}
      {d.saga > 0 && (m === "decision" || m === "serialEnd") && (
        <div className="sceneCard">
          <article>
            <strong>
              Episode {d.saga} / 15 · {serialScene()[0]}
            </strong>
            {m === "decision" ? (
              <>
                <p>{serialScene()[4]}</p>
                <div className="choices">
                  {[0, 1].map((i) => (
                    <button key={i} onClick={() => decide(i)}>
                      {serialScene()[5 + i].replace(/^\d+ /, "")}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                <p>{serialScene()[8]}</p>
                <small>
                  {d.choice ? "Iwing" : "Melati"} makin dekat dengan Lopi · 30
                  koin
                </small>
                {d.saga === 15 ? (
                  <p>
                    {p.serialChoices.filter(Boolean).length >= 8
                      ? "Iwing mendorong mangkuk paling kecil ke tengah. Embun tak perlu makan sendiri lagi."
                      : "Melati menjahit pita biru ke selimut mereka. Sekarang ada tiga nama di sana."}
                  </p>
                ) : (
                  <button
                    className="primary"
                    onClick={() => beginSerial(d.saga + 1)}
                  >
                    Lanjut · {scenes[d.saga][0]}
                  </button>
                )}
              </>
            )}
            <button className="link" onClick={exitOnline}>
              Menu utama
            </button>
          </article>
        </div>
      )}
      {m === "home" && (
        <div className="homecoming">
          <div>
            <b>Melati</b> · {endingLine()}
          </div>
          <button className="primary" onClick={() => mode("result")}>
            Lihat rekap
          </button>
        </div>
      )}
      <Room />
      {!d.mio && !net.active && (panel || m === "pause" || m === "result") && (
        <div
          className="veil"
          style={
            party.round?.mode === "seek" &&
            party.round.phase === "play" &&
            party.round.grace > 0 &&
            party.round.seeker === party.slot
              ? { background: "#462439" }
              : undefined
          }
        >
          <article>
            {panel && (
              <button
                className="close"
                aria-label="Tutup"
                onClick={() => show("")}
              >
                <X />
              </button>
            )}
            <h2>
              {panel ||
                (m === "pause"
                  ? party.slot >= 0
                    ? "Permainan grup"
                    : "Jeda"
                  : "Pemilik pulang!")}
            </h2>
            {panel === "Kisah Lopi" && (
              <>
                <p>15 episode · {p.serialChoices.length} selesai</p>
                <section className="sagaList">
                  {scenes.map(([name, opening], i) => {
                    const active = i === Math.min(14, p.serialChoices.length);
                    return (
                      <div key={name} className={active ? "nextScene" : ""}>
                        <strong>
                          {i < p.serialChoices.length ? "✓ " : ""}
                          {i + 1}. {name}
                        </strong>
                        {active && (
                          <>
                            <p>{opening}</p>
                            <button
                              className="primary"
                              onClick={() => {
                                show("");
                                beginSerial(
                                  p.serialRun?.saga === i + 1
                                    ? undefined
                                    : i + 1,
                                );
                              }}
                            >
                              {p.serialChoices.length === 15
                                ? "Lihat penutup"
                                : p.serialRun?.saga === i + 1
                                  ? "Lanjutkan kisah"
                                  : "Mulai episode"}
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </section>
              </>
            )}
            {panel === "Pengaturan" && (
              <>
                {(
                  [
                    "music",
                    "sound",
                    "steady",
                    "invert",
                    "follow",
                    "dof",
                  ] as const
                ).map((k, i) => (
                  <label key={k}>
                    {
                      [
                        "Musik",
                        "Efek suara",
                        "Kurangi gerak kamera",
                        "Balik sumbu Y",
                        "Ikuti arah gerak",
                        "Blur latar (High / Ultra)",
                      ][i]
                    }
                    <input
                      type="checkbox"
                      checked={p[k]}
                      onChange={() => toggle(k)}
                    />
                  </label>
                ))}
                <label>
                  Grafis
                  <select
                    aria-label="Grafis"
                    className="graphics"
                    value={p.graphics}
                    onChange={(e) => {
                      setGraphics(Number(e.target.value));
                      save();
                      refresh();
                    }}
                  >
                    {presets.map(({ name }, i) => (
                      <option key={name} value={i}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Resolusi adaptif
                  <input
                    type="checkbox"
                    checked={p.adaptive}
                    onChange={(e) => {
                      p.adaptive = e.target.checked;
                      save();
                      refresh();
                    }}
                  />
                </label>
                <label>
                  Sudut kamera {p.fov}°
                  <input
                    aria-label="Sudut kamera"
                    type="range"
                    min="44"
                    max="74"
                    step="1"
                    value={p.fov}
                    onChange={(e) => {
                      p.fov = +e.target.value;
                      refresh();
                      save();
                    }}
                  />
                </label>
                <label>
                  {" "}
                  Sensitivitas
                  <input
                    type="range"
                    min=".3"
                    max="2"
                    step=".1"
                    value={p.sens}
                    onChange={(e) => {
                      p.sens = +e.target.value;
                      refresh();
                      save();
                    }}
                  />
                </label>
              </>
            )}
            {panel === "Panduan" && (
              <>
                <p>
                  Temani Lopi dari pukul 09.00 sampai 17.00 selama 8 menit. Jaga
                  kebutuhannya dan selesaikan misi untuk mengumpulkan koin.
                </p>
                {[
                  "Gerak|WASD / joystick",
                  "Panjat di kebun atau sisi kanan rumah|E / Panjat pohon / Naik atap",
                  "Belok|← → / geser layar",
                  "Kamera|Geser layar",
                  "Lari|Shift / tepi joystick",
                  "Lompat|Spasi / telapak",
                  "Interaksi|E / tombol aksi",
                  "Bawa atau taruh kardus|Q / tombol kedua",
                  "Usili Rawing|G / Usili Rawing",
                  "Meong|F / ikon kucing",
                  "Jeda|Esc / ikon jeda",
                ].map((v) => (
                  <label key={v}>
                    {v.split("|")[0]}
                    <b>{v.split("|")[1]}</b>
                  </label>
                ))}
                <p>
                  Tahan lompat untuk membidik pijakan. Lepaskan saat tanda pink
                  muncul.
                </p>
              </>
            )}
            {panel === "Pakaian" && (
              <>
                <h3>
                  Level {1 + Math.floor(p.xp / 100)} · {p.xp % 100}/100 XP
                </h3>
                <button
                  className="daily"
                  disabled={p.lastGift === today}
                  onClick={() => {
                    p.lastGift = today;
                    p.coins += 25;
                    save();
                    refresh();
                  }}
                >
                  {p.lastGift === today
                    ? "Hadiah hari ini sudah diambil"
                    : "Ambil 25 koin harian"}
                </button>
                {["Sayang", "Kepercayaan", "Kesabaran"].map((s, i) => (
                  <label key={s}>
                    {s}
                    <progress max={100} value={p.bond[i]} />
                    {p.bond[i]}
                  </label>
                ))}
                <p>
                  Berdua · {p.duoWins} menang dari {p.duoPlayed} pertandingan ·{" "}
                  {p.duoCleared.length} mode dimenangkan
                </p>
                <p>{p.badges.join(" • ") || "Belum ada lencana"}</p>
                {["Baret madu", "Tas mint", "Pita merah"].map((name, i) => (
                  <label key={name}>
                    {name}
                    <button
                      className="daily"
                      disabled={
                        !p.closet.includes(name) && p.coins < 25 + i * 5
                      }
                      onClick={() => {
                        if (!p.closet.includes(name)) {
                          p.coins -= 25 + i * 5;
                          p.closet.push(name);
                        }
                        p.wear = p.wear === name ? "" : name;
                        save();
                        refresh();
                      }}
                    >
                      {p.wear === name
                        ? "Lepas"
                        : p.closet.includes(name)
                          ? "Pakai"
                          : 25 + i * 5 + " koin"}
                    </button>
                  </label>
                ))}
                <p>Baju pink • {p.coins} koin tersedia</p>
                <button
                  className="primary"
                  disabled={!p.owned && p.coins < 40}
                  onClick={() => {
                    if (!p.owned) {
                      p.owned = true;
                      p.coins -= 40;
                    }
                    p.pink = !p.pink;
                    save();
                    refresh();
                  }}
                >
                  {p.owned ? (p.pink ? "Lepas" : "Pakai") : "Beli • 40 koin"}
                </button>
              </>
            )}
            {panel === "Peta rumah" && (
              <>
                <HomeMap />
                <button
                  className="primary"
                  onClick={() => {
                    show("");
                    mode("play");
                  }}
                >
                  Kembali bermain
                </button>
              </>
            )}
            {panel === "Misi" && (
              <>
                {d.free &&
                  !d.morning &&
                  !d.vet &&
                  party.slot < 0 &&
                  !net.active && (
                    <section className="visit">
                      <strong>Naik Mio bersama Melati</strong>
                      <p>
                        “Lopi, ikut ke Gedung Sate, yuk!” Kamu menyetir dari
                        Alun-Alun Cimahi lewat Pasupati. Ambil bintang dan
                        hindari kerucut.
                      </p>
                      {!d.hidden &&
                        !d.carried &&
                        !d.sleep &&
                        d.crate[3] !== 1 &&
                        !d.lanOuting && (
                          <button
                            className="daily"
                            onClick={() => {
                              show("");
                              toggleCommands(false);
                              d.mio = newRide(true);
                              mode("play");
                            }}
                          >
                            Jalan kaki ke kota
                          </button>
                        )}
                      {d.hidden ||
                      d.carried ||
                      d.sleep ||
                      d.crate[3] === 1 ||
                      d.lanOuting ? (
                        <small>
                          Selesaikan ajakan Lan, bangun, keluar dari
                          persembunyian, dan letakkan barang dulu.
                        </small>
                      ) : (
                        <button
                          className="primary"
                          onClick={() => {
                            show("");
                            toggleCommands(false);
                            d.mio = newRide();
                            mode("play");
                          }}
                        >
                          Naik Mio
                        </button>
                      )}
                    </section>
                  )}

                {!net.active &&
                  party.slot < 0 &&
                  m === "pause" &&
                  !d.saga &&
                  d.vet !== 10 &&
                  (d.free || d.day !== 10) && (
                    <section className="visit">
                      <strong>Selimut pemberani</strong>
                      {d.vet ? (
                        <>
                          <p>{tripHint()}</p>
                          <button
                            className="primary"
                            onClick={() => {
                              show("");
                              mode("play");
                            }}
                          >
                            Lanjutkan kunjungan
                          </button>
                          <button
                            className="link"
                            onClick={() => {
                              stage(0);
                              show("");
                              mode("play");
                            }}
                          >
                            Batalkan dan kembali ke sofa
                          </button>
                        </>
                      ) : (
                        <>
                          <p>
                            Melati mengajak Lopi periksa ke dokter hewan. Bawa
                            selimut dari karpet pink ke Raize agar Lopi tenang
                            di jalan.
                          </p>
                          {d.morning ? (
                            <p>Tersedia setelah pagi.</p>
                          ) : d.day === 8 && d.chapter < 4 ? (
                            <p>Selesaikan cerita hari ini dulu.</p>
                          ) : d.carried ||
                            d.hidden ||
                            d.sleep ||
                            d.crate[3] === 1 ? (
                            <p>
                              Bangun, keluar dari persembunyian dan letakkan
                              barang dulu.
                            </p>
                          ) : (
                            <button
                              className="primary"
                              onClick={() => {
                                stage(1);
                                show("");
                                mode("play");
                              }}
                            >
                              Ke dokter hewan{" "}
                              {d.free || p.vetDay >= d.day
                                ? "· Latihan"
                                : "· +40 koin"}
                            </button>
                          )}
                        </>
                      )}
                    </section>
                  )}
                {d.saga > 0 ? (
                  <section className="journal">
                    <strong>{story.title}</strong>
                    <p>{d.vet ? tripHint() : story.line}</p>
                    <small>{story.place?.[3]}</small>
                  </section>
                ) : (
                  !d.vet && tasks
                )}
                <p>
                  Kenakalan {d.pranks} •{" "}
                  {d.pranks >= 30
                    ? "Si Usil"
                    : "Raih 30 poin untuk gelar Si Usil"}
                </p>
              </>
            )}
            {panel === "Hari baru" && (
              <>
                <p>Mulai ulang hari ini? Progres hari ini akan diganti.</p>
                <button
                  className="primary"
                  onClick={() => {
                    show("");
                    start(true);
                  }}
                >
                  Mulai ulang
                </button>
              </>
            )}
            {!panel && m === "pause" && (
              <>
                {party.slot >= 0 && <GroupPanel />}
                <p>
                  {d.saga ? "Episode " + d.saga : "Hari " + d.day} • {p.coins}{" "}
                  koin
                </p>
                <button className="primary" onClick={() => mode("play")}>
                  Lanjutkan
                </button>
                <div className="row">{tools}</div>
                <button
                  disabled={
                    party.round?.phase === "play" ||
                    party.round?.phase === "count"
                  }
                  className="link"
                  onClick={() => {
                    if (d.saga === 8 && away()) stage(5);
                    else if (away()) stage(0);
                    else sofa();
                    mode("play");
                  }}
                >
                  {d.saga === 8 && away()
                    ? "Kembali ke pintu klinik"
                    : away()
                      ? "Batalkan kunjungan dan pulang"
                      : "Kembali ke sofa"}
                </button>
                <button
                  className="link"
                  onClick={() => {
                    set({ ready: false });
                    if (party.slot >= 0) leaveGroup();
                    else if (d.free || d.saga) exitOnline();
                    else mode("menu");
                  }}
                >
                  <House /> Menu utama
                </button>
              </>
            )}
            {!panel && m === "result" && (
              <>
                <p>
                  Hari {d.day} • 17.00 • {d.found.length * 5} koin dipungut
                </p>
                {tasks}
                <p>
                  Kenakalan {d.pranks} {d.pranks >= 30 ? "• Si Usil" : ""}
                  <br />
                  {!d.help && "Mandiri +10 "}
                  {d.pranks < 20 && "Anak baik +10"}
                </p>
                <h3>
                  <Coins /> +{d.reward} koin • Total {p.coins}
                </h3>
                <button className="primary" onClick={() => start(true)}>
                  Hari berikutnya
                </button>
                <button
                  className="link"
                  onClick={() => {
                    set({ ready: false });
                    mode("menu");
                  }}
                >
                  Menu utama
                </button>
              </>
            )}
          </article>
        </div>
      )}
      {error && (
        <small className="warn">
          Simpanan lokal gagal. Progres hanya tersedia selama sesi ini.
        </small>
      )}
    </main>
  );
}
function releaseStick(e: React.PointerEvent<HTMLDivElement>) {
  if (stickOwner !== e.pointerId) return;
  stickOwner = null;
  stick.x = stick.z = 0;
  e.currentTarget.firstElementChild?.removeAttribute("style");
}
function joystick(e: React.PointerEvent<HTMLDivElement>) {
  const el = e.currentTarget;
  if (stickOwner !== e.pointerId || !el.hasPointerCapture(e.pointerId)) return;
  const rect = el.getBoundingClientRect(),
    x = e.clientX - rect.left - rect.width / 2,
    z = e.clientY - rect.top - rect.height / 2,
    r = Math.hypot(x, z),
    power = Math.min(1, Math.max(0, (r - 8) / 34)) / Math.max(1, r);
  stick.x = x * power;
  stick.z = z * power;
  (el.firstChild as HTMLElement).style.transform =
    "translate(" + stick.x * 36 + "px," + stick.z * 36 + "px)";
}
createRoot(document.getElementById("root")!).render(<App />);
