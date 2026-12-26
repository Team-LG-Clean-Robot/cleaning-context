// 데모와 소개 페이지가 함께 쓰는 상황 목록과 화면에 쓰는 말.
// 점수는 여기 적지 않는다. 언제나 lib/scoring.ts 가 계산한다.
import STATIC_EVENTS from "./static-events.json";
import { scoreRooms } from "./scoring";
import { ROOM_IDS, ROOM_LABEL, type EventMeta, type RoomId, type RoomScore } from "./types";
import { cleanable, skipped } from "./house/run";
import { sceneFor, toMinutes, type Scene } from "./house/scene";

export type Situation = {
  id: string;
  name: string;
  time: string;
  sleep: string;
  user: RoomId | null;
  events: string[];
  /** 왜 그런 순서인지. 없으면 점수표로 만든다. */
  say?: string;
};

export const SLEEP_AT = "23:00";

/** 시각 순서로 늘어놓은 여덟 상황. */
export const SITUATIONS: Situation[] = [
  { id: "morning_quick_clean", name: "아침에 집을 나선 뒤", time: "08:00", sleep: SLEEP_AT, user: null, events: ["user_left"],
    say: "집이 비어 어느 방이든 돌 수 있습니다. 사람이 있을 때 미뤄 둔 침실부터 하고 주방, 현관, 거실, 욕실로 이어 갑니다." },
  { id: "package_after_delivery", name: "택배가 온 뒤", time: "15:20", sleep: "23:30", user: "living", events: ["package_delivery"],
    say: "상자를 들이면서 현관에 흙과 먼지가 묻어왔습니다. 거실은 사람이 쉬고 있어 30분 뒤에 갑니다." },
  { id: "guest_incoming", name: "두 시간 뒤 손님", time: "17:00", sleep: SLEEP_AT, user: null, events: ["guest_arriving_2h"],
    say: "일정에 손님이 있어 손님을 맞을 거실이 가장 급합니다. 주방과 현관, 욕실도 오시기 전에 마칩니다." },
  { id: "cooking_in_progress", name: "요리하는 중", time: "19:00", sleep: SLEEP_AT, user: "kitchen", events: ["cooking_active"],
    say: "주방에서는 사람이 불을 쓰고 있어 들어가지 않습니다. 그동안 거실과 현관, 욕실, 침실을 청소합니다." },
  { id: "post_cooking", name: "요리를 마친 뒤", time: "19:20", sleep: SLEEP_AT, user: "living", events: ["cooking_done"],
    say: "인덕션이 막 꺼졌습니다. 주방 바닥이 하루 가운데 가장 더러울 때입니다. 거실은 사람이 쉬고 있어 30분 뒤에 갑니다." },
  { id: "after_meal_cleanup", name: "식사를 마친 뒤", time: "19:45", sleep: "23:30", user: "living", events: ["meal_finished"],
    say: "냉장고와 조리기기를 쓴 뒤라 식사가 끝난 것으로 봅니다. 거실에도 부스러기가 떨어졌지만, 사람이 쉬고 있어 30분 뒤에 갑니다." },
  { id: "rainy_return", name: "비 오는 날 귀가", time: "21:00", sleep: SLEEP_AT, user: "living", events: ["rain", "user_returned", "pre_sleep_2h"],
    say: "젖은 신발로 막 들어와 현관이 가장 더럽습니다. 거실은 사람이 쉬고 있어 30분 뒤에 가고, 침실은 잘 시간이 다가와 건너뜁니다." },
  { id: "pre_sleep", name: "잠들기 직전", time: "22:50", sleep: SLEEP_AT, user: "bedroom", events: ["pre_sleep_30min"],
    say: "곧 잠들 시간이라 침실은 건너뜁니다. 이맘때 점수를 더 받는 욕실부터 하고, 주방과 거실은 소리를 낮춰 청소합니다." },
];

