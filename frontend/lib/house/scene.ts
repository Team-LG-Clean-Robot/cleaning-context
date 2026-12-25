// 시각과 상황이 집의 모습에 어떻게 나타나는지 정한다.
import type { RoomId } from "@/lib/types";
import type { LightState, PersonSpot, PropId } from "./geo";

export const toMinutes = (hhmm: string): number => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export type Scene = {
  light: LightState;
  person: PersonSpot | null;
  props: PropId[];
  rain: boolean;
  /** 김이 오르는 자리 */
  steam: "kitchen" | "bathroom" | null;
};

export function sceneFor(input: { time: string; user: RoomId | null; events: string[] }): Scene {
  const m = toMinutes(input.time);
  const has = (id: string) => input.events.includes(id);
  const asleep = input.user === "bedroom" && has("pre_sleep_30min");

  let light: LightState;
  if (asleep || m < 5 * 60 + 30) light = "late";
  else if (m < 9 * 60) light = "morning";
  else if (m < 17 * 60 + 20) light = "day";
  else if (m < 20 * 60) light = "evening";
  else light = "night";

  const props: PropId[] = [];
  if (has("tv_watching")) props.push("tv");
  if (has("guest_arriving_2h") || has("guest_visit_recent")) props.push("guest");
  else if (has("meal_finished")) props.push("dishes");
  if (has("cooking_active") || has("cooking_done") || has("meal_prep")) props.push("cook");
  // 집에 아무도 없으면 상자는 문밖 발판에 그대로 있다
  if (has("package_delivery")) props.push(input.user ? "package" : "package_out");
  if (has("rain") && has("user_returned")) props.push("umbrella");
  if (has("recent_shower")) props.push("shower");

  const person: PersonSpot | null = input.user === "bedroom" ? (asleep ? "bedroom" : "bedroom_up") : input.user;
  return {
    light,
    person,
    props,
    rain: has("rain"),
    steam: has("cooking_active") ? "kitchen" : has("recent_shower") ? "bathroom" : null,
  };
}
