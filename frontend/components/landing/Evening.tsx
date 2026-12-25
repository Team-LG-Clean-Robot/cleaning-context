"use client";
import { useMemo } from "react";
import { HouseStage } from "@/components/house/HouseStage";
import { buildRun } from "@/lib/house/run";
import { signalsOf } from "@/lib/house/signals";
import { findSituation, roomsOf, sceneOf, verdict, type Situation } from "@/lib/situations";

// 5월 첫 그림과 같은 상황이다.
const SIT = findSituation("post_cooking") as Situation;
const ROOMS = roomsOf(SIT);
const SCENE = sceneOf(SIT);
const SIGNALS = signalsOf(SIT);

/** 만든 과정에 놓는 지금의 집. 신호와 결정이 다 나온 모습으로 멈춰 있다. */
export function Evening() {
  const run = useMemo(() => buildRun(ROOMS), []);
  return (
    <div className="mood now" data-light={SCENE.light} data-frame>
      <HouseStage
        scene={SCENE} run={run} scores={ROOMS} playing={false} signals={SIGNALS} sizes="(max-width: 620px) 100vw, 46vw"
        label={`저녁의 집 모형. 신호: ${SIGNALS.map((s) => `${s.name} ${s.text}`).join(", ")}. ${verdict(ROOMS)}`}
      />
    </div>
  );
}
