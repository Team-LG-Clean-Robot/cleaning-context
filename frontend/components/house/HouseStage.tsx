"use client";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ROOM_IDS, ROOM_LABEL, type RoomId, type RoomScore } from "@/lib/types";
import { NAV, PX_PER_M, ROOM_FLOOR, ROOM_POINTS, ROOM_TAG, STAGE_H, STAGE_W, partBox, project, type LightState, type PartId, type XY } from "@/lib/house/geo";
import { doneRooms, frameAt, pointAt, skipped, type Crumb, type Frame, type Run } from "@/lib/house/run";
import type { Scene } from "@/lib/house/scene";
import type { Signal } from "@/lib/house/signals";
import raw from "@/lib/house/house-data.json";
import { Columns, columnTop } from "./Columns";
import { spotStyle } from "./Pin";
import { BEAT, SignalPins, Wires, useBeat, useRise } from "./Signals";

export type StagePhase = { kind: Frame["kind"]; room: RoomId | null; done: RoomId[]; finished: boolean };

type Props = {
  scene: Scene;
  run: Run;
  scores: RoomScore[];
  playing: boolean;
  speed?: number;
  /** 밖에서 시각을 정할 때(스크롤 등). 주면 playing 을 쓰지 않는다. */
  clock?: { current: number };
  onPhase?: (p: StagePhase) => void;
  onRoom?: (id: RoomId) => void;
  selected?: RoomId | null;
  /** 이름표를 그릴지 */
  tags?: boolean;
  /** 로봇이 지금 있는 자리(m). 매 장면 여기에 적어 둔다. */
  robot?: { current: XY };
  /** 가까이 볼 자리(m)와 배율. 없으면 집 전체를 본다. */
  close?: { at: XY; zoom: number } | null;
  /** 지금 점수를 바꾼 신호. 주면 기기에 불이 켜지고 로봇에게 가는 것이 보인다. */
  signals?: Signal[];
  /** 켜져 있지만 이번에는 쓰이지 않은 센서 */
  quiet?: Signal[];
  names?: boolean;
  means?: boolean;
  /** 신호를 보고 떠나기까지의 빠르기. 작을수록 빠르고, 0 이면 기다리지 않는다. */
  pace?: number;
  /** 박자를 밖에서 정할 때(스크롤 등). 갈 방이 정해졌는지도 함께 준다. */
  beat?: number;
  decided?: boolean;
  onBeat?: (n: number) => void;
  /** 방마다 점수 기둥을 세운다 */
  columns?: boolean;
  /** 이름표에 가는 순서도 적을지 */
  ranks?: boolean;
  /** 집 위에 얹는 표시. Pin 으로 자리를 잡는다. */
  children?: ReactNode;
  sizes: string;
  priority?: boolean;
  className?: string;
  label: string;
};

/* ── 그림 겹치기 ─────────────────────────────────────────────── */

const src = (name: string, ext: "avif" | "webp") => `/house/${name}-s.${ext} 1000w, /house/${name}.${ext} 2000w`;
const LAYER_ORDER: PartId[] = ["tv", "guest", "dishes", "cook", "package", "package_out", "umbrella", "shower"];

function sceneKey(s: Scene) {
  return [s.light, s.person ?? "-", ...s.props].join("|");
}

