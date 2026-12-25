"use client";
import Link from "next/link";
import type { CSSProperties } from "react";
import { DAY, roomsOf, sceneOf } from "@/lib/situations";
import { ROOM_LABEL, type RoomId } from "@/lib/types";
import { useInView } from "./useInView";

const LANES: RoomId[] = ["bedroom", "kitchen", "living", "entrance", "bathroom"];
const lane = (id: RoomId) => LANES.indexOf(id) + 0.5;

const BANDS = DAY.map((s) => {
  const rooms = roomsOf(s);
  const first = rooms.find((r) => (r.mode === "normal" || r.mode === "quiet") && r.final > 0) ?? rooms[0];
  return { s, first, light: sceneOf(s).light };
});

const COUNT = ["", "한", "두", "세", "네", "다섯", "여섯", "일곱", "여덟", "아홉"];

/** 이웃한 두 칸을 부드럽게 잇는다. 가로로도 세로로도 쓴다. */
function thread(vertical: boolean): string {
  return BANDS.map(({ first }, i) => {
    const a = i + 0.5;
    const b = lane(first.room_id);
    if (i === 0) return vertical ? `M${b} ${a}` : `M${a} ${b}`;
    const p = lane(BANDS[i - 1].first.room_id);
    return vertical ? `C${p} ${a - 0.45} ${b} ${a - 0.55} ${b} ${a}` : `C${a - 0.45} ${p} ${a - 0.55} ${b} ${a} ${b}`;
  }).join(" ");
}

export function DayStrip() {
  const [ref, seen] = useInView<HTMLDivElement>();
  const turns = BANDS.filter((b, i) => i > 0 && b.first.room_id !== BANDS[i - 1].first.room_id).length;
  return (
    <section className="mood day" data-light="day" id="day" aria-labelledby="day-title">
      <div className="sec-head">
        <h2 id="day-title">
          하루 동안 <br className="wide-only" />
          먼저 갈 방이 {COUNT[turns]} 번 바뀝니다
        </h2>
        <p>예약 청소는 정해 둔 시각에 정해 둔 방을 치웁니다. 그런데 급한 곳은 하루에도 여러 번 옮겨 갑니다. 아침에는 비운 침실, 낮에는 택배가 온 현관, 저녁에는 요리를 마친 주방입니다.</p>
      </div>
      <div className="lane-head" aria-hidden>
        {LANES.map((id) => (
          <span key={id}>{ROOM_LABEL[id]}</span>
        ))}
      </div>
      <div className="strip" ref={ref} data-seen={seen}>
        {BANDS.map(({ s, first, light }, i) => (
          <Link key={s.id} href={`/demo?s=${s.id}`} className="mood band" data-light={light} aria-label={`${s.time} ${s.name}, ${ROOM_LABEL[first.room_id]} ${first.final}점. 데모에서 보기`} style={{ "--i": i } as CSSProperties}>
            <span className="band-when">
              <time>{s.time}</time>
              {s.name}
            </span>
            <span className="band-lanes" aria-hidden>
              {i === 0 && LANES.filter((id) => id !== first.room_id).map((id) => <i key={id} style={{ "--p": `${lane(id) * 20}%` } as CSSProperties}>{ROOM_LABEL[id]}</i>)}
              <b style={{ "--p": `${lane(first.room_id) * 20}%` } as CSSProperties}>
                {ROOM_LABEL[first.room_id]} <em>{first.final}</em>
              </b>
            </span>
          </Link>
        ))}
        <svg className="thread thread-h" viewBox="0 0 10 5" preserveAspectRatio="none" aria-hidden>
          <path d={thread(false)} />
        </svg>
        <svg className="thread thread-v" viewBox="0 0 5 10" preserveAspectRatio="none" aria-hidden>
          <path d={thread(true)} />
        </svg>
      </div>
    </section>
  );
}
