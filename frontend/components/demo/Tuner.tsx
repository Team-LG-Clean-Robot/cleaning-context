"use client";
import { toMinutes } from "@/lib/house/scene";
import { EVENT_NAME, withSleep, type Situation } from "@/lib/situations";
import { ROOM_LABEL, type RoomId } from "@/lib/types";

const PEOPLE: (RoomId | null)[] = ["living", "kitchen", "bedroom", "bathroom", "entrance", null];
const TOGGLES = [
  "user_returned", "package_delivery", "rain", "cooking_active", "cooking_done", "meal_finished",
  "guest_arriving_2h", "guest_visit_recent", "tv_watching", "recent_shower",
];
// 집에 사람이 있어야 일어나는 일
const AT_HOME = new Set(["user_returned", "cooking_active", "tv_watching"]);
// 함께 일어날 수 없는 일
const EITHER: Record<string, string> = { cooking_active: "cooking_done", cooking_done: "cooking_active" };
const FROM = 6 * 60;
const TO = 23 * 60;

const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export function Tuner({ sit, onChange }: { sit: Situation; onChange: (c: Partial<Situation>) => void }) {
  const now = toMinutes(sit.time);
  const away = sit.user === null;
  const move = (user: RoomId | null) => {
    const rest = sit.events.filter((e) => e !== "user_left" && (user || !AT_HOME.has(e)));
    onChange({ user, events: withSleep(user ? rest : [...rest, "user_left"], now, toMinutes(sit.sleep), user) });
  };
  return (
    <div className="tuner">
      <label className="tune-time">
        <span>시각</span>
        <output>{sit.time}</output>
        <input
          type="range" min={FROM} max={TO} step={10} value={now} aria-valuetext={sit.time}
          onChange={(e) => {
            const m = Number(e.target.value);
            onChange({ time: clock(m), events: withSleep(sit.events, m, toMinutes(sit.sleep), sit.user) });
          }}
        />
        <small>잠드는 시각은 {sit.sleep}로 둡니다.</small>
      </label>
      <fieldset>
        <legend>사람이 있는 곳</legend>
        <div className="chips">
          {PEOPLE.map((p) => (
            <label key={p ?? "away"}>
              <input
                type="radio" name="user" checked={p ? p === sit.user : sit.events.includes("user_left")}
                onChange={() => move(p)}
              />
              <span>{p ? ROOM_LABEL[p] : "집에 없음"}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>방금 있었던 일</legend>
        <div className="chips">
          {TOGGLES.map((id) => {
            const on = sit.events.includes(id);
            const off = away && AT_HOME.has(id);
            return (
              <label key={id} data-off={off}>
                <input
                  type="checkbox" checked={on} disabled={off}
                  onChange={() => onChange({ events: on ? sit.events.filter((e) => e !== id) : [...sit.events.filter((e) => e !== EITHER[id]), id] })}
                />
                <span>{EVENT_NAME[id]}</span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
