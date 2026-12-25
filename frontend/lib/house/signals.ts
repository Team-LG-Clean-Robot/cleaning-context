// 센서가 집 안 어디에 있고, 지금 로봇에게 무엇을 알리는지.
import { cluesOf, readSensors, roomsOf, type Situation } from "@/lib/situations";
import type { RoomId } from "@/lib/types";
import type { XY } from "./geo";

export type Side = "left" | "right" | "top" | "bottom";
type Spot = { at: XY; z: number; side: Side; /** 집 밖에서 오는 소식 */ outside?: boolean };

export type Signal = Spot & {
  id: string;
  name: string;
  text: string;
  /** 이 신호로 알아챈 상황의 이름 */
  means: string[];
  /** 규칙이 아니라 학습한 모델이 알아챈 것이면, 그 모델이 맞히는 것 */
  model?: string;
};

// 집 모형에서 그 기기가 서 있는 자리(m). 날씨와 일정은 집 밖에서 오는 소식이라 담 너머에 둔다.
const SPOT: Record<string, Spot> = {
  door_lock: { at: [5.86, 0.1], z: 0.62, side: "right" },
  induction: { at: [5.81, 7.52], z: 0.9, side: "right" },
  microwave: { at: [3.75, 7.45], z: 1.13, side: "left" },
  refrigerator: { at: [6.42, 6.62], z: 1.3, side: "right" },
  tv: { at: [0.4, 2.13], z: 1.0, side: "right" },
  bed_sensor: { at: [9.3, 6.07], z: 0.55, side: "bottom" },
  humidity_bath: { at: [10.4, 1.1], z: 0.95, side: "top" },
  weather_api: { at: [1.3, 8.7], z: 2.5, side: "right", outside: true },
  calendar: { at: [0.7, 8.7], z: 2.9, side: "top", outside: true },
  notice: { at: [5.87, 0.52], z: 0.5, side: "right" },
  air_conditioner: { at: [0.42, 3.94], z: 1.5, side: "right" },
  smart_speaker: { at: [0.4, 3.11], z: 0.62, side: "right" },
};

// 움직임은 사람이 있는 자리에서 잡힌다.
const MOTION: Record<RoomId, Spot> = {
  living: { at: [3.0, 1.95], z: 1.0, side: "left" },
  kitchen: { at: [5.45, 6.6], z: 0.7, side: "bottom" },
  bedroom: { at: [8.75, 5.75], z: 0.7, side: "bottom" },
  entrance: { at: [5.3, 1.2], z: 1.0, side: "left" },
  bathroom: { at: [9.3, 1.35], z: 0.9, side: "top" },
};

const spotOf = (id: string, s: Situation): Spot | undefined => (id === "motion_sensor" ? MOTION[s.user ?? "living"] : SPOT[id]);

/** 지금 점수를 바꾼 신호. 점수를 많이 바꾼 것부터 늘어놓는다. 시계는 로봇 안에 있어 여기 넣지 않는다. */
export function signalsOf(s: Situation): Signal[] {
  const out = new Map<string, Signal>();
  const weight = new Map<string, number>();
  for (const c of roomsOf(s).flatMap((r) => r.breakdown)) weight.set(c.source, Math.max(weight.get(c.source) ?? 0, Math.abs(c.delta)));
  for (const clue of cluesOf(s).sort((a, b) => (weight.get(b.id) ?? 0) - (weight.get(a.id) ?? 0))) {
    for (const r of clue.seen) {
      const spot = spotOf(r.id, s);
      if (!spot) continue;
      const had = out.get(r.id);
      if (had) had.means.push(clue.name);
      else out.set(r.id, { ...r, ...spot, means: [clue.name] });
    }
  }
  return [...out.values()];
}

/** 켜져 있지만 이번 결정에는 쓰이지 않은 센서. */
export function quietOf(s: Situation): Signal[] {
  const used = new Set(signalsOf(s).map((x) => x.id));
  return readSensors(s).flatMap((r) => {
    const spot = spotOf(r.id, s);
    return used.has(r.id) || !spot ? [] : [{ ...r, ...spot, means: [] }];
  });
}
