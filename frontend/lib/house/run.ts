// 점수표 하나를 로봇의 움직임으로 바꾼다. 시각 t 를 주면 언제나 같은 자리를 돌려주므로
// 멈추기, 되감기, 빨리 감기, 스크롤에 맞추기가 모두 같은 계산으로 된다.
import type { RoomId, RoomScore } from "@/lib/types";
import { NAV, type XY } from "./geo";
import { canStand, route } from "./route";

export type Leg = {
  kind: "travel" | "clean" | "home";
  room: RoomId | null;
  quiet: boolean;
  pts: XY[];
  /** 각 점까지의 누적 거리(m) */
  cum: number[];
  length: number;
  start: number;
  end: number;
};

export type Crumb = {
  room: RoomId;
  at: XY;
  /** 로봇이 이 자리를 지나는 시각(초). 청소하지 않는 방이면 Infinity */
  gone: number;
  size: number;
  tone: number;
  spin: number;
  kind: "crumb" | "print";
};

export type Run = { legs: Leg[]; total: number; order: RoomId[]; crumbs: Crumb[] };

export type Frame = {
  at: XY;
  heading: number;
  leg: number;
  kind: Leg["kind"] | "idle";
  room: RoomId | null;
  /** 이 구간에서 간 거리(m) */
  gone: number;
};

const SPEED = { travel: 2.5, clean: 2.3, quiet: 1.5, home: 2.5 };
const PAUSE = 0.35;

export const cleanable = (r: RoomScore) => r.mode !== "excluded" && r.mode !== "delayed" && r.final > 0;
/** 이번에는 가지 않는 방. 점수가 딱 0점인 방도 가지 않는다. */
export const skipped = (r: RoomScore) => r.mode !== "delayed" && !cleanable(r);

export function cleaningOrder(rooms: RoomScore[]): RoomScore[] {
  return rooms.filter(cleanable).sort((a, b) => b.final - a.final);
}

function measure(pts: XY[]): number[] {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  return cum;
}

function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

const SEED: Record<RoomId, number> = { entrance: 11, living: 23, kitchen: 37, bedroom: 41, bathroom: 53 };

// 비 오는 날 현관문으로 들어온 사람의 발자국
const FOOTPRINTS: XY[] = [
  [5.46, 0.48], [5.62, 0.72], [5.4, 0.98], [5.58, 1.26], [5.36, 1.52], [5.5, 1.82], [5.26, 2.08], [5.42, 2.36], [5.16, 2.62], [5.3, 2.9],
];

export function pointAt(leg: Pick<Leg, "pts" | "cum">, d: number): { at: XY; heading: number } {
  const { pts, cum } = leg;
  let i = 1;
  while (i < cum.length - 1 && cum[i] < d) i++;
  const a = pts[i - 1];
  const b = pts[i] ?? a;
  const seg = (cum[i] ?? 0) - cum[i - 1];
  const t = seg > 0 ? Math.min(1, Math.max(0, (d - cum[i - 1]) / seg)) : 0;
  return {
    at: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t],
    heading: Math.atan2(b[1] - a[1], b[0] - a[0]),
  };
}

function scatter(rooms: RoomScore[], legs: Leg[], wetPrints: boolean): Crumb[] {
  const out: Crumb[] = [];
  const passed = (room: RoomId, p: XY): number => {
    for (const leg of legs) {
      if (leg.kind !== "clean" || leg.room !== room) continue;
      const n = Math.ceil(leg.length / 0.06);
      for (let i = 0; i <= n; i++) {
        const d = (leg.length * i) / n;
        const q = pointAt(leg, d).at;
        if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.24) return leg.start + (d / leg.length) * (leg.end - leg.start);
      }
    }
    return Infinity;
  };
  for (const r of rooms) {
    // 더러움을 말하는 점수만 센다. 사람이 머문다거나 곧 잔다는 이유로 먼지가 줄지는 않는다.
    const dirt = r.breakdown.reduce((s, c) => s + (c.axis === "opportunity" ? 0 : Math.max(0, c.delta)), 0);
    const count = Math.round(Math.min(44, 4 + dirt * 0.62));
    const path = { pts: NAV.clean[r.room_id], cum: measure(NAV.clean[r.room_id]) };
    const len = path.cum[path.cum.length - 1];
    const rand = rng(SEED[r.room_id] * 7919);
    for (let i = 0, tries = 0; i < count && tries < count * 6; tries++) {
      const q = pointAt(path, rand() * len).at;
      const a = rand() * Math.PI * 2;
      const d = rand() * 0.19;
      const at: XY = [q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d];
      if (!canStand(at)) continue;
      out.push({
        room: r.room_id, at, gone: passed(r.room_id, at),
        size: 0.55 + rand() * 0.9, tone: rand(), spin: rand() * Math.PI, kind: "crumb",
      });
      i++;
    }
    if (r.room_id === "entrance" && wetPrints) {
      FOOTPRINTS.forEach((at, i) =>
        out.push({ room: "entrance", at, gone: passed("entrance", at), size: 1, tone: i % 2, spin: Math.PI / 2 + 0.12, kind: "print" }),
      );
    }
  }
  return out;
}

/** 점수표대로 도는 순서와 길. from 을 주면 로봇이 지금 있는 자리에서 떠난다. */
export function buildRun(rooms: RoomScore[], from: XY = NAV.home): Run {
  const order = cleaningOrder(rooms);
  const legs: Leg[] = [];
  let pos = from;
  let t = 0;
  const add = (kind: Leg["kind"], room: RoomId | null, quiet: boolean, pts: XY[]) => {
    const cum = measure(pts);
    const length = cum[cum.length - 1];
    const speed = kind === "clean" ? (quiet ? SPEED.quiet : SPEED.clean) : SPEED[kind];
    const end = t + Math.max(0.01, length / speed);
    legs.push({ kind, room, quiet, pts, cum, length, start: t, end });
    t = end + (kind === "clean" ? PAUSE : 0);
    pos = pts[pts.length - 1];
  };
  for (const r of order) {
    const path = NAV.clean[r.room_id];
    add("travel", r.room_id, r.mode === "quiet", route(pos, path[0]));
    add("clean", r.room_id, r.mode === "quiet", path);
  }
  if (order.length) add("home", null, false, route(pos, NAV.home));
  const wet = rooms.some((r) => r.room_id === "entrance" && ["rain", "user_returned"].every((id) => r.breakdown.some((c) => c.source === id)));
  return { legs, total: t, order: order.map((r) => r.room_id), crumbs: scatter(rooms, legs, wet) };
}

export function frameAt(run: Run, t: number, rest: XY = NAV.home): Frame {
  const { legs } = run;
  if (!legs.length) return { at: rest, heading: Math.PI, leg: -1, kind: "idle", room: null, gone: 0 };
  let i = 0;
  while (i < legs.length - 1 && t >= legs[i + 1].start) i++;
  const leg = legs[i];
  const p = Math.min(1, Math.max(0, (t - leg.start) / (leg.end - leg.start)));
  const { at, heading } = pointAt(leg, p * leg.length);
  const finished = i === legs.length - 1 && p >= 1;
  return { at, heading: finished ? Math.PI : heading, leg: i, kind: finished ? "idle" : leg.kind, room: finished ? null : leg.room, gone: p * leg.length };
}

/** t 시점까지 청소를 마친 방들. */
export const doneRooms = (run: Run, t: number): RoomId[] =>
  run.legs.filter((l) => l.kind === "clean" && l.end <= t).map((l) => l.room as RoomId);
