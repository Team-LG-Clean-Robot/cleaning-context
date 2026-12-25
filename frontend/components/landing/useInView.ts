"use client";
import { useEffect, useRef, useState } from "react";

/** 화면에 한 번 들어왔는지. 들어온 뒤로는 계속 true 다. */
export function useInView<T extends Element>(margin = "0px 0px -25% 0px") {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setSeen(true), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [margin, seen]);
  return [ref, seen] as const;
}