/** 하루를 이어 볼 때 지나가는 열 장면. */
export const DAY: Situation[] = [
  { id: "d0630", name: "자는 중", time: "06:30", sleep: SLEEP_AT, user: "bedroom", events: ["pre_sleep_30min"],
    say: "사람이 자고 있어 침실은 건너뜁니다. 이럴 때 점수를 더 받는 욕실부터 하고, 주방과 거실은 소리를 낮춰 청소합니다." },
  { id: "d0700", name: "일어남", time: "07:00", sleep: SLEEP_AT, user: "bedroom", events: [],
    say: "새로 더러워진 곳이 없어 평소에 가장 빨리 더러워지는 주방부터 합니다. 침실에는 아직 사람이 있습니다." },
  { id: "d0800", name: "집을 나섬", time: "08:00", sleep: SLEEP_AT, user: null, events: ["user_left"],
    say: "현관문이 밖에서 잠겼습니다. 집이 비어 사람이 있을 때 미뤄 둔 침실부터 합니다." },
  { id: "d1200", name: "택배 도착", time: "12:00", sleep: SLEEP_AT, user: null, events: ["user_left", "package_delivery"],
    say: "집이 빈 사이 택배가 왔습니다. 현관을 먼저 하고 침실과 거실로 이어 갑니다." },
  { id: "d1730", name: "집에 옴", time: "17:30", sleep: SLEEP_AT, user: "entrance", events: ["user_returned"],
    say: "막 들어와 현관이 더러워졌지만 아직 사람이 서 있어 30분 뒤에 갑니다. 그동안 주방부터 합니다." },
  { id: "d1800", name: "요리 시작", time: "18:00", sleep: SLEEP_AT, user: "kitchen", events: ["cooking_active"],
    say: "주방에서는 사람이 불을 쓰고 있어 들어가지 않습니다. 그동안 거실부터 청소합니다." },
  { id: "d1840", name: "요리 끝", time: "18:40", sleep: SLEEP_AT, user: "living", events: ["cooking_done"],
    say: "인덕션이 막 꺼졌습니다. 주방 바닥이 하루 가운데 가장 더러울 때입니다. 거실은 사람이 쉬고 있어 30분 뒤에 갑니다." },
  { id: "d2030", name: "비가 옴", time: "20:30", sleep: SLEEP_AT, user: "living", events: ["rain", "tv_watching"],
    say: "비가 내려 현관이 더러워지기 쉽습니다. 거실에서는 사람이 TV를 보고 있어 건너뜁니다." },
  { id: "d2200", name: "샤워", time: "22:00", sleep: SLEEP_AT, user: "bathroom", events: ["recent_shower", "pre_sleep_2h"],
    say: "욕실은 샤워 뒤라 치울 때가 됐지만 아직 사람이 있어 30분 뒤에 갑니다. 침실은 잘 시간이 다가와 건너뛰고, 주방부터 합니다." },
  { id: "d2230", name: "잘 준비", time: "22:30", sleep: SLEEP_AT, user: "bedroom", events: ["pre_sleep_30min"],
    say: "곧 잠들 시간이라 침실은 건너뜁니다. 이맘때 점수를 더 받는 욕실부터 하고, 주방과 거실은 소리를 낮춰 청소합니다." },
];

export const findSituation = (id: string | null): Situation | undefined => [...SITUATIONS, ...DAY].find((s) => s.id === id);

export const roomsOf = (s: Situation): RoomScore[] =>
  scoreRooms({ current_time: s.time, sleep_time: s.sleep, user_location: s.user, active_events: s.events });

export const sceneOf = (s: Situation): Scene => sceneFor(s);

/* ── 상황에 붙이는 말 ───────────────────────────────────────── */

const EVENT_META = new Map((STATIC_EVENTS as EventMeta[]).map((e) => [e.id, e]));
export const EVENT_IDS = [...EVENT_META.keys()];

/** 화면에 쓰는 상황 이름. */
export const EVENT_NAME: Record<string, string> = {
  user_returned: "막 들어옴",
  user_left: "집이 빔",
  package_delivery: "택배 도착",
  rain: "비",
  guest_arriving_2h: "두 시간 안에 손님",
  guest_visit_recent: "손님이 다녀감",
  cooking_active: "요리 중",
  cooking_done: "요리 끝",
  meal_prep: "식사 준비",
  meal_finished: "식사 끝",
  tv_watching: "TV 보는 중",
  recent_shower: "샤워 직후",
  pre_sleep_2h: "두 시간 안에 잠듦",
  pre_sleep_30min: "곧 잠듦",
};

const WAKE = 6 * 60 + 45;

/** 시계와 사람 자리로 정해지는 상황. 침대에 있을 때만 자는 중이거나 곧 잠드는 것으로 본다. */
export function withSleep(events: string[], time: number, sleep: number, user: RoomId | null): string[] {
  const rest = events.filter((e) => e !== "pre_sleep_2h" && e !== "pre_sleep_30min");
  if (!user) return rest;
  const left = sleep - time;
  if (user === "bedroom" && (left <= 30 || time < WAKE)) return [...rest, "pre_sleep_30min"];
  return left <= 120 ? [...rest, "pre_sleep_2h"] : rest;
}

export const deltaOf = (eventId: string, room: RoomId): number =>
  (EVENT_META.get(eventId)?.effects ?? []).filter((e) => e.room_id === room).reduce((s, e) => s + e.delta, 0);

/* ── 센서 ───────────────────────────────────────────────────── */

export type Reading = { id: string; name: string; text: string };

