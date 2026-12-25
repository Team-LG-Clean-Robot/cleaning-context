"use client";
// 방마다 매긴 점수를 바닥에서 솟는 기둥으로 견준다. 아래는 평소 점수, 그 위는 지금 상황이 더한 점수다.
import { STAGE_H, STAGE_W, project, type XY } from "@/lib/house/geo";
import type { RoomId, RoomScore } from "@/lib/types";
import { useRise } from "./Signals";

const HALF = 0.42;
/** 1점의 높이(m) */
const TALL = 0.056;

const STAND: Record<RoomId, XY> = {
  entrance: [5.45, 1.75],
  living: [2.1, 1.82],
  kitchen: [3.95, 5.75],
  bedroom: [9.05, 4.25],
  bathroom: [9.1, 1.0],
};

const pts = (list: [number, number, number][]) => list.map((p) => project(...p).map((n) => n.toFixed(1)).join(",")).join(" ");

const raised = (r: RoomScore) => r.breakdown.reduce((s, c) => s + Math.max(0, c.delta), 0);

/** 기둥 꼭대기의 가장 위쪽 모서리. 이름표를 여기에 올린다. 깎인 몫도 점선으로 남으니 그 위에 둔다. */
export const columnTop = (r: RoomScore): XY => {
  const [x, y] = STAND[r.room_id];
  const z = raised(r) * TALL;
  return [project(x, y, z)[0], Math.min(project(x - HALF, y + HALF, z)[1], project(x + HALF, y + HALF, z)[1])];
};

/** 기둥 오른쪽 옆. 셈을 적는 자리다. */
export const besideColumn = (r: RoomScore) => ({ at: [STAND[r.room_id][0] + HALF, STAND[r.room_id][1] - HALF] as XY, z: (raised(r) * TALL) / 2 });

function Block({ at: [x, y], from, to, kind }: { at: XY; from: number; to: number; kind: string }) {
  const [x0, x1, y0, y1] = [x - HALF, x + HALF, y - HALF, y + HALF];
  const [a, b] = [from * TALL, to * TALL];
  return (
    <g className="col" data-kind={kind}>
      <polygon className="col-west" points={pts([[x0, y0, a], [x0, y1, a], [x0, y1, b], [x0, y0, b]])} />
      <polygon className="col-south" points={pts([[x0, y0, a], [x1, y0, a], [x1, y0, b], [x0, y0, b]])} />
      <polygon className="col-top" points={pts([[x0, y0, b], [x1, y0, b], [x1, y1, b], [x0, y1, b]])} />
    </g>
  );
}

export function Columns({ scores, on, still }: { scores: RoomScore[]; on: boolean; still: boolean }) {
  const k = useRise(on, still ? 0 : 900);
  const best = scores[0]?.room_id;
  // 뒤에 있는 방부터 그려야 앞 기둥이 가린다.
  const back = [...scores].sort((a, b) => STAND[b.room_id][1] - STAND[a.room_id][1]);
  return (
    <svg viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} className="house-columns" data-on={on} aria-hidden>
      {back.map((r) => {
        const at = STAND[r.room_id];
        const plus = raised(r);
        const top = Math.max(0, r.final);
        const plain = Math.min(r.base, top);
        return (
          <g key={r.room_id}>
            {plus > top && <Block at={at} from={top * k} to={plus * k} kind="lost" />}
            {plain > 0 && <Block at={at} from={0} to={plain * k} kind="plain" />}
            {top > plain && <Block at={at} from={plain * k} to={top * k} kind={r.room_id === best ? "best" : "more"} />}
          </g>
        );
      })}
    </svg>
  );
}
