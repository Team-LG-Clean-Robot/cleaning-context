// 집 모형의 좌표. 집 안은 미터(x 동쪽, y 북쪽, z 위), 그림은 가로 2000 세로 1600.
import type { RoomId } from "@/lib/types";
import raw from "./house-data.json";

export type XY = readonly [number, number];
export type LightState = "morning" | "day" | "evening" | "night" | "late";
export type PersonSpot = "living" | "kitchen" | "bedroom" | "bedroom_up" | "entrance" | "bathroom";
export type PropId = "cook" | "dishes" | "package" | "package_out" | "umbrella" | "guest" | "shower" | "tv";
export type PartId = PersonSpot | PropId;

export const STAGE_W = raw.geo.w;
export const STAGE_H = raw.geo.h;

const { right, up, cu, cv, span } = raw.geo;
/** 1미터가 그림에서 몇 px 인지. */
export const PX_PER_M = STAGE_W / span;

/** 집 안의 한 점이 그림 어디에 보이는지. */
export function project(x: number, y: number, z = 0): XY {
  const u = x * right[0] + y * right[1] + z * right[2] - cu;
  const v = x * up[0] + y * up[1] + z * up[2] - cv;
  return [STAGE_W / 2 + u * PX_PER_M, STAGE_H / 2 - v * PX_PER_M];
}

export const ROOM_FLOOR = raw.nav.rooms as unknown as Record<RoomId, XY[]>;

/** 방 바닥의 윤곽을 그림 좌표로 옮긴 svg points. */
export const ROOM_POINTS = Object.fromEntries(
  Object.entries(ROOM_FLOOR).map(([id, poly]) => [
    id,
    poly.map(([x, y]) => project(x, y).map((n) => n.toFixed(1)).join(",")).join(" "),
  ]),
) as Record<RoomId, string>;

/** 이름표 자리 — 집 둘레에 두어 방 안을 가리지 않는다. */
export const ROOM_TAG: Record<RoomId, { at: XY; side: "top" | "bottom" }> = {
  kitchen: { at: project(4.75, 8.09, 2.45), side: "top" },
  bedroom: { at: project(9.25, 8.09, 2.45), side: "top" },
  living: { at: project(2.35, -0.16, -0.3), side: "bottom" },
  entrance: { at: project(5.58, -0.66, -0.3), side: "bottom" },
  bathroom: { at: project(10.1, -0.16, -0.3), side: "bottom" },
};

type Rect = [number, number, number, number];
const PARTS = raw.parts as unknown as Record<PartId, Partial<Record<LightState, Rect>>>;

/** 사람과 물건 조각이 놓일 자리(그림에 대한 %). */
export function partBox(id: PartId, light: LightState) {
  const r = PARTS[id]?.[light];
  if (!r) return null;
  const [x, y, w, h] = r;
  return {
    left: `${(x / STAGE_W) * 100}%`,
    top: `${(y / STAGE_H) * 100}%`,
    width: `${(w / STAGE_W) * 100}%`,
    height: `${(h / STAGE_H) * 100}%`,
  };
}

export const NAV = raw.nav as unknown as {
  home: XY;
  clean: Record<RoomId, XY[]>;
  grid: { x0: number; y0: number; step: number; w: number; h: number; bits: string };
};