function Layer({ scene, sizes, eager, onReady, shown }: { scene: Scene; sizes: string; eager: boolean; onReady: () => void; shown: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const ready = useRef(onReady);
  ready.current = onReady;
  const parts = [...LAYER_ORDER.filter((p) => (scene.props as PartId[]).includes(p)), ...(scene.person ? [scene.person] : [])];

  useEffect(() => {
    let live = true;
    const imgs = [...(root.current?.querySelectorAll("img") ?? [])];
    // 조각이 하나라도 늦으면 사람이 뒤늦게 튀어나온다. 다 풀린 뒤에 한 번에 보여 준다.
    Promise.all(imgs.map((i) => i.decode().catch(() => undefined))).then(() => live && ready.current());
    return () => {
      live = false;
    };
  }, []);

  return (
    <div ref={root} className="absolute inset-0" style={{ opacity: shown ? 1 : 0, transition: "opacity 900ms cubic-bezier(.4,0,.2,1)" }}>
      <picture>
        <source type="image/avif" srcSet={src(`base-${scene.light}`, "avif")} sizes={sizes} />
        <img
          src={`/house/base-${scene.light}.webp`} srcSet={src(`base-${scene.light}`, "webp")} sizes={sizes} alt="" draggable={false}
          fetchPriority={eager ? "high" : "auto"} decoding="async" className="absolute inset-0 h-full w-full select-none"
        />
      </picture>
      {parts.map((p) => {
        const box = partBox(p, scene.light);
        if (!box) return null;
        return (
          <picture key={p} className="house-part">
            <source type="image/avif" srcSet={`/house/${p}-${scene.light}.avif`} />
            <img src={`/house/${p}-${scene.light}.webp`} alt="" draggable={false} decoding="async" className="absolute max-w-none select-none" style={box} />
          </picture>
        );
      })}
    </div>
  );
}

function Layers({ scene, sizes, priority, onHoused }: { scene: Scene; sizes: string; priority: boolean; onHoused: () => void }) {
  const key = sceneKey(scene);
  const [stack, setStack] = useState<{ key: string; scene: Scene; shown: boolean }[]>([{ key, scene, shown: true }]);

  useEffect(() => {
    setStack((prev) => (prev[prev.length - 1].key === key ? prev : [...prev.filter((l) => l.key !== key).slice(-2), { key, scene, shown: false }]));
    // scene 은 key 가 같으면 같은 그림이다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const show = (k: string) => {
    setStack((prev) => prev.map((l) => (l.key === k ? { ...l, shown: true } : l)));
    // 새 그림이 다 올라온 뒤에 밑의 그림을 뺀다. 먼저 빼면 집이 반투명해진다.
    window.setTimeout(() => setStack((prev) => (prev[prev.length - 1].key === k ? prev.slice(-1) : prev)), 1000);
  };

  return (
    <>
      {stack.map((l) => (
        <Layer
          key={l.key} scene={l.scene} sizes={sizes} eager={priority} shown={l.shown}
          onReady={() => {
            onHoused();
            if (!l.shown) show(l.key);
          }}
        />
      ))}
    </>
  );
}

/* ── 바닥에 그리는 것: 지나간 자리, 부스러기, 로봇 ───────────── */

const SPRITE: Record<LightState, "day" | "evening" | "night"> = { morning: "day", day: "day", evening: "evening", night: "night", late: "night" };
const SPRITE_PX = 112;
const TAU = Math.PI * 2;

const CRUMB: Record<RoomId, string[]> = {
  kitchen: ["#7a3f1d", "#c4632a", "#5f7a34", "#e8d3a4", "#4a2c18"],
  entrance: ["#4c4237", "#6d5f4e", "#3a332b", "#857562", "#55483a"],
  living: ["#6e5a45", "#8b7a66", "#54432f", "#a08a6d", "#3f3428"],
  bedroom: ["#8d8375", "#6e665b", "#a59a8a", "#5b5348", "#7d7263"],
  bathroom: ["#6b7476", "#535c5e", "#87908f", "#444b4c", "#737c7c"],
};

const LIT: Record<LightState, { trail: string; accent: string; crumb: number; print: string }> = {
  morning: { trail: "rgba(255,255,255,.20)", accent: "216,58,40", crumb: 0.95, print: "rgba(40,52,64,.42)" },
  day: { trail: "rgba(255,255,255,.22)", accent: "216,58,40", crumb: 0.95, print: "rgba(40,52,64,.42)" },
  evening: { trail: "rgba(255,240,222,.16)", accent: "255,92,58", crumb: 0.9, print: "rgba(20,26,40,.5)" },
  night: { trail: "rgba(255,226,190,.12)", accent: "255,104,66", crumb: 0.85, print: "rgba(10,16,30,.62)" },
  late: { trail: "rgba(190,210,255,.10)", accent: "255,104,66", crumb: 0.8, print: "rgba(6,10,22,.6)" },
};

const { right, up, cu, cv } = raw.geo;

function drawCrumb(ctx: CanvasRenderingContext2D, c: Crumb, k: number, alpha: number, print: string) {
  const [x, y] = c.at;
  if (c.kind === "print") {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(c.spin + (c.tone ? 0.12 : -0.12));
    ctx.globalAlpha = k;
    ctx.fillStyle = print;
    ctx.beginPath();
    ctx.ellipse(0.045, 0, 0.082, 0.043, 0, 0, TAU);
    ctx.ellipse(-0.092, 0, 0.040, 0.034, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    return;
  }
  const s = 0.026 * c.size * k;
  const palette = CRUMB[c.room];
  ctx.globalAlpha = alpha * k;
  ctx.fillStyle = "rgba(0,0,0,.28)";
  ctx.beginPath();
  ctx.ellipse(x + 0.012, y - 0.014, s * 1.15, s * 0.95, c.spin, 0, TAU);
  ctx.fill();
  ctx.fillStyle = palette[Math.floor(c.tone * palette.length) % palette.length];
  ctx.beginPath();
  ctx.ellipse(x, y, s * 1.2, s * (0.55 + 0.45 * c.tone), c.spin, 0, TAU);
  ctx.fill();
}

function strokePath(ctx: CanvasRenderingContext2D, pts: Run["legs"][number], upto: number) {
  const { pts: p, cum } = pts;
  ctx.beginPath();
  ctx.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length && cum[i - 1] < upto; i++) {
    const at = cum[i] <= upto ? p[i] : pointAt(pts, upto).at;
    ctx.lineTo(at[0], at[1]);
  }
  ctx.stroke();
}

function Floor({ run, light, playing, speed, clock, onPhase, focus, robot, decided, scores, weighing }: {
  run: Run; light: LightState; playing: boolean; speed: number; clock?: { current: number };
  onPhase?: (p: StagePhase) => void; focus: RoomId | null; robot?: { current: XY };
  /** 갈 방이 정해졌는지. 그 전에는 길도, 방의 불빛도 보이지 않는다. */
  decided: boolean;
  scores: RoomScore[];
  /** 다섯 방을 견주는 동안. 방마다 점수만큼 바닥이 밝아진다. */
  weighing: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ run, light, playing, speed, clock, onPhase, focus, robot, decided, scores, weighing });
  live.current = { run, light, playing, speed, clock, onPhase, focus, robot, decided, scores, weighing };
  const wake = useRef<() => void>(() => undefined);

  useEffect(() => {
    const cv2 = ref.current;
    const ctx = cv2?.getContext("2d");
    if (!cv2 || !ctx) return;
    const sheets = Object.fromEntries(
      (["day", "evening", "night"] as const).map((k) => {
        const im = new Image();
        im.src = `/house/robot-${k}.webp`;
        im.onload = () => wake.current();
        return [k, im];
      }),
    ) as Record<"day" | "evening" | "night", HTMLImageElement>;

    let raf = 0;
    let last = 0;
    let t = 0;
    let shownRun: Run | null = null;
    let turn = Math.PI;
    let sent = "";
    let visible = true;
    let glow = 0;
    let glowRoom: RoomId | null = null;
    let weigh = 0;
    let css = 0;

    const resize = () => {
      css = cv2.clientWidth;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.min(2000, Math.round(css * dpr));
      if (w && cv2.width !== w) {
        cv2.width = w;
        cv2.height = Math.round((w * STAGE_H) / STAGE_W);
      }
      wake.current();
    };

    const draw = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      const s = live.current;
      if (shownRun !== s.run) {
        shownRun = s.run;
        t = 0;
        sent = "";
      }
      if (s.clock) t = s.clock.current;
      else if (s.playing) t = Math.min(s.run.total + 1, t + dt * s.speed);

      const f = frameAt(s.run, t);
      if (s.robot) s.robot.current = f.at;
      const done = doneRooms(s.run, t);
      const finished = s.run.legs.length > 0 && t >= s.run.total;
      const kind = s.decided ? f.kind : "idle";
      const room = s.decided ? f.room : null;
      const phase = `${kind}|${room}|${done.join()}|${finished}`;
      if (phase !== sent) {
        sent = phase;
        s.onPhase?.({ kind, room, done, finished });
      }

      const W = cv2.width;
      const H = cv2.height;
      const k = W / STAGE_W;
      const m = PX_PER_M * k;
      const look = LIT[s.light];
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // 여기부터 미터로 그린다. 기울어진 바닥에 맞게 저절로 눌려 보인다.
      ctx.setTransform(m * right[0], -m * up[0], m * right[1], -m * up[1], W / 2 - m * cu, H / 2 + m * cv);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const aim = s.focus ?? room;
      if (aim !== glowRoom) {
        if (glow <= 0.02 || !glowRoom) glowRoom = aim;
        else glow = Math.max(0, glow - dt * 4);
      }
      const want = aim && aim === glowRoom ? 1 : 0;
      glow += (want - glow) * Math.min(1, dt * 5);
      const shine = (id: RoomId, alpha: number) => {
        ctx.fillStyle = `rgba(${look.accent},${alpha})`;
        ctx.beginPath();
        ROOM_FLOOR[id].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.fill();
      };
      if (glowRoom && glow > 0.01) shine(glowRoom, 0.17 * glow);
      weigh += ((s.weighing ? 1 : 0) - weigh) * Math.min(1, dt * (s.weighing ? 4.5 : 3.2));
      if (weigh > 0.01) {
        const best = Math.max(1, ...s.scores.map((r) => r.final));
        for (const r of s.scores) if (r.final > 0) shine(r.room_id, 0.34 * weigh * (r.final / best) ** 2);
      }

      ctx.strokeStyle = look.trail;
      ctx.lineWidth = 0.4;
      s.run.legs.forEach((leg, i) => {
        if (leg.kind === "clean" && i <= f.leg) strokePath(ctx, leg, i < f.leg ? leg.length : f.gone);
      });

      for (const c of s.run.crumbs) {
        const since = t - c.gone;
        const left = since <= 0 ? 1 : 1 - since / 0.28;
        if (left > 0) drawCrumb(ctx, c, left, look.crumb, look.print);
      }

      const leg = s.run.legs[f.leg];
      if (s.decided && leg && leg.kind === "travel") {
        ctx.fillStyle = `rgba(${look.accent},.9)`;
        ctx.globalAlpha = 1;
        for (let d = Math.ceil((f.gone + 0.32) / 0.2) * 0.2; d < leg.length; d += 0.2) {
          const { at } = pointAt(leg, d);
          ctx.beginPath();
          ctx.arc(at[0], at[1], 0.028, 0, TAU);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      const gap = ((f.heading - turn + Math.PI * 3) % TAU) - Math.PI;
      turn += gap * Math.min(1, dt * 14 * Math.max(1, s.speed));
      const sheet = sheets[SPRITE[s.light]];
      if (sheet.complete && sheet.naturalWidth) {
        const n = ((Math.round((turn / TAU) * 32) % 32) + 32) % 32;
        const [px, py] = project(f.at[0], f.at[1], 0.05);
        // 좁은 화면에서는 로봇이 점처럼 작아진다. 알아볼 만큼만 키운다.
        const grow = Math.max(1, Math.min(1.7, 640 / Math.max(css, 1)));
        const size = SPRITE_PX * k * grow;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(sheet, (n % 8) * SPRITE_PX, Math.floor(n / 8) * SPRITE_PX, SPRITE_PX, SPRITE_PX, px * k - size / 2, py * k - size / 2, size, size);
      }

      const moving = (s.clock ? true : s.playing && !finished) || Math.abs(gap) > 0.02 || Math.abs(want - glow) > 0.01 || aim !== glowRoom || s.weighing || weigh > 0.01;
      if (moving && visible) raf = requestAnimationFrame(draw);
      else last = 0;
    };
    wake.current = () => {
      if (!raf && visible) raf = requestAnimationFrame(draw);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(cv2);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      last = 0;
      wake.current();
    });
    io.observe(cv2);
    resize();
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  useEffect(() => wake.current(), [run, light, playing, speed, focus, decided, weighing]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="house-floor pointer-events-none absolute inset-0 h-full w-full"
      style={{ maskImage: "url(/house/floor.webp)", maskSize: "100% 100%", WebkitMaskImage: "url(/house/floor.webp)", WebkitMaskSize: "100% 100%" }}
    />
  );
}

/* ── 김 ──────────────────────────────────────────────────────── */

const STEAM_AT = { kitchen: project(5.66, 7.63, 1.0), bathroom: project(8.36, 0.95, 0.4) };

function Steam({ at }: { at: "kitchen" | "bathroom" }) {
  const [x, y] = STEAM_AT[at];
  return (
    <div aria-hidden className="pointer-events-none absolute" style={{ left: `${(x / STAGE_W) * 100}%`, top: `${(y / STAGE_H) * 100}%` }}>
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="house-steam" style={{ animationDelay: `${i * -0.9}s`, marginLeft: `${(i - 2) * 0.28}cqw` }} />
      ))}
    </div>
  );
}

