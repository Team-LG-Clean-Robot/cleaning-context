"use client";
import Link from "next/link";
import type { CSSProperties } from "react";
import { cleaningOrder } from "@/lib/house/run";
import { DAY, roomsOf, sceneOf } from "@/lib/situations";
import { ROOM_LABEL, type RoomId } from "@/lib/types";
import { useInView } from "./useInView";

const LANES: RoomId[] = ["bedroom", "kitchen", "living", "entrance", "bathroom"];
const lane = (id: RoomId) => LANES.indexOf(id) + 0.5;

const BANDS = DAY.map((s) => {
  const rooms = roomsOf(s);
  const first = rooms.find((r) => (r.mode === "normal" || r.mode === "quiet") && r.final > 0) ?? rooms[0];
  return { s, first, order: cleaningOrder(rooms).map((r) => r.room_id).join(), light: sceneOf(s).light };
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

/** 사람이 있는 방. 집이 빈 때에는 없다. */
const Person = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden>
    <circle cx="10" cy="6" r="3.5" />
    <path d="M3.2 17.4c0-3.8 3-6.2 6.8-6.2s6.8 2.4 6.8 6.2z" />
  </svg>
);

export function DayStrip() {
  const [ref, seen] = useInView<HTMLDivElement>();
  const turns = BANDS.filter((b, i) => i > 0 && b.order !== BANDS[i - 1].order).length;
  return (
    <section className="mood day" data-light="day" id="day" aria-labelledby="day-title">
      <div className="sec-head">
        <h2 id="day-title">
          하루에 {COUNT[turns]} 번 <br className="wide-only" />
          바뀌는 청소 순서
        </h2>
        <p>예약 청소는 시각만 봅니다.<br />Lumos는 사람이 있는 방과 방금 있었던 일을 봅니다.</p>
      </div>
      <div className="lane-head" aria-hidden>
        {LANES.map((id) => (
          <span key={id}>{ROOM_LABEL[id]}</span>
        ))}
      </div>
      <div className="strip" ref={ref} data-seen={seen}>
        {BANDS.map(({ s, first, light }, i) => (
          <Link key={s.id} href={`/demo?s=${s.id}`} className="mood band" data-light={light} aria-label={`${s.time} ${s.name}. ${s.user ? `사람은 ${ROOM_LABEL[s.user]}` : "집이 빔"}, 로봇은 ${ROOM_LABEL[first.room_id]} ${first.final}점. 데모에서 보기`} style={{ "--i": i } as CSSProperties}>
            <span className="band-when">
              <time>{s.time}</time>
              {s.name}
            </span>
            <span className="band-lanes" aria-hidden>
              {i === 0 && LANES.filter((id) => id !== first.room_id).map((id) => <i key={id} style={{ "--p": `${lane(id) * 20}%` } as CSSProperties}>{ROOM_LABEL[id]}</i>)}
              {s.user && <u style={{ "--p": `${lane(s.user) * 20}%` } as CSSProperties}><Person /></u>}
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
