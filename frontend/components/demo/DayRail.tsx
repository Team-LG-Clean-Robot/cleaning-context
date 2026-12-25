"use client";
import { useEffect, useRef } from "react";
import { DAY } from "@/lib/situations";
import { PauseIcon, PlayIcon } from "./icons";

export function DayRail({ at, playing, holdMs, onPick, onToggle }: {
  at: number | null; playing: boolean; holdMs: number; onPick: (n: number) => void; onToggle: () => void;
}) {
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = rail.current;
    const el = at === null ? null : box?.children[at];
    if (box && el instanceof HTMLElement) box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
  }, [at]);
  return (
    <section className="day-rail" aria-label="하루 이어 보기">
      <button type="button" className="day-play" onClick={onToggle}>
        {playing ? <PauseIcon /> : <PlayIcon />}
        {playing ? "멈추기" : "하루 이어 보기"}
      </button>
      <div className="rail rail-10" ref={rail}>
        {DAY.map((s, n) => (
          <button key={s.id} type="button" className="stop" aria-pressed={n === at} onClick={() => onPick(n)}>
            <time>{s.time}</time>
            <span>{s.name}</span>
            {n === at && playing && <em aria-hidden style={{ animationDuration: `${holdMs}ms` }} />}
          </button>
        ))}
      </div>
    </section>
  );
}