/* ── 이름표 ──────────────────────────────────────────────────── */

const NONE: Signal[] = [];
let turns = 0;

function tagState(s: RoomScore, phase: StagePhase, first: RoomId | null) {
  if (skipped(s)) return "skip";
  if (s.mode === "delayed") return "later";
  if (phase.done.includes(s.room_id)) return "done";
  if (phase.room === s.room_id) return "now";
  if (!phase.room && !phase.done.length && s.room_id === first) return "now";
  return "wait";
}

/** 방 이름표. 판단이 서기 전에는 평소 점수를 보이다가, 서는 순간 지금 점수로 바뀐다. */
function Tags({ scores, phase, order, judged, still, columns, ranks }: { scores: RoomScore[]; phase: StagePhase; order: RoomId[]; judged: boolean; still: boolean; columns: boolean; ranks: boolean }) {
  const first = order[0] ?? null;
  const k = useRise(judged, still ? 0 : 500);
  const byRoom = new Map(scores.map((s) => [s.room_id, s]));
  return ROOM_IDS.map((id) => {
    const s = byRoom.get(id);
    if (!s) return null;
    const { at, side } = columns ? { at: columnTop(s), side: "top" } : ROOM_TAG[id];
    const st = !judged ? "wait" : columns ? (id === first ? "now" : "wait") : tagState(s, phase, first);
    const n = Math.round(s.base + (s.final - s.base) * k);
    return (
      <span key={id} className="house-tag" data-room={id} data-state={st} data-side={side} style={spotStyle(at)}>
        {ranks && order.includes(id) && <em>{order.indexOf(id) + 1}</em>}
        <b>{ROOM_LABEL[id]}</b>
        <i>{st === "done" ? "끝" : st === "skip" ? "쉼" : st === "later" ? (ranks ? "30분 뒤" : "나중에") : `${n < 0 ? `−${-n}` : n}${columns ? "" : "점"}`}</i>
      </span>
    );
  });
}

