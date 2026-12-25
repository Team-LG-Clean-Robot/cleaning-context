import { EVENT_IDS, EVENT_NAME, deltaOf, evidenceFor, nameOf, readSensors, type Reading, type Situation } from "@/lib/situations";
import { cleanable, skipped } from "@/lib/house/run";
import { ROOM_BASE } from "@/lib/scoring";
import { ROOM_IDS, ROOM_LABEL, type RoomId, type RoomScore } from "@/lib/types";

type Row = { id: string; name: string; seen: Reading[]; note?: string; cells: Record<RoomId, number> };

const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "");
const cellsOf = (f: (id: RoomId) => number) => Object.fromEntries(ROOM_IDS.map((id) => [id, f(id)])) as Record<RoomId, number>;

function rowsFor(sit: Situation, rooms: RoomScore[]): Row[] {
  const from = (source: string) => cellsOf((id) => rooms.find((r) => r.room_id === id)?.breakdown.filter((c) => c.source === source).reduce((s, c) => s + c.delta, 0) ?? 0);
  const rows: Row[] = sit.events
    .filter((e) => ROOM_IDS.some((id) => deltaOf(e, id) !== 0))
    .map((e) => ({ id: e, name: nameOf(e, sit), seen: evidenceFor(e, sit), cells: from(e) }));
  if (sit.user) {
    const motion = readSensors(sit).filter((r) => r.id === (sit.events.includes("pre_sleep_30min") && sit.user === "bedroom" ? "bed_sensor" : "motion_sensor"));
    rows.push({ id: "user_occupancy", name: `${ROOM_LABEL[sit.user]}에 사람`, seen: motion, cells: from("user_occupancy") });
  }
  if (rooms.some((r) => r.breakdown.some((c) => c.source === "noise_sleep_extra"))) {
    rows.push({ id: "noise_sleep_extra", name: "조용해야 하는 방", seen: [], note: "잠들 때 소리가 가장 거슬리는 방", cells: from("noise_sleep_extra") });
  }
  return rows;
}

const Seen = ({ row }: { row: Row }) => (
  <>
    {row.seen.map((r) => (
      <span key={r.id}>
        {r.name} <b>{r.text}</b>
      </span>
    ))}
    {row.note && <span>{row.note}</span>}
  </>
);

export function ScoreTable({ sit, rooms }: { sit: Situation; rooms: RoomScore[] }) {
  const rows = rowsFor(sit, rooms);
  const by = new Map(rooms.map((r) => [r.room_id, r]));
  const order = rooms.filter(cleanable).map((r) => r.room_id);
  const used = new Set(rows.flatMap((r) => r.seen.map((s) => s.id)));
  const rest = readSensors(sit).filter((r) => !used.has(r.id));
  const todo = (id: RoomId) => {
    const r = by.get(id);
    if (!r) return "";
    if (skipped(r)) return "건너뜀";
    return r.mode === "delayed" ? "30분 뒤" : `${order.indexOf(id) + 1}번째`;
  };
  const top = order[0];
  return (
    <section className="score" aria-labelledby="score-title">
      <div className="score-head">
        <h2 id="score-title">신호가 점수가 되기까지</h2>
        <p>센서와 시계로 상황을 알아채고, 상황마다 정해 둔 점수를 방에 더하고 뺍니다. 합이 높은 방부터 가고, 사람이 있는 방은 뒤로 미룹니다. 셈은 규칙만으로 하므로 같은 상황이면 언제나 같은 순서가 나옵니다.</p>
      </div>
      <table>
        <caption className="sr-only">
          {sit.time} {sit.name}의 방별 점수
        </caption>
        <thead>
          <tr>
            <th scope="col" className="c-seen">신호</th>
            <th scope="col" className="c-name">알아챈 상황</th>
            {ROOM_IDS.map((id) => (
              <th key={id} scope="col" data-top={id === top}>{ROOM_LABEL[id]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="c-seen">방마다 정해 둔 점수</td>
            <th scope="row" className="c-name">평소 더러움</th>
            {ROOM_IDS.map((id) => (
              <td key={id} data-top={id === top}>{ROOM_BASE[id].base}</td>
            ))}
          </tr>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="c-seen"><Seen row={row} /></td>
              <th scope="row" className="c-name">
                {row.name}
                <small><Seen row={row} /></small>
              </th>
              {ROOM_IDS.map((id) => (
                <td key={id} data-top={id === top} data-sign={Math.sign(row.cells[id])}>{signed(row.cells[id])}</td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="total">
            <td className="c-seen" />
            <th scope="row" className="c-name">합</th>
            {ROOM_IDS.map((id) => (
              <td key={id} data-top={id === top}>{(by.get(id)?.final ?? 0) < 0 ? `−${Math.abs(by.get(id)?.final ?? 0)}` : by.get(id)?.final}</td>
            ))}
          </tr>
          <tr className="todo">
            <td className="c-seen" />
            <th scope="row" className="c-name">할 일</th>
            {ROOM_IDS.map((id) => (
              <td key={id} data-top={id === top}>{todo(id)}</td>
            ))}
          </tr>
        </tfoot>
      </table>
      <p className="rest">
        <b>점수에 쓰이지 않은 센서</b>
        {rest.map((r) => (
          <span key={r.id}>
            {r.name} {r.text}
          </span>
        ))}
      </p>
      <details>
        <summary>점수 규칙 모두 보기</summary>
        <div className="rules">
          <table>
            <caption className="sr-only">상황마다 방에 더하고 빼는 점수</caption>
            <thead>
              <tr>
                <th scope="col" className="c-name">상황</th>
                {ROOM_IDS.map((id) => (
                  <th key={id} scope="col">{ROOM_LABEL[id]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {EVENT_IDS.map((e) => (
                <tr key={e} data-on={sit.events.includes(e)}>
                  <th scope="row" className="c-name">{EVENT_NAME[e] ?? e}</th>
                  {ROOM_IDS.map((id) => (
                    <td key={id} data-sign={Math.sign(deltaOf(e, id))}>{signed(deltaOf(e, id))}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <ul>
            <li>사람이 있는 방은 20점을 뺍니다. 그래도 0점이 넘으면 30분 뒤에 갑니다.</li>
            <li>곧 잠들 때는 소리에 가장 민감한 침실에서 10점을 더 뺍니다.</li>
            <li>합이 0점 이하인 방은 건너뜁니다.</li>
            <li>곧 잠들 때 주방과 거실은 소리를 낮춰 청소합니다.</li>
          </ul>
        </div>
      </details>
      <p className="note">상황과 신호는 정해 둔 예시이고, 실제 기기와 이어져 있지 않습니다. 택배 도착, 식사 끝, 손님이 다녀간 일은 신호로 알아채는 규칙을 아직 만들지 않았습니다. ‘고르기’의 설명은 미리 써 둔 문장이고, ‘직접 바꾸기’의 설명은 점수에서 바로 만듭니다. 서버에는 AI가 점수표를 문장으로 옮기는 기능이 따로 있습니다.</p>
    </section>
  );
}
