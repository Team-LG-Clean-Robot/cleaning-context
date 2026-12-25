"use client";
import { useEffect, type RefObject } from "react";
import type { LightState } from "@/lib/house/geo";

/** 폰의 주소창과 화면 밖 여백도 집 안 시간의 색을 따라가게 한다. */
export function usePageTint(ref: RefObject<HTMLElement | null>, light: LightState) {
  useEffect(() => {
    if (!ref.current) return;
    const page = getComputedStyle(ref.current).getPropertyValue("--page").trim();
    document.body.style.backgroundColor = page;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", page);
  }, [ref, light]);
}
