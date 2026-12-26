"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { HouseStage, type StagePhase } from "@/components/house/HouseStage";
import { Rain } from "@/components/house/Rain";
import { BEAT } from "@/components/house/Signals";
import { usePageTint } from "@/components/house/usePageTint";
import { NAV, type XY } from "@/lib/house/geo";
import { buildRun, type Run } from "@/lib/house/run";
import type { Scene } from "@/lib/house/scene";
import { quietOf, signalsOf, type Signal } from "@/lib/house/signals";
import { DAY, SITUATIONS, findSituation, reasonFromScores, roomsOf, sceneOf, verdict, type Situation } from "@/lib/situations";
import type { RoomId, RoomScore } from "@/lib/types";
import { SiteFooter, SiteHeader } from "@/components/SiteHeader";
import { DayRail } from "./DayRail";
import { Decision } from "./Decision";
import { PlayIcon, ReplayIcon } from "./icons";
import { ScoreTable } from "./ScoreTable";
import { Tuner } from "./Tuner";

type Show = { sit: Situation; rooms: RoomScore[]; scene: Scene; signals: Signal[]; quiet: Signal[]; run: Run };

const DEFAULT = "post_cooking";
const DAY_HOLD_MS = 8000;
const IDLE: StagePhase = { kind: "idle", room: null, done: [], finished: false };

const look = (sit: Situation) => ({ sit, rooms: roomsOf(sit), scene: sceneOf(sit), signals: signalsOf(sit), quiet: quietOf(sit) });

function stage(sit: Situation, from: XY = NAV.home): Show {
  const seen = look(sit);
  return { ...seen, run: buildRun(seen.rooms, from) };
}

const sameScores = (a: RoomScore[], b: RoomScore[]) => a.every((r, i) => r.room_id === b[i].room_id && r.final === b[i].final && r.mode === b[i].mode);