export function HouseStage({ scene, run, scores, playing, speed = 1, clock, onPhase, onRoom, selected = null, tags = true, sizes, priority = false, className = "", label, robot, close = null, signals = NONE, quiet = NONE, names = false, means = false, pace = 0, beat, decided, onBeat, columns = false, ranks = false, children }: Props) {
  const [phase, setPhase] = useState<StagePhase>({ kind: "idle", room: null, done: [], finished: false });
  // 집 그림은 크고 사람 조각은 작아서 조각이 먼저 온다. 집이 보일 때까지 그 위의 것을 숨기고 로봇도 세워 둔다.
  const [housed, setHoused] = useState(false);
  const relay = useRef(onPhase);
  relay.current = onPhase;
  const handle = useMemo(
    () => (p: StagePhase) => {
      setPhase(p);
      relay.current?.(p);
    },
    [],
  );
  const own = useBeat(run, housed, pace);
  const now = beat ?? own;
  const judged = decided ?? own >= BEAT.judged;
  const weighing = beat === undefined && !!pace && (own === BEAT.sent || own === BEAT.judged);
  const still = pace === 0;
  const tell = useRef(onBeat);
  tell.current = onBeat;
  useEffect(() => tell.current?.(now), [now]);
  const start = run.legs[0]?.pts[0] ?? NAV.home;
  // 새로 정할 때마다 줄을 새로 그린다. 그대로 두면 앞의 줄이 거꾸로 감긴다.
  const turn = useMemo(() => ++turns, [run]); // eslint-disable-line react-hooks/exhaustive-deps
  const aim = close ? project(close.at[0], close.at[1]) : null;
  const view = { cx: aim ? (aim[0] / STAGE_W) * 100 : 50, cy: aim ? (aim[1] / STAGE_H) * 100 : 50, z: close?.zoom ?? 1 };

  return (
    <div role="group" aria-label={label} className={`house-stage ${className}`} data-light={scene.light} data-housed={housed} style={{ "--cx": view.cx, "--cy": view.cy, "--z": view.z } as CSSProperties}>
      <div className="house-world">
        <Layers scene={scene} sizes={sizes} priority={priority} onHoused={() => setHoused(true)} />
        <Floor run={run} light={scene.light} playing={playing && housed && (beat !== undefined || own >= BEAT.go)} speed={speed} clock={clock} onPhase={handle} focus={selected} robot={robot} decided={judged} scores={scores} weighing={weighing} />
        {scene.steam && <Steam at={scene.steam} />}
        {onRoom && (
        <svg viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} className="absolute inset-0 h-full w-full">
          {ROOM_IDS.map((id) => (
            <polygon
              key={id} points={ROOM_POINTS[id]} role="button" tabIndex={0} aria-label={`${ROOM_LABEL[id]} 점수 보기`} aria-pressed={selected === id}
              className="house-room" onClick={() => onRoom(id)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                onRoom(id);
              }}
            />
          ))}
        </svg>
        )}
        <Columns scores={scores} on={columns} still={still} />
        {signals.length > 0 && <Wires key={turn} signals={signals} to={start} beat={now} still={still} />}
      </div>
      <SignalPins signals={signals} quiet={quiet} beat={now} names={names} means={means} view={view} />
      {children}
      {tags && <Tags scores={scores} phase={phase} order={run.order} judged={judged} still={still} columns={columns} ranks={ranks} />}
    </div>
  );
}