/**
 * 상황에 맞춘 센서 열두 개의 예시값. 서버의 추론 규칙(sensor_inference_rules.json)과 어긋나지 않게 골랐다.
 * 택배, 식사 끝, 손님이 다녀간 일은 서버에 규칙이 없어 그럴듯한 신호만 붙였다. 두 시간 안에 잠드는지는 시계만 보고,
 * 새벽에 자는 중인지는 시계와 침대를 본다(서버 규칙은 잠들 때만 다룬다).
 */
export function readSensors(s: Situation): Reading[] {
  const has = (id: string) => s.events.includes(id);
  const asleep = s.user === "bedroom" && has("pre_sleep_30min");
  const guestAt = () => {
    const m = (toMinutes(s.time) + 120) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  };
  return [
    { id: "door_lock", name: "현관문", text: has("user_returned") ? "밖에서 열림" : has("user_left") ? "밖에서 잠김" : "잠김" },
    // 센서는 움직임이 잡힌 방만 안다. 사람이 그 방에 있다는 것은 알아챈 상황(「거실에 사람」)에 적는다.
    { id: "motion_sensor", name: "움직임", text: s.user && !asleep ? ROOM_LABEL[s.user] : "없음" },
    { id: "induction", name: "인덕션", text: has("cooking_active") ? "1,800W로 6분째 켜짐" : has("cooking_done") ? "방금 꺼짐" : has("meal_finished") ? "40분 전에 꺼짐" : "꺼짐" },
    { id: "microwave", name: "전자레인지", text: has("cooking_active") ? "3분째 켜짐" : "꺼짐" },
    { id: "refrigerator", name: "냉장고", text: has("meal_prep") ? "한 시간에 6번 열림" : has("meal_finished") ? "한 시간에 3번 열림" : asleep ? "닫힘" : "한 시간에 1번 열림" },
    { id: "tv", name: "TV", text: has("tv_watching") ? "45분째 켜짐" : "꺼짐" },
    { id: "bed_sensor", name: "침대", text: asleep ? "사람이 누움" : s.user === "bedroom" ? "사람이 앉음" : "비어 있음" },
    { id: "humidity_bath", name: "욕실 습도", text: has("recent_shower") ? "85%로 급히 오름" : "48%" },
    { id: "weather_api", name: "날씨", text: has("rain") ? "비, 시간당 3mm" : "맑음" },
    { id: "calendar", name: "일정", text: has("guest_arriving_2h") ? `${guestAt()} 손님` : has("guest_visit_recent") ? "손님 일정 끝남" : "없음" },
    { id: "air_conditioner", name: "에어컨", text: s.user ? "24도로 켜짐" : "꺼짐" },
    { id: "smart_speaker", name: "스피커", text: "부르는 말 없음" },
  ];
}

/** 어떤 신호를 보고 그 상황을 알아채는지. clock 은 시계, notice 는 배송 알림. */
const EVIDENCE: Record<string, string[]> = {
  user_returned: ["door_lock"],
  user_left: ["door_lock"],
  package_delivery: ["notice"],
  rain: ["weather_api"],
  guest_arriving_2h: ["calendar"],
  guest_visit_recent: ["calendar"],
  cooking_active: ["induction", "microwave"],
  cooking_done: ["induction"],
  meal_prep: ["refrigerator"],
  meal_finished: ["induction", "refrigerator"],
  tv_watching: ["tv"],
  recent_shower: ["humidity_bath"],
  pre_sleep_2h: ["clock"],
  pre_sleep_30min: ["bed_sensor", "clock"],
};

const untilSleep = (s: Situation) => (toMinutes(s.sleep) - toMinutes(s.time) + 1440) % 1440;

/** 이 상황에서 이벤트를 부르는 이름. 새벽에 걸린 「곧 잠듦」은 이미 자고 있는 것이다. */
export const nameOf = (event: string, s: Situation) => (event === "pre_sleep_30min" && untilSleep(s) > 240 ? "자는 중" : (EVENT_NAME[event] ?? event));

export function evidenceFor(event: string, s: Situation): Reading[] {
  const all = new Map(readSensors(s).map((r) => [r.id, r]));
  return (EVIDENCE[event] ?? []).flatMap((id): Reading[] => {
    if (id === "clock") {
      const left = untilSleep(s);
      const text = left === 0 ? "잠드는 시각" : left > 240 ? `${s.time}, 일어나기 전` : left >= 60 ? `잠드는 시각까지 ${Math.floor(left / 60)}시간${left % 60 ? ` ${left % 60}분` : ""}` : `잠드는 시각까지 ${left}분`;
      return [{ id, name: "시계", text }];
    }
    if (id === "notice") return [{ id, name: "배송 알림", text: "도착" }];
    const r = all.get(id);
    return r ? [r] : [];
  });
}

/** 로봇이 알아챈 것 하나와 그 근거가 된 신호. id 는 점수표의 출처 이름과 같다. */
export type Clue = { id: string; name: string; seen: Reading[] };

