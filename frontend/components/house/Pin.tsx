import type { CSSProperties, ReactNode } from "react";
import { STAGE_H, STAGE_W, project, type XY } from "@/lib/house/geo";

/** 그림 좌표를 .house-tag 와 .house-pin 이 읽는 자리 값으로 바꾼다. */
export const spotStyle = ([x, y]: XY) => ({ "--x": (x / STAGE_W) * 100, "--y": (y / STAGE_H) * 100 }) as CSSProperties;

/** 집 안의 한 점(m)에 붙는 표시. 가까이 볼 때도 크기는 그대로고 자리만 따라간다. */
export function Pin({ at, z = 0, className = "", children }: { at: XY; z?: number; className?: string; children: ReactNode }) {
  return (
    <div className={`house-pin ${className}`} style={spotStyle(project(at[0], at[1], z))}>
      {children}
    </div>
  );
}
