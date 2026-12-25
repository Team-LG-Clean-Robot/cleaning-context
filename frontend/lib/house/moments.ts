// 소개 첫 화면에서 번갈아 보여 주는 다섯 순간. 바로 아래 「하루」의 열 칸에서 골라 시각과 점수가 서로 맞는다.
import { findSituation, roomsOf, sceneOf, verdict, type Situation } from "@/lib/situations";
import { cleanable } from "./run";
import { quietOf, signalsOf } from "./signals";

const PICK = ["d0800", "d1200", "d1840", "d2030", "d2230"];

export const MOMENTS = PICK.map((id) => {
  const s = findSituation(id) as Situation;
  const rooms = roomsOf(s);
  return {
    id, name: s.name, time: s.time, rooms, scene: sceneOf(s), signals: signalsOf(s), quiet: quietOf(s),
    line: verdict(rooms), best: rooms.find(cleanable)?.final ?? 0,
  };
});
