"use client";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { STAGE_H, STAGE_W, project, type XY } from "@/lib/house/geo";
import type { Side, Signal } from "@/lib/house/signals";
import { Pin } from "./Pin";

/* ── 결정에 이르는 네 박자 ───────────────────────────────────── */

export const BEAT = { quiet: 0, seen: 1, sent: 2, judged: 3, go: 4 } as const;
const AT_MS = [350, 1250, 2050, 2900];

/**
 * 신호가 켜지고(1), 로봇에게 가고(2), 점수가 정해지고(3), 로봇이 떠난다(4).
 * key 가 바뀔 때마다 처음부터 센다. pace 가 0 이면 기다리지 않고 끝난 모습을 보인다.
 */
export function useBeat(key: unknown, on: boolean, pace: number): number {
  const [at, setAt] = useState<{ key: unknown; n: number }>({ key, n: BEAT.quiet });
  const still = pace === 0;
  // 도중에 빠르게를 눌러도 처음부터 다시 세지 않는다.
  const rate = useRef(pace);
  rate.current = pace;
  useEffect(() => {
    if (!on || still) return;
    setAt({ key, n: BEAT.quiet });
    const ids = AT_MS.map((ms, i) => window.setTimeout(() => setAt({ key, n: i + 1 }), ms * rate.current));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [key, on, still]);
  if (still) return BEAT.go;
  return at.key === key ? at.n : BEAT.quiet;
}

/** on 이 되는 순간 0 에서 1 로 오른다. 점수를 굴리고 기둥을 세울 때 쓴다. */
export function useRise(on: boolean, ms: number): number {
  const [k, setK] = useState(0);
  useEffect(() => {
    if (!on) return setK(0);
    if (ms === 0) return setK(1);
    let raf = 0;
    const from = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - from) / ms));
      setK(1 - (1 - p) ** 3);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [on, ms]);
  return k;
}

/* ── 기기에서 로봇까지 가는 줄 ───────────────────────────────── */

function wire([x0, y0]: XY, [x1, y1]: XY): string {
  // 바닥에 난 길과 헷갈리지 않게 위로 휘어 날아간다.
  const lift = 60 + Math.hypot(x1 - x0, y1 - y0) * 0.2;
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}Q${((x0 + x1) / 2).toFixed(1)} ${((y0 + y1) / 2 - lift).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}

export function Wires({ signals, to, beat, still }: { signals: Signal[]; to: XY; beat: number; still: boolean }) {
  const end = project(to[0], to[1], 0.12);
  return (
    <svg viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} className="sig-wires" data-beat={beat} data-still={still} aria-hidden>
      {signals.filter((s) => s.id !== "clock").map((s, i) => (
        <path key={s.id} d={wire(project(s.at[0], s.at[1], s.z), end)} pathLength={1} style={{ "--i": i } as CSSProperties} />
      ))}
      <circle cx={end[0]} cy={end[1]} r={70} />
    </svg>
  );
}

/* ── 쪽지 자리 잡기 ──────────────────────────────────────────── */

export type View = { cx: number; cy: number; z: number };
type Box = [left: number, top: number, right: number, bottom: number];
/** 펼친 쪽. dx 는 위나 아래에 펴면서 옆으로 민 거리(px). */
type Place = { side: Side; dx: number };

/** 그 기기에 맞는 쪽부터, 막히면 다음 쪽을 본다. */
const TRY: Record<Side, Side[]> = {
  right: ["right", "left", "top", "bottom"],
  left: ["left", "top", "right", "bottom"],
  top: ["top", "right", "left", "bottom"],
  bottom: ["bottom", "right", "left", "top"],
};
/** 점과 쪽지 사이(px). house.css 의 자리와 같다. */
const GAP = 16;
/** 이 폭보다 좁으면 쉬는 센서의 이름을 감추고 쪽지도 넷까지만 편다. house.css 의 @container 와 같다. */
const NARROW = 620;

function boxAt(side: Side, [x, y]: XY, w: number, h: number, dx = 0): Box {
  if (side === "right") return [x + GAP, y - h / 2, x + GAP + w, y + h / 2];
  if (side === "left") return [x - GAP - w, y - h / 2, x - GAP, y + h / 2];
  if (side === "top") return [x + dx - w / 2, y - GAP - h, x + dx + w / 2, y - GAP];
  return [x + dx - w / 2, y + GAP, x + dx + w / 2, y + GAP + h];
}

