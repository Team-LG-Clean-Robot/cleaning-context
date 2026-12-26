"use client";
import type { StagePhase } from "@/components/house/HouseStage";
import { skipped } from "@/lib/house/run";
import { nameOf, type Situation } from "@/lib/situations";
import { ROOM_LABEL, type RoomId, type RoomScore } from "@/lib/types";

const PART_NAME: Record<string, string> = { base: "평소", user_occupancy: "사람이 있음", noise_sleep_extra: "조용해야 함" };

const minus = (n: number) => (n < 0 ? `−${-n}` : String(n));

function status(r: RoomScore, phase: StagePhase, order: RoomId[]): string {
  if (skipped(r)) return "건너뜀";
  if (r.mode === "delayed") return "30분 뒤";
  if (phase.done.includes(r.room_id)) return "마침";
  if (phase.room === r.room_id) return phase.kind === "clean" ? (r.mode === "quiet" ? "조용히 청소 중" : "청소 중") : "가는 중";
  const n = order.indexOf(r.room_id);
  return n === 0 ? "먼저" : r.mode === "quiet" ? "조용히" : "";
}

export function Decision({ sit, rooms, phase, order, title, say, open, onOpen, told }: {
  sit: Situation; rooms: RoomScore[]; phase: StagePhase; order: RoomId[]; title: string; say: string; open: RoomId | null; onOpen: (id: RoomId) => void; told: boolean;
}) {
  // 갈 방을 순서대로 놓고, 미룬 방과 건너뛴 방은 뒤에 둔다.
  const sorted = [...rooms].sort((a, b) => {
    const rank = (r: RoomScore) => (order.includes(r.room_id) ? order.indexOf(r.room_id) : r.mode === "delayed" ? 10 : 20);
    return rank(a) - rank(b);
  });
  return (
    <section className="demo-say" data-told={told} aria-label="결정" data-beside>
      <div aria-live="polite">
        <h2>{title}</h2>
        <p>{say}</p>
      </div>
      <ol className="ranks">
        {sorted.map((r) => {
          const n = order.indexOf(r.room_id);
          const isOpen = open === r.room_id;
          return (
            <li key={r.room_id} data-state={skipped(r) ? "skip" : r.mode === "delayed" ? "later" : phase.done.includes(r.room_id) ? "done" : n === 0 && !phase.done.length ? "first" : phase.room === r.room_id ? "first" : "wait"}>
              <button type="button" aria-expanded={isOpen} onClick={() => onOpen(r.room_id)}>
                <span className="n">{n >= 0 ? n + 1 : ""}</span>
                <b>{ROOM_LABEL[r.room_id]}</b>
                <em>{status(r, phase, order)}</em>
                <i>{minus(r.final)}</i>
              </button>
              {isOpen && (
                <p className="sum">
                  {r.breakdown.map((c, i) => (
                    <span key={i}>
                      {i > 0 && (c.delta < 0 ? " − " : " + ")}
                      {PART_NAME[c.source] ?? nameOf(c.source, sit)} {Math.abs(c.delta)}
                    </span>
                  ))}
                  <strong> = {minus(r.final)}</strong>
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
