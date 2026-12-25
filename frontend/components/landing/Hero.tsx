"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { HouseStage } from "@/components/house/HouseStage";
import { BEAT } from "@/components/house/Signals";
import { Rain } from "@/components/house/Rain";
import { usePageTint } from "@/components/house/usePageTint";
import { SiteHeader } from "@/components/SiteHeader";
import { MOMENTS } from "@/lib/house/moments";
import { buildRun } from "@/lib/house/run";

const FIRST = 2; // 요리 끝
const HOLD_MS = 12500;

export function Hero() {
  const [i, setI] = useState(FIRST);
  const [auto, setAuto] = useState(true);
  const [moving, setMoving] = useState(false);
  const [near, setNear] = useState(true);
  // 점수가 정해진 뒤에 결정 한 줄을 켠다
  const [told, setTold] = useState(false);
  const page = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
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

  // 폰에서는 순간들이 옆으로 늘어선다. 지금 순간이 보이게 줄만 민다.
  useEffect(() => {
    const box = rail.current;
    const el = box?.children[i];
    if (box && el instanceof HTMLElement) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.clientWidth) / 2, behavior: moving ? "smooth" : "auto" });
    // 움직임 설정을 읽은 뒤에 다시 밀 까닭은 없다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i]);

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
            센서로 집 안 상황을 읽고 먼저 청소할 방을 정하는
            <br />
            생활 맥락 로봇청소기 Lumos
          </p>
          <div className="hero-cta">
            <Link href="/demo" className="btn btn-main">직접 해 보기</Link>
            <a href="#how" className="btn btn-sub">정하는 법 보기</a>
          </div>
          <p className="hero-fact">대학생 네 명이 만든 시뮬레이터</p>
        </div>
        <div className="hero-stage">
          <HouseStage
            scene={m.scene} run={run} scores={m.rooms} playing={moving} speed={1.15} priority
            signals={m.signals} quiet={m.quiet} pace={moving ? 1 : 0} onBeat={(n) => setTold(n >= BEAT.judged)}
            sizes="(max-width: 900px) 112vw, 66vw"
            label={`집 모형. ${m.time}, ${m.name}. 신호: ${m.signals.map((s) => `${s.name} ${s.text}`).join(", ")}. ${m.line}, 다섯 방 가운데 가장 높은 ${m.best}점`}
          />
        </div>
      </div>

      <div className="hero-day">
        <p className="hero-say" data-told={told} aria-live={auto ? "off" : "polite"}>
          <strong>{m.line}</strong> <span>다섯 방 가운데 가장 높은 {m.best}점</span>
        </p>
        <div className="rail" ref={rail} role="group" aria-label="하루 가운데 보고 싶은 순간">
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
