// 로봇이 가구를 피해 가는 길. 10cm 칸 지도에서 찾은 뒤 곧게 편다.
import { NAV, type XY } from "./geo";

const { x0, y0, step, w: W, h: H, bits } = NAV.grid;

let cells: Uint8Array | null = null;
function grid(): Uint8Array {
  if (cells) return cells;
  const packed = Uint8Array.from(atob(bits), (c) => c.charCodeAt(0));
  cells = new Uint8Array(W * H);
  for (let i = 0; i < cells.length; i++) cells[i] = (packed[i >> 3] >> (7 - (i & 7))) & 1;
  return cells;
}

const cellOf = (p: XY): [number, number] => [
  Math.min(W - 1, Math.max(0, Math.floor((p[0] - x0) / step))),
  Math.min(H - 1, Math.max(0, Math.floor((y0 - p[1]) / step))),
];
const centerOf = (i: number, j: number): XY => [x0 + (i + 0.5) * step, y0 - (j + 0.5) * step];

export function canStand(p: XY): boolean {
  const [i, j] = cellOf(p);
  return grid()[j * W + i] === 1;
}

function nearestOpen(p: XY): [number, number] {
  const g = grid();
  const [ci, cj] = cellOf(p);
  if (g[cj * W + ci]) return [ci, cj];
  let best: [number, number] = [ci, cj];
  let bd = Infinity;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      if (!g[j * W + i]) continue;
      const d = (i - ci) ** 2 + (j - cj) ** 2;
      if (d < bd) [bd, best] = [d, [i, j]];
    }
  return best;
}

function clear(a: XY, b: XY): boolean {
  const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / (step * 0.4)) + 1;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (!canStand([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) return false;
  }
  return true;
}

const STEPS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
] as const;

/** a 에서 b 까지 가는 점들. 처음과 끝을 포함한다. */
export function route(a: XY, b: XY): XY[] {
  if (clear(a, b)) return [a, b];
  const g = grid();
  const [si, sj] = nearestOpen(a);
  const [ti, tj] = nearestOpen(b);
  const start = sj * W + si;
  const goal = tj * W + ti;
  const cost = new Float32Array(W * H).fill(Infinity);
  const from = new Int32Array(W * H).fill(-1);
  const open: [number, number][] = [[0, start]];
  cost[start] = 0;
  while (open.length) {
    let k = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i;
    const [, cur] = open.splice(k, 1)[0];
    if (cur === goal) break;
    const ci = cur % W;
    const cj = (cur - ci) / W;
    for (const [di, dj, c] of STEPS) {
      const i = ci + di;
      const j = cj + dj;
      const n = j * W + i;
      if (i < 0 || j < 0 || i >= W || j >= H || !g[n]) continue;
      if (di && dj && (!g[cj * W + i] || !g[j * W + ci])) continue;
      const next = cost[cur] + c;
      if (next >= cost[n]) continue;
      cost[n] = next;
      from[n] = cur;
      open.push([next + Math.hypot(i - ti, j - tj), n]);
    }
  }
  const pts: XY[] = [b];
  for (let c = goal; c !== -1 && c !== start; c = from[c]) pts.push(centerOf(c % W, Math.floor(c / W)));
  pts.push(a);
  pts.reverse();
  const out: XY[] = [pts[0]];
  for (let i = 0; i < pts.length - 1; ) {
    let j = pts.length - 1;
    while (j > i + 1 && !clear(pts[i], pts[j])) j--;
    out.push(pts[j]);
    i = j;
  }
  return out;
}