/** 이 상황에서 점수를 바꾸는 것들. 점수표와 집 위에 뜨는 신호가 함께 쓴다. */
export function cluesOf(s: Situation): Clue[] {
  const out: Clue[] = s.events
    .filter((e) => ROOM_IDS.some((id) => deltaOf(e, id) !== 0))
    .map((e) => ({ id: e, name: nameOf(e, s), seen: evidenceFor(e, s) }));
  if (s.user) {
    const by = s.user === "bedroom" && s.events.includes("pre_sleep_30min") ? "bed_sensor" : "motion_sensor";
    out.push({ id: "user_occupancy", name: `${ROOM_LABEL[s.user]}에 사람`, seen: readSensors(s).filter((r) => r.id === by) });
  }
  return out;
}

/* ── 점수표를 말로 ──────────────────────────────────────────── */

const hasFinal = (w: string) => (w.charCodeAt(w.length - 1) - 0xac00) % 28 > 0;
export const topic = (w: string) => `${w}${hasFinal(w) ? "은" : "는"}`;

/** 화면 맨 앞에 크게 쓰는 결정 한 줄. */
export function verdict(rooms: RoomScore[]): string {
  const first = rooms.find(cleanable);
  return first ? `${ROOM_LABEL[first.room_id]}부터 청소` : "지금 갈 방 없음";
}

const WHY_UP: Record<string, string> = {
  rain: "비가 옵니다",
  user_returned: "막 들어왔습니다",
  cooking_done: "요리가 막 끝났습니다",
  guest_arriving_2h: "두 시간 안에 손님이 옵니다",
  guest_visit_recent: "손님이 다녀갔습니다",
  cooking_active: "요리하는 중입니다",
  recent_shower: "샤워를 막 마쳤습니다",
  user_left: "집이 비었습니다",
  meal_prep: "식사를 준비하고 있습니다",
  package_delivery: "택배가 왔습니다",
  meal_finished: "식사가 끝났습니다",
  pre_sleep_30min: "곧 잠들 시간입니다",
  pre_sleep_2h: "두 시간 안에 잠듭니다",
  tv_watching: "TV를 보고 있습니다",
};

/** 직접 바꾼 상황의 까닭. 정해 둔 문장이 없으니 점수표에서 근거를 골라 잇는다. */
export function reasonFromScores(s: Situation, rooms: RoomScore[]): string {
  const name = (r: RoomScore) => ROOM_LABEL[r.room_id];
  const names = (list: RoomScore[]) => list.map(name).join(", ");
  const push = (r: RoomScore) => r.breakdown.filter((c) => c.source !== "base" && c.delta > 0).sort((a, b) => b.delta - a.delta)[0];
  const why = (r: RoomScore) => {
    const c = push(r);
    if (!c) return "";
    return `${c.source === "pre_sleep_30min" && nameOf(c.source, s) !== EVENT_NAME[c.source] ? "사람이 자고 있습니다" : (WHY_UP[c.source] ?? c.label_ko)}. `;
  };
  const out: string[] = [];
  const first = rooms.find(cleanable);
  const later = rooms.find((r) => r.mode === "delayed");
  // 사람이 있어 미뤘을 뿐 점수는 더 높은 방이 있으면, 그 방 이야기부터 해야 숫자와 말이 맞는다.
  const urgent = first && later && later.final > first.final;
  if (urgent) out.push(`${why(later)}${name(later)} 점수가 가장 높지만 사람이 있어 30분 뒤에 갑니다. 그동안 ${name(first)}부터 합니다.`);
  else if (first) {
    // 5점쯤 더 받았어도 평소 점수로 이미 앞서 있으면 그것을 까닭으로 대지 않는다.
    const lead = push(first);
    if (lead && (lead.delta > 5 || rooms.some((r) => r !== first && r.final > first.base))) out.push(`${why(first)}그래서 ${name(first)} 점수가 가장 높습니다.`);
    else if (rooms.some(push)) out.push(`평소 점수만으로도 ${name(first)} 점수가 가장 높습니다.`);
    else out.push(`새로 더러워진 곳이 없어 평소 점수가 ${rooms.some((r) => r.base > first.base) ? "높은" : "가장 높은"} ${name(first)}부터 합니다.`);
  }
  if (later && !urgent) out.push(`${topic(name(later))} 사람이 있어 30분 뒤에 갑니다.`);
  const skip = rooms.filter(skipped);
  if (skip.length) out.push(`${topic(names(skip))} 점수가 0점 이하라 건너뜁니다.`);
  const quiet = rooms.filter((r) => r.mode === "quiet");
  if (quiet.length) out.push(`${names(quiet)}에서는 소리를 낮춥니다.`);
  return out.join(" ");
}
