"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { HouseStage } from "@/components/house/HouseStage";
import { Rain } from "@/components/house/Rain";
import { usePageTint } from "@/components/house/usePageTint";
import { SiteHeader } from "@/components/SiteHeader";
import { MOMENTS } from "@/lib/house/moments";
import { buildRun } from "@/lib/house/run";

const FIRST = 2; // 요리를 마친 뒤
const HOLD_MS = 11000;

export function Hero() {
  const [i, setI] = useState(FIRST);
  const [auto, setAuto] = useState(true);
  const [moving, setMoving] = useState(false);
  const [near, setNear] = useState(true);
  const page = useRef<HTMLElement>(null);
  const m = MOMENTS[i];
  const run = useMemo(() => buildRun(m.rooms), [m]);
  usePageTint(page, m.scene.light);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setMoving(!still);
    if (still) setAuto(false);
    if (!page.current) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting));
    io.observe(page.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || !near) return;
    const id = window.setTimeout(() => setI((n) => (n + 1) % MOMENTS.length), HOLD_MS);
    return () => window.clearTimeout(id);
  }, [auto, near, i]);

  return (
    <section className="mood hero" data-light={m.scene.light} ref={page}>
      <Rain on={m.scene.rain} />
      <SiteHeader here="intro" />

      <div className="hero-body">
        <div className="hero-copy">
          <h1>
            요리가 끝나면 주방부터,
            <br />
            비가 오면 현관부터.
          </h1>
          <p>
            Lumos는 집 안 센서로 지금 상황을 읽고, 어디부터 청소할지 정하는 생활 맥락 로봇청소기입니다. 왜 그곳부터인지도 말해 줍니다.
          </p>
          <div className="hero-cta">
            <Link href="/demo" className="btn btn-main">직접 해 보기</Link>
            <a href="#how" className="btn btn-sub">어떻게 정하나</a>
          </div>
          <p className="hero-fact">
            대학생 네 명이 만든 시뮬레이터입니다. <span>집 안의 모든 장면은 실제 점수 계산대로 움직입니다.</span>
          </p>
        </div>
        <div className="hero-stage">
          <HouseStage
            scene={m.scene} run={run} scores={m.rooms} playing={moving} speed={1.15} priority
            sizes="(max-width: 900px) 112vw, 66vw"
            label={`집 모형. ${m.time}, ${m.name}. ${m.line} ${m.why}`}
          />
        </div>
      </div>

      <div className="hero-day">
        <p className="hero-say" aria-live={auto ? "off" : "polite"}>
          <strong>{m.line}</strong> <span>{m.why}</span>
        </p>
        <div className="rail" role="group" aria-label="하루 가운데 보고 싶은 순간">
          {MOMENTS.map((x, n) => (
            <button
              key={x.id} type="button" aria-pressed={n === i} className="stop"
              onClick={() => {
                setAuto(false);
                setI(n);
              }}
            >
              <time>{x.time}</time>
              <span>{x.name}</span>
              {n === i && auto && near && <em key={i} aria-hidden style={{ animationDuration: `${HOLD_MS}ms` }} />}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
