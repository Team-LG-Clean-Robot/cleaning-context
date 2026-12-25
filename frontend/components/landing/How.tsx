"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { HouseStage, Pin } from "@/components/house/HouseStage";
import { Rain } from "@/components/house/Rain";
import { NAV, type XY } from "@/lib/house/geo";
import { buildRun } from "@/lib/house/run";
import type { Scene } from "@/lib/house/scene";
import { findSituation, roomsOf, sceneOf, type Situation } from "@/lib/situations";

const SIT = findSituation("rainy_return") as Situation;
const ROOMS = roomsOf(SIT);
const HOME_SCENE = sceneOf(SIT);
// 첫 걸음은 문이 막 열린 순간이라 사람이 아직 현관에 있다
const DOOR_SCENE: Scene = { ...HOME_SCENE, person: "entrance" };

type Step = { title: string; body: ReactNode; close: { at: XY; zoom: number } | null };

const STEPS: Step[] = [
  {
    title: "문이 열립니다",
    body: "밤 9시, 비가 옵니다. 현관문이 밖에서 열렸고 잠드는 시각까지 두 시간 남았습니다. 로봇이 아는 것은 여기까지입니다.",
    close: { at: [5.3, 1.5], zoom: 2.1 },
  },
  {
    title: "무슨 일인지 알아챕니다",
    body: "문이 밖에서 열렸으니 ‘막 들어옴’, 거실에서 움직임이 잡히니 ‘거실에 사람’입니다. 센서 12가지에서 오는 신호를 이런 규칙 13개로 읽고, 잠드는 시각까지 남은 시간은 시계로 잽니다.",
    close: { at: [4.2, 1.9], zoom: 1.6 },
  },
  {
    title: "방마다 점수를 더하고 뺍니다",
    body: "현관은 평소 22점에 비 25점, 막 들어옴 15점을 더해 62점입니다. 거실은 다 더해 35점이지만 사람이 쉬고 있어 20점을 빼고 15점이 됩니다.",
    close: null,
  },
  {
    title: "점수가 높은 방부터 갑니다",
    body: "현관이 먼저입니다. 거실은 30분 뒤로 미루고, 잘 시간이 다가온 침실은 건너뜁니다.",
    close: { at: [5.6, 2.3], zoom: 1.75 },
  },
  {
    title: "왜 그랬는지 말합니다",
    body: "AI는 점수표를 받아 사람의 말로 옮기기만 합니다. 순서에는 손대지 못하므로 같은 상황이면 언제나 같은 순서가 나옵니다. 이 사이트에는 미리 다듬어 둔 문장을 실었습니다.",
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

  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const items = [...(list.current?.children ?? [])];
    // 화면 가운데를 지나는 걸음이 지금 걸음이다. 폰에서는 집이 위에 붙어 있어 조금 아래를 본다.
    const low = window.matchMedia("(max-width: 900px)").matches;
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
        비 오는 밤,
        <br />
        현관을 고르기까지
      </h2>
      <div className="how-stage" data-step={step}>
        <Rain on={near} className="narrow-only" />
        <HouseStage
          scene={step === 0 ? DOOR_SCENE : HOME_SCENE} run={run} scores={ROOMS} playing={moving && !still} speed={1}
          tags={step >= 2} close={STEPS[step].close} sizes="(max-width: 900px) 120vw, 90vw"
          label="밤 9시, 비가 오고 막 집에 들어온 상황의 집 모형"
        >
          <Pin at={[5.58, 0.12]} z={0.5} className="note"><Note on={step === 0} side="right"><small>현관문</small>밖에서 열림</Note></Pin>
          <Pin at={[3.5, -0.95]} className="note"><Note on={step === 0} side="right"><small>날씨</small>비, 시간당 3mm</Note></Pin>
          <Pin at={NAV.home} z={0.1} className="note"><Note on={step === 0} side="left"><small>로봇의 시계</small>21:00, 두 시간 뒤 잠듦</Note></Pin>
          <Pin at={[5.45, 1.3]} z={0.4} className="note"><Note on={step === 1} side="right" strong>막 들어옴, 비</Note></Pin>
          <Pin at={[3.0, 1.95]} z={1.1} className="note"><Note on={step === 1} side="top" strong>거실에 사람</Note></Pin>
          <Pin at={NAV.home} z={0.1} className="note"><Note on={step === 1} side="top" strong>두 시간 안에 잠듦</Note></Pin>
          <Pin at={[5.5, 1.7]} z={0.4} className="note"><Note on={step === 2} side="right" sum>22 + 25 + 15 = <b>62</b></Note></Pin>
          <Pin at={[2.5, 3.0]} z={0.6} className="note"><Note on={step === 2} side="top" sum>35 − 20 = <b>15</b></Note></Pin>
        </HouseStage>
        <blockquote className="how-say" data-on={step === 4}>{SIT.say}</blockquote>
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

function Note({ on, side, strong = false, sum = false, children }: { on: boolean; side: "left" | "right" | "top"; strong?: boolean; sum?: boolean; children: ReactNode }) {
  return (
    <span className="note-card" data-on={on} data-side={side} data-strong={strong} data-sum={sum} aria-hidden={!on}>
      {children}
    </span>
  );
}
