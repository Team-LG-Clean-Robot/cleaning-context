"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { besideColumn } from "@/components/house/Columns";
import { HouseStage } from "@/components/house/HouseStage";
import { Pin } from "@/components/house/Pin";
import { Rain } from "@/components/house/Rain";
import { BEAT, useBeat } from "@/components/house/Signals";
import { NAV, type XY } from "@/lib/house/geo";
import { buildRun } from "@/lib/house/run";
import type { Scene } from "@/lib/house/scene";
import { quietOf, signalsOf, type Signal } from "@/lib/house/signals";
import { cluesOf, findSituation, roomsOf, sceneOf, type Clue, type Situation } from "@/lib/situations";
import { ROOM_LABEL, type RoomId, type RoomScore } from "@/lib/types";

const SIT = findSituation("rainy_return") as Situation;
const ROOMS = roomsOf(SIT);
const HOME_SCENE = sceneOf(SIT);
const SAY = `${(SIT.say ?? "").split(". ")[0]}.`; // 말풍선에는 첫 문장만
// 첫 걸음은 문이 막 열린 순간이라 사람이 아직 현관에 있다
const DOOR_SCENE: Scene = { ...HOME_SCENE, person: "entrance" };

const CLUES = cluesOf(SIT);
const clue = (id: string) => CLUES.find((c) => c.id === id)?.name ?? "";
const BED = CLUES.find((c) => c.id === "pre_sleep_2h") as Clue;
// 시계는 로봇 안에 있어 로봇 자리에 켠다
const CLOCK: Signal = { ...BED.seen[0], at: NAV.home, z: 0.1, side: "left", means: [BED.name] };
// 움직임 센서는 잡힌 방들만 알린다. 그 가운데 사람이 있는 방은 규칙이 아니라 위치 모델이 짐작한다.
const MOVED = `${ROOM_LABEL.entrance}, ${ROOM_LABEL[SIT.user as RoomId]}`;
const HEARD: Signal[] = [...signalsOf(SIT).map((s) => (s.id === "motion_sensor" ? { ...s, text: MOVED, model: "위치" } : s)), CLOCK];
const DOOR = HEARD.filter((s) => s.id === "door_lock");
const QUIET = quietOf(SIT);

const roomOf = (id: RoomId) => ROOMS.find((r) => r.room_id === id) as RoomScore;
const pointsOf = (id: RoomId, source: string) => roomOf(id).breakdown.find((c) => c.source === source)?.delta ?? 0;

/** 기둥 옆에 적는 셈. 기둥과 같은 차례로 아래에서 위로 쌓는다. */
const SUMS: { room: RoomId; rows: { name: string; delta: number; plain?: boolean }[] }[] = [
  {
    room: "entrance",
    rows: [
      { name: clue("user_returned"), delta: pointsOf("entrance", "user_returned") },
      { name: clue("rain"), delta: pointsOf("entrance", "rain") },
      { name: "평소", delta: pointsOf("entrance", "base"), plain: true },
    ],
  },
  { room: "living", rows: [{ name: clue("user_occupancy"), delta: pointsOf("living", "user_occupancy") }] },
  { room: "bedroom", rows: [{ name: BED.name, delta: pointsOf("bedroom", BED.id) }] },
];

type Step = { title: string; body: string; close: { at: XY; zoom: number } | null };

const STEPS: Step[] = [
  {
    title: "문이 열린 순간",
    body: "밤 9시, 젖은 신발로 집에 들어옵니다.",
    close: { at: [5.3, 1.5], zoom: 2.1 },
  },
  {
    title: "로봇에게 모이는 신호",
    body: "집 안 센서 10가지에 날씨, 일정, 시계를 더해\n지금 상황을 알아챕니다.\n사람이 있는 방은 위치 모델이 짐작합니다.",
    close: null,
  },
  {
    title: "방마다 매긴 점수",
    body: "평소 점수에 지금 상황을 더하고 뺍니다.\n젖은 현관이 62점으로 가장 높습니다.\n점수는 실측이 아니라 팀이 세운 가설입니다.",
    close: null,
  },
  {
    title: "점수가 높은 방부터",
    body: "현관, 주방, 욕실 순서로 갑니다.\n사람이 있는 거실은 30분 뒤로 미루고,\n0점 아래인 침실은 건너뜁니다.",
    close: null,
  },
  {
    title: "현관부터 간 이유",
    body: "순서는 규칙이 정하고,\n생성형 AI는 이유를 말로 옮기기만 합니다.",
    close: { at: [5, 3.1], zoom: 0.86 },
  },
];

