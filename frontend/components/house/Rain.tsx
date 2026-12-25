"use client";
import { useEffect, useRef } from "react";

/** 집 바깥에 내리는 비. 집 그림보다 뒤에 깐다. */
export function Rain({ on, className = "" }: { on: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef(on);
  live.current = on;
  const wake = useRef<() => void>(() => undefined);

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last = 0;
    let level = 0;
    let visible = true;
    let drops: { x: number; y: number; z: number }[] = [];
    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      cv.width = Math.round(cv.clientWidth * dpr);
      cv.height = Math.round(cv.clientHeight * dpr);
      const n = Math.round((cv.clientWidth * cv.clientHeight) / 7200);
      drops = Array.from({ length: Math.min(230, n) }, () => ({ x: Math.random(), y: Math.random(), z: 0.45 + Math.random() * 0.55 }));
      wake.current();
    };
    const draw = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      level += ((live.current ? 1 : 0) - level) * Math.min(1, dt * 2.2);
      const { width: W, height: H } = cv;
      ctx.clearRect(0, 0, W, H);
      if (level > 0.01) {
        ctx.lineCap = "round";
        for (const d of drops) {
          if (!still) d.y += dt * (1.15 + d.z) * 0.95;
          if (d.y > 1.1) {
            d.y = -0.1;
            d.x = Math.random();
          }
          const len = H * 0.035 * d.z;
          const x = d.x * W * 1.1 - d.y * W * 0.045;
          ctx.strokeStyle = `rgba(190,208,240,${0.26 * d.z * level})`;
          ctx.lineWidth = Math.max(1, W * 0.0009 * d.z);
          ctx.beginPath();
          ctx.moveTo(x, d.y * H);
          ctx.lineTo(x - len * 0.13, d.y * H + len);
          ctx.stroke();
        }
      }
      if (visible && !still && (live.current || level > 0.01)) raf = requestAnimationFrame(draw);
      else last = 0;
    };
    wake.current = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) wake.current();
    });
    io.observe(cv);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  useEffect(() => wake.current(), [on]);
  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
