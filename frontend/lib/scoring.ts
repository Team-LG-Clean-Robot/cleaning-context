// 청소 우선순위 계산. backend/app/services/scoring.py 를 그대로 옮긴 것이다.
// 직접 고른 상황은 이 함수로 브라우저에서 바로 계산한다(서버를 깨우지 않는다).
// 규칙을 바꿀 때는 서버 쪽을 먼저 고치고 여기를 맞춘 뒤 scripts/check-scoring.py 로 견준다.
import STATIC_EVENTS from "./static-events.json";
import { ROOM_IDS } from "./types";
import type { Axis, CustomRequest, EventMeta, Mode, RoomId, RoomScore, ScoreContribution } from "./types";

const EVENTS = new Map((STATIC_EVENTS as EventMeta[]).map((e) => [e.id, e]));

export const ROOM_BASE: Record<RoomId, { base: number; noise: number }> = {
  entrance: { base: 22, noise: 2 },
  living: { base: 20, noise: 5 },
  kitchen: { base: 28, noise: 4 },
  bedroom: { base: 12, noise: 9 },
  bathroom: { base: 18, noise: 3 },
};

export const MODIFIERS = { occupancy: -20, noiseSleep: -10, noiseSleepFrom: 7, excludeBelow: 0, delayMinutes: 30, quietFrom: 4 } as const;

const TIMING = new Set(["pre_sleep_30min", "pre_sleep_2h", "guest_arriving_2h", "guest_visit_recent"]);
const axisOf = (id: string): Axis => (TIMING.has(id) ? "opportunity" : "need");

export function scoreRooms(req: CustomRequest): RoomScore[] {
  const events = req.active_events.map((id) => EVENTS.get(id)).filter((e): e is EventMeta => !!e);
  const sleeping = events.some((e) => e.id === "pre_sleep_30min");
  const gaps = new Set(req.gap_rooms ?? []);

  const rooms = ROOM_IDS.map((id): RoomScore => {
    const { base, noise } = ROOM_BASE[id];
    const breakdown: ScoreContribution[] = [{ source: "base", label_ko: "기본 점수", delta: base, axis: "need" }];
    for (const e of events) {
      for (const f of e.effects) {
        if (f.room_id === id || (f.room_id === "*" && gaps.has(id))) {
          breakdown.push({ source: e.id, label_ko: e.name_ko, delta: f.delta, axis: axisOf(e.id) });
        }
      }
    }
    if (req.user_location === id) {
      breakdown.push({ source: "user_occupancy", label_ko: "사용자 머무름", delta: MODIFIERS.occupancy, axis: "opportunity" });
    }
    if (sleeping && noise >= MODIFIERS.noiseSleepFrom) {
      breakdown.push({ source: "noise_sleep_extra", label_ko: "취침 전 소음에 민감", delta: MODIFIERS.noiseSleep, axis: "opportunity" });
    }

    const final = breakdown.reduce((sum, c) => sum + c.delta, 0);
    let mode: Mode = "normal";
    let reason: string | null = null;
    if (final < MODIFIERS.excludeBelow) {
      const worst = breakdown.reduce((a, b) => (b.delta < a.delta ? b : a));
      mode = "excluded";
      reason = `${worst.label_ko} (${worst.delta})`;
    } else if (req.user_location === id && final > 0) {
      mode = "delayed";
      reason = `${MODIFIERS.delayMinutes}분 후 재시도`;
    } else if (sleeping && noise >= MODIFIERS.quietFrom && final > 0) {
      mode = "quiet";
      reason = "취침이 가까워 저소음 모드";
    }
    return { room_id: id, base, breakdown, final, mode, exclusion_reason: reason };
  });
  // Array.prototype.sort 는 순서를 지키는 정렬이라 점수가 같으면 서버와 같은 순서가 된다.
  return rooms.sort((a, b) => b.final - a.final);
}