const meets = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const shared = (a: Box, b: Box) => (meets(a, b) ? (Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * (Math.min(a[3], b[3]) - Math.max(a[1], b[1])) : 0);

/**
 * 쪽지를 점의 어느 쪽에 펼지 정한다. 방 이름표나 먼저 놓은 쪽지, 시각과 단추(data-keep), 옆 칸(data-beside)과 겹치면 다른 쪽을 찾고,
 * 네 쪽이 다 막히면 점만 남긴다(null). 모델이 알아챈 신호는 접지 않고 가장 덜 가리는 쪽에 편다. 가까이 보는 동안에도 맞도록 자리는 그림 좌표에서 셈한다.
 */
function usePlaces(root: RefObject<HTMLElement | null>, signals: Signal[], quiet: Signal[], names: boolean, { cx, cy, z }: View) {
  const [places, setPlaces] = useState<Record<string, Place | null>>({});
  useLayoutEffect(() => {
    const stage = root.current?.closest<HTMLElement>(".house-stage");
    if (!stage || !signals.length) return;
    const place = () => {
      const home = stage.getBoundingClientRect();
      const narrow = home.width <= NARROW;
      // 상자 안에 놓인 집은 상자 끝에서, 아니면 화면 끝에서 멈춘다.
      const frame = stage.closest("[data-frame]")?.getBoundingClientRect();
      const min = (frame?.left ?? 0) + 4 - home.left;
      const max = (frame?.right ?? window.innerWidth) - 4 - home.left;
      const at = (s: Signal): XY => {
        const [x, y] = project(s.at[0], s.at[1], s.z);
        return [(0.5 + ((x / STAGE_W) * 100 - cx) * z * 0.01) * home.width, (0.5 + ((y / STAGE_H) * 100 - cy) * z * 0.01) * home.height];
      };
      const card = (id: string) => stage.querySelector<HTMLElement>(`[data-sig="${id}"]`);
      const boxOf = (el: Element): Box => {
        const r = el.getBoundingClientRect();
        return [r.left - home.left - 5, r.top - home.top - 2, r.right - home.left + 5, r.bottom - home.top + 2];
      };
      const beside = [...document.querySelectorAll("[data-beside]")].map(boxOf);
      const taken: Box[] = [...stage.querySelectorAll(".house-tag"), ...(stage.parentElement?.querySelectorAll("[data-keep]") ?? [])].map(boxOf).concat(beside);
      if (names && !narrow) {
        for (const s of quiet) {
          const el = card(s.id);
          if (el) taken.push(boxAt(s.side, at(s), el.offsetWidth, el.offsetHeight));
        }
      }
      const next: Record<string, Place | null> = {};
      let left = narrow ? 4 : 6;
      for (const s of signals) {
        const el = card(s.id);
        if (!el) continue;
        const w = Math.max(el.offsetWidth, el.querySelector("em")?.offsetWidth ?? 0);
        const dots = signals.filter((o) => o !== s).map((o): Box => {
          const [x, y] = at(o);
          return [x - 7, y - 7, x + 7, y + 7];
        });
        // 위나 아래에 펴다 옆 칸에 닿으면 닿는 만큼 민다. 점이 쪽지 밑을 벗어날 만큼은 밀지 않는다.
        const push = (side: Side) => {
          const b = boxAt(side, at(s), w, el.offsetHeight);
          const wall = side === "top" || side === "bottom" ? beside.find((t) => meets(b, t)) : undefined;
          if (!wall) return 0;
          const dx = wall[0] > at(s)[0] ? Math.floor(wall[0] - b[2]) : Math.ceil(wall[2] - b[0]);
          return Math.abs(dx) <= w / 2 - 14 ? dx : 0;
        };
        const free = (side: Side) => {
          const b = boxAt(side, at(s), w, el.offsetHeight, push(side));
          return b[0] >= min && b[2] <= max && ![...taken, ...dots].some((t) => meets(b, t));
        };
        const least = () => {
          const spots = TRY[s.side].map((side) => ({ side, b: boxAt(side, at(s), w, el.offsetHeight) })).filter(({ b }) => b[0] >= min && b[2] <= max);
          const hides = (b: Box) => [...taken, ...dots].reduce((sum, t) => sum + shared(b, t), 0);
          return spots.sort((p, q) => hides(p.b) - hides(q.b))[0]?.side;
        };
        const side = left > 0 ? (TRY[s.side].find(free) ?? (s.model ? least() : null) ?? null) : null;
        const dx = side ? push(side) : 0;
        next[s.id] = side && { side, dx };
        if (!side) continue;
        left -= 1;
        const [x0, y0, x1, y1] = boxAt(side, at(s), w, el.offsetHeight, dx);
        taken.push([x0 - 3, y0 - 3, x1 + 3, y1 + 3]);
      }
      const same = (a: Place | null | undefined, b: Place | null | undefined) => a === b || (!!a && !!b && a.side === b.side && a.dx === b.dx);
      setPlaces((was) => (signals.every((s) => same(was[s.id], next[s.id])) ? was : next));
    };
    place();
    const size = new ResizeObserver(place);
    size.observe(stage);
    let gone = false;
    // 글꼴이 늦게 오면 쪽지 폭이 달라진다.
    document.fonts.ready.then(() => !gone && place());
    return () => {
      gone = true;
      size.disconnect();
    };
  }, [root, signals, quiet, names, cx, cy, z]);
  return places;
}

/* ── 기기에 붙는 점과 읽은 값 ────────────────────────────────── */

/** quiet 는 켜져 있지만 이번 결정에는 쓰이지 않은 센서다. names 를 주면 이름도 적고, means 를 주면 신호마다 알아챈 상황을 잇는다. */
export function SignalPins({ signals, quiet, beat, names, means, view }: { signals: Signal[]; quiet: Signal[]; beat: number; names: boolean; means: boolean; view: View }) {
  const root = useRef<HTMLDivElement>(null);
  const places = usePlaces(root, signals, quiet, names, view);
  return (
    <div ref={root} className="contents">
      {quiet.filter((s) => names || !s.outside).map((s) => (
        <Pin key={s.id} at={s.at} z={s.z} className="sig">
          <span className="sig-quiet" data-sig={s.id} data-side={s.side} data-on={names} aria-hidden>{s.name}</span>
        </Pin>
      ))}
      {signals.map((s, i) => (
        <Pin key={s.id} at={s.at} z={s.z} className="sig">
          <span className="sig-card" data-sig={s.id} data-side={places[s.id]?.side ?? s.side} data-bare={places[s.id] === null} data-on={beat >= BEAT.seen} style={{ "--i": i, "--dx": `${places[s.id]?.dx ?? 0}px` } as CSSProperties} aria-hidden>
            <span>{s.name} <b>{s.text}</b></span>
            {means && (
              <em data-on={beat >= BEAT.judged}>
                {s.model && <i data-on={beat >= BEAT.sent}><span>{s.model} </span>모델</i>}
                <span>{s.means.join(", ")}</span>
              </em>
            )}
          </span>
        </Pin>
      ))}
    </div>
  );
}