export function Demo() {
  const [show, setShow] = useState<Show>(() => stage(findSituation(DEFAULT) as Situation));
  const [tab, setTab] = useState<"pick" | "tune">("pick");
  const [day, setDay] = useState<{ at: number; playing: boolean } | null>(null);
  const [fast, setFast] = useState(false);
  const [still, setStill] = useState(true);
  // 움직임을 줄이도록 설정한 사람에게는 누를 때까지 로봇을 세워 둔다.
  const [calm, setCalm] = useState(false);
  // 셈을 펼친 방. 고르지 않았으면 가장 먼저 가는 방의 셈을 보여 준다. 고른 방은 상황을 바꿔도 펼쳐 두어 점수가 어떻게 달라지는지 견주게 한다.
  const [room, setRoom] = useState<RoomId | "none" | null>(null);
  const [lit, setLit] = useState(false);
  const [phase, setPhase] = useState<StagePhase>(IDLE);
  const [born, setBorn] = useState(DEFAULT);
  const [ready, setReady] = useState(false);
  // 상황을 바꾸면 점수가 정해질 때까지 결정을 흐리게 둔다. 처음 열었을 때는 바로 읽히게 한다.
  const [told, setTold] = useState(true);
  const picked = useRef(false);
  const robot = useRef<XY>(NAV.home);
  const picks = useRef<HTMLUListElement>(null);
  const page = useRef<HTMLDivElement>(null);
  const { sit, rooms, scene, signals, quiet, run } = show;
  const opened = room === "none" ? null : (room ?? run.order[0] ?? null);
  usePageTint(page, scene.light);

  const open = (id: RoomId) => {
    setLit(opened !== id);
    setRoom(opened === id ? "none" : id);
  };

  const choose = (next: Situation) => {
    picked.current = true;
    setLit(false);
    setPhase(IDLE);
    setShow(stage(next, robot.current));
  };

  // 주소에 상황이 적혀 있으면(?s=d1840) 저녁 화면을 거치지 않고 처음부터 그 상황으로 그린다.
  useLayoutEffect(() => {
    const asked = findSituation(new URLSearchParams(window.location.search).get("s"));
    if (!asked) return;
    const n = DAY.indexOf(asked);
    if (n >= 0) setDay({ at: n, playing: false });
    setBorn(asked.id);
    setShow(stage(asked));
  }, []);

  useEffect(() => {
    const calmly = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setCalm(calmly);
    setStill(calmly);
    let id = requestAnimationFrame(() => (id = requestAnimationFrame(() => setReady(true))));
    return () => cancelAnimationFrame(id);
  }, []);

  // 폰에서는 상황이 옆으로 늘어선다. 고른 것이 가운데로 오게 줄만 민다.
  useEffect(() => {
    const box = picks.current;
    const on = box?.querySelector<HTMLElement>('[aria-pressed="true"]')?.parentElement;
    if (box && on && box.scrollWidth > box.clientWidth) box.scrollTo({ left: on.offsetLeft - (box.clientWidth - on.clientWidth) / 2, behavior: "smooth" });
  }, [sit.id, tab]);

  const goDay = (n: number, playing: boolean) => {
    setDay({ at: n, playing });
    setTab("pick");
    choose(DAY[n]);
  };

  useEffect(() => {
    if (!day?.playing) return;
    const id = window.setTimeout(() => {
      if (day.at < DAY.length - 1) goDay(day.at + 1, true);
      else setDay({ at: day.at, playing: false });
    }, DAY_HOLD_MS);
    return () => window.clearTimeout(id);
    // goDay 는 매번 새로 만들어지지만 하는 일은 같다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [day]);

  const tune = (change: Partial<Situation>) => {
    setDay(null);
    const next: Situation = { ...sit, ...change, id: "custom", name: "직접 바꾼 상황", say: undefined };
    const seen = look(next);
    // 시각만 조금 옮겨 점수가 그대로면 로봇은 하던 청소를 이어 간다.
    if (sameScores(seen.rooms, rooms)) setShow({ ...seen, run });
    else choose(next);
  };

  return (
    <div className="mood demo" data-light={scene.light} data-ready={ready} ref={page}>
      <Rain on={scene.rain} />
      <SiteHeader here="demo" />

      <div className="demo-main">
        <section className="demo-pick" aria-label="상황" data-beside>
          <h1>
            상황마다
            <br />
            달라지는 청소 순서
          </h1>
          <div className="tabs" role="tablist" aria-label="상황을 정하는 방법">
            {([["pick", "고르기"], ["tune", "직접 바꾸기"]] as const).map(([id, name]) => (
              <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls="pick-panel" onClick={() => setTab(id)}>
                {name}
              </button>
            ))}
          </div>
          <div id="pick-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            {tab === "pick" ? (
              <ul className="picks" ref={picks}>
                {SITUATIONS.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button" aria-pressed={sit.id === s.id}
                      onClick={() => {
                        setDay(null);
                        choose(s);
                      }}
                    >
                      <time>{s.time}</time>
                      <span>{s.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <Tuner sit={sit} onChange={tune} />
            )}
          </div>
        </section>

        <div className="demo-house">
          <p className="clock">
            <time data-keep>{sit.time}</time>
            <span data-keep>{sit.name}</span>
          </p>
          <HouseStage
            key={born} scene={scene} run={run} scores={rooms} playing={!still} speed={fast || day?.playing ? 2.2 : 1.1} robot={robot}
            onPhase={setPhase} onRoom={open} selected={lit ? opened : null} priority
            signals={signals} quiet={quiet} pace={still ? 0 : fast || day?.playing ? 0.4 : 0.62} onBeat={(n) => setTold(!picked.current || n >= BEAT.judged)}
            sizes="(max-width: 900px) 108vw, 60vw" label={`집 모형. ${sit.time}, ${sit.name}. ${verdict(rooms)}`}
          />
          <div className="run-ctl" data-keep>
            {calm && still ? (
              <button type="button" onClick={() => setStill(false)}>
                <PlayIcon /> 로봇 움직이기
              </button>
            ) : (
              <>
                <button type="button" onClick={() => choose(sit)}>
                  <ReplayIcon /> 다시
                </button>
                <button type="button" aria-pressed={fast} onClick={() => setFast((f) => !f)}>
                  <PlayIcon fast /> 빠르게
                </button>
              </>
            )}
          </div>
        </div>

        <Decision
          sit={sit} rooms={rooms} phase={still ? IDLE : phase} order={run.order} title={verdict(rooms)} say={sit.say ?? reasonFromScores(sit, rooms)}
          open={opened} onOpen={open} told={told}
        />
      </div>

      <DayRail
        at={day?.at ?? null} playing={day?.playing ?? false} holdMs={DAY_HOLD_MS}
        onPick={(n) => goDay(n, false)}
        onToggle={() => {
          if (day?.playing) setDay({ ...day, playing: false });
          else goDay(day && day.at < DAY.length - 1 ? day.at : 0, true);
        }}
      />
      <ScoreTable sit={sit} rooms={rooms} />
      <SiteFooter />
    </div>
  );
}