export function How() {
  const [step, setStep] = useState(0);
  const [near, setNear] = useState(false);
  const [still, setStill] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  const moving = step >= 3;
  // 되돌아 올라가면 로봇도 처음 자리로 돌아간다
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useMemo(() => buildRun(ROOMS), [moving]);
  // 첫 걸음에서 켜진 현관문 신호는 다음 걸음에서도 켜져 있다
  const flow = useBeat(step, step === 1, still ? 0 : 1.5);
  const beat = step === 0 ? BEAT.seen : step === 1 ? Math.max(BEAT.seen, flow) : BEAT.quiet;

  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const items = [...(list.current?.children ?? [])];
    // 화면 가운데를 지나는 걸음이 지금 걸음이다. 세운 폰에서는 집이 위에 붙어 있어 조금 아래를 본다.
    const low = window.matchMedia("(max-width: 900px) and (min-height: 501px)").matches;
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => e.isIntersecting && setStep(items.indexOf(e.target))),
      { rootMargin: low ? "-64% 0px -35% 0px" : "-50% 0px -49% 0px" },
    );
    items.forEach((el) => io.observe(el));
    const far = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "60% 0px" });
    if (list.current) far.observe(list.current);
    return () => {
      io.disconnect();
      far.disconnect();
    };
  }, []);

  return (
    <section className="mood how" data-light="night" id="how" aria-labelledby="how-title">
      <div className="how-rain" aria-hidden>
        <div>
          <Rain on={near} />
        </div>
      </div>
      <h2 id="how-title">
        비 오는 어느 밤,
        <br />
        현관을 고르기까지
      </h2>
      <div className="how-stage" data-step={step}>
        <Rain on={near} className="narrow-only" />
        <HouseStage
          scene={step === 0 ? DOOR_SCENE : HOME_SCENE} run={run} scores={ROOMS} playing={moving && !still} speed={1}
          tags={step >= 2} columns={step === 2} ranks={step >= 3} close={STEPS[step].close} sizes="(max-width: 900px) 120vw, 90vw"
          signals={step === 0 ? DOOR : HEARD} quiet={step === 1 ? QUIET : undefined} names means beat={beat} decided={step >= 2} pace={still ? 0 : 1}
          label="밤 9시, 비가 오고 막 집에 들어온 상황의 집 모형"
        >
          {SUMS.map(({ room, rows }, i) => {
            const { at, z } = besideColumn(roomOf(room));
            return (
              <Pin key={room} at={at} z={z} className="sum-note">
                <span data-on={step === 2} data-room={room} style={{ transitionDelay: step === 2 ? `${600 + i * 250}ms` : "0ms" }} aria-hidden={step !== 2}>
                  {rows.map((r) => (
                    <span key={r.name} data-plain={r.plain}>
                      {r.name} <b>{r.plain ? r.delta : r.delta < 0 ? `−${-r.delta}` : `+${r.delta}`}</b>
                    </span>
                  ))}
                </span>
              </Pin>
            );
          })}
        </HouseStage>
        <p className="how-sum" data-on={step === 2} aria-hidden>
          {[...SUMS[0].rows].reverse().map((r, i) => (
            <span key={r.name} data-plain={r.plain}>{i > 0 && "+ "}{r.name} <b>{r.delta}</b></span>
          ))}
          <span data-plain>= <b>{roomOf("entrance").final}</b></span>
        </p>
        <blockquote className="how-say" data-on={step === 4}><small>예시</small>{SAY}</blockquote>
      </div>
      <ol className="how-steps" ref={list}>
        {STEPS.map((s, i) => (
          <li key={s.title} data-on={i === step}>
            <h3>{s.title}</h3>
            <p>{s.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
