// 소개 첫 화면에서 번갈아 보여 주는 다섯 순간. 점수와 순서는 데모와 같은 계산에서 나온다.
import { findSituation, roomsOf, sceneOf, type Situation } from "@/lib/situations";

const PICK: { id: string; line: string; why: string }[] = [
  { id: "morning_quick_clean", line: "침실부터 청소합니다.", why: "집이 비어 사람이 있을 때 미뤄 둔 침실부터 합니다." },
  { id: "package_after_delivery", line: "현관부터 청소합니다.", why: "상자를 들이면서 현관에 흙과 먼지가 묻어왔습니다." },
  { id: "post_cooking", line: "주방부터 청소합니다.", why: "인덕션이 막 꺼졌습니다. 주방 바닥이 가장 더러울 때입니다." },
  { id: "rainy_return", line: "현관부터 청소합니다.", why: "젖은 신발로 막 들어와 현관이 가장 더럽습니다." },
  { id: "pre_sleep", line: "침실은 건너뜁니다.", why: "곧 잠들 시간이라 욕실부터 하고, 주방과 거실은 소리를 낮춥니다." },
];

export const MOMENTS = PICK.map((p) => {
  const s = findSituation(p.id) as Situation;
  return { ...p, name: s.name, time: s.time, rooms: roomsOf(s), scene: sceneOf(s) };
});
