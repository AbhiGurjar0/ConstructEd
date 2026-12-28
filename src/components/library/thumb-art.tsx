import type { ReactNode } from "react";
import type { ArrayView } from "@/lib/lesson/schema";

const BLUE = "#6075ee";
const MINT = "#0b9c85";
const PURPLE = "#8a55d8";
const GOLD = "#f59a24";
const WATER = "#28bdf4";
const LINE = "#d3dbf6";
const PALE = "#e8edfc";
const INK = "#2a3a6b";

type Bar = { index: number; value: number; x: number; top: number; w: number; h: number };
type Geometry = { bars: Bar[]; base: number; step: number; unit: number; min: number; max: number };

function geometry(values: number[]): Geometry {
  const n = Math.max(1, values.length);
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  const step = Math.min(38, 244 / n);
  const w = Math.min(26, step * 0.66);
  const base = 132;
  const unit = 82 / Math.max(1, max - min);
  const bars = values.map((value, index) => {
    const h = Math.max(8, (value - min) * unit + 8);
    return { index, value, x: 160 + (index - (n - 1) / 2) * step, top: base - h, w, h };
  });
  return { bars, base, step, unit, min, max };
}

function BarLayer({ values, colors, extra }: {
  values: number[];
  colors?: (index: number) => string;
  extra?: (g: Geometry) => ReactNode;
}) {
  const g = geometry(values);
  return (
    <>
      <line x1="22" y1={g.base} x2="298" y2={g.base} stroke={LINE} strokeWidth="2" />
      {g.bars.map(bar => {
        const inside = bar.h >= 19;
        return (
          <g key={bar.index}>
            <rect x={bar.x - bar.w / 2} y={bar.top} width={bar.w} height={bar.h}
              rx="5" fill={colors?.(bar.index) ?? BLUE} />
            <text x={bar.x} y={inside ? bar.top + 14 : bar.top - 4} textAnchor="middle"
              fontSize="11" fontWeight="700" fill={inside ? "#fff" : INK}>
              {bar.value}
            </text>
          </g>
        );
      })}
      {extra?.(g)}
    </>
  );
}

function chartPoints(values: number[]) {
  const n = values.length;
  const max = Math.max(1, ...values);
  const min = Math.min(0, ...values);
  return values.map((value, index) => ({
    value,
    x: n === 1 ? 160 : 48 + (index * 224) / (n - 1),
    y: 126 - (82 * (value - min)) / Math.max(1, max - min),
  }));
}

function lisIndices(values: number[]) {
  const length = values.map(() => 1);
  const previous = values.map(() => -1);
  let best = 0;
  for (let i = 0; i < values.length; i++) {
    for (let j = 0; j < i; j++) {
      if (values[j] < values[i] && length[j] + 1 > length[i]) {
        length[i] = length[j] + 1;
        previous[i] = j;
      }
    }
    if (length[i] > length[best]) best = i;
  }
  const path: number[] = [];
  for (let i = best; i >= 0; i = previous[i]) path.unshift(i);
  return path;
}

function largestRectangle(values: number[]) {
  let best = { start: 0, end: 0, height: values[0] ?? 0, area: 0 };
  for (let i = 0; i < values.length; i++) {
    let height = values[i] ?? 0;
    for (let j = i; j < values.length; j++) {
      height = Math.min(height, values[j] ?? 0);
      const area = height * (j - i + 1);
      if (area > best.area) best = { start: i, end: j, height, area };
    }
  }
  return best;
}

function waterDepths(values: number[]) {
  const left = values.map((_, i) => Math.max(...values.slice(0, i + 1)));
  const right = values.map((_, i) => Math.max(...values.slice(i)));
  return values.map((value, i) => Math.max(0, Math.min(left[i], right[i]) - value));
}

function shortestWindow(values: number[], target = 7) {
  let best = { start: 0, end: Math.min(values.length - 1, 1) };
  let bestLength = Infinity;
  for (let start = 0; start < values.length; start++) {
    let sum = 0;
    for (let end = start; end < values.length; end++) {
      sum += values[end];
      if (sum >= target && end - start + 1 < bestLength) {
        bestLength = end - start + 1;
        best = { start, end };
      }
    }
  }
  return best;
}

// How many contiguous slices each bar is the minimum of.
function minimumCounts(values: number[]) {
  const n = values.length;
  return values.map((_, i) => {
    let left = i;
    while (left > 0 && values[left - 1] >= values[i]) left--;
    let right = i;
    while (right < n - 1 && values[right + 1] > values[i]) right++;
    return (i - left + 1) * (right - i + 1);
  });
}

function balancedSplit(values: number[]) {
  if (values.length < 2) return 1;
  const total = values.reduce((sum, value) => sum + value, 0);
  let prefix = 0;
  let best = 1;
  let bestDiff = Infinity;
  for (let i = 0; i < values.length - 1; i++) {
    prefix += values[i];
    const diff = Math.abs(total / 2 - prefix);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = i + 1;
    }
  }
  return best;
}

function maxHeap(values: number[]) {
  const a = [...values];
  for (let i = Math.floor(a.length / 2) - 1; i >= 0; i--) {
    let current = i;
    while (true) {
      const left = 2 * current + 1;
      const right = left + 1;
      let big = current;
      if (left < a.length && a[left] > a[big]) big = left;
      if (right < a.length && a[right] > a[big]) big = right;
      if (big === current) break;
      [a[current], a[big]] = [a[big], a[current]];
      current = big;
    }
  }
  return a;
}

function segmentMax(values: number[]) {
  const n = values.length;
  const tree = Array<number>(2 * n).fill(0);
  for (let i = 0; i < n; i++) tree[n + i] = values[i];
  for (let i = n - 1; i > 0; i--) tree[i] = Math.max(tree[2 * i], tree[2 * i + 1]);
  return tree;
}

function treeNodes(count: number, top: number, gap: number, span: number) {
  return Array.from({ length: count }, (_, i) => {
    const level = Math.floor(Math.log2(i + 1));
    const first = 2 ** level - 1;
    const inLevel = i - first;
    const nodesInLevel = 2 ** level;
    return {
      i,
      x: 160 + ((inLevel + 0.5) / nodesInLevel - 0.5) * span,
      y: top + level * gap,
    };
  });
}

function matrixCosts(values: number[]) {
  const n = values.length;
  const dp = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (let width = 2; width < n; width++) {
    for (let left = 0; left + width < n; left++) {
      const right = left + width;
      let best = Infinity;
      for (let k = left + 1; k < right; k++) {
        best = Math.min(best, dp[left][k] + dp[k][right] + values[left] * values[k] * values[right]);
      }
      dp[left][right] = best;
    }
  }
  return dp;
}

function palindromeTable(values: number[]) {
  const n = values.length;
  const pal = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  for (let start = n - 1; start >= 0; start--) {
    for (let end = start; end < n; end++) {
      pal[start][end] = values[start] === values[end] && (end - start < 2 || pal[start + 1][end - 1]);
    }
  }
  return pal;
}

function zValues(values: number[]) {
  const n = values.length;
  const z = Array<number>(n).fill(0);
  for (let i = 1; i < n; i++) {
    while (i + z[i] < n && values[z[i]] === values[i + z[i]]) z[i]++;
  }
  return z;
}

function manacherValues(values: number[]) {
  const n = values.length;
  return values.map((_, center) => {
    let radius = 1;
    while (center - radius >= 0 && center + radius < n &&
      values[center - radius] === values[center + radius]) radius++;
    return radius;
  });
}

function Grid({ count, fill, label }: {
  count: number;
  fill: (row: number, col: number) => { color: string; text?: string; textColor?: string };
  label?: (row: number, col: number) => string | undefined;
}) {
  const cell = Math.min(20, 104 / count);
  const gap = 2;
  const total = count * cell + (count - 1) * gap;
  const x0 = 160 - total / 2;
  const y0 = 68 - total / 2;
  return (
    <>
      {Array.from({ length: count }, (_, row) =>
        Array.from({ length: count }, (_, col) => {
          const style = fill(row, col);
          const x = x0 + col * (cell + gap);
          const y = y0 + row * (cell + gap);
          return (
            <g key={`${row}-${col}`}>
              <rect x={x} y={y} width={cell} height={cell} rx="3" fill={style.color} />
              {label?.(row, col) !== undefined && (
                <text x={x + cell / 2} y={y + cell / 2 + 3} textAnchor="middle"
                  fontSize={Math.max(7, cell * 0.44)} fontWeight="700" fill={style.textColor ?? "#fff"}>
                  {label?.(row, col)}
                </text>
              )}
            </g>
          );
        }),
      )}
    </>
  );
}

function tileRow(values: number[], y: number, colors: (index: number) => string, texts?: (index: number) => string) {
  const n = values.length;
  const step = Math.min(36, 244 / Math.max(n, 1));
  const size = Math.min(28, step - 5);
  return values.map((value, i) => {
    const x = 160 + (i - (n - 1) / 2) * step;
    return (
      <g key={i}>
        <rect x={x - size / 2} y={y} width={size} height={size} rx="6" fill={colors(i)} />
        <text x={x} y={y + size / 2 + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
          {texts ? texts(i) : value}
        </text>
      </g>
    );
  });
}

function tileStep(count: number) {
  return Math.min(36, 244 / Math.max(count, 1));
}

function Art({ view, values }: { view: ArrayView; values: number[] }): ReactNode {
  const n = values.length;

  if (view === "rising") {
    const points = chartPoints(values);
    const path = lisIndices(values);
    return (
      <>
        <line x1="22" y1="132" x2="298" y2="132" stroke={LINE} strokeWidth="2" />
        <polyline points={points.map(p => `${p.x},${p.y}`).join(" ")} fill="none"
          stroke="#bcc7ef" strokeWidth="2" strokeDasharray="5 5" />
        {path.length > 1 && (
          <polyline points={path.map(i => `${points[i].x},${points[i].y}`).join(" ")} fill="none"
            stroke={MINT} strokeWidth="4" strokeLinecap="round" />
        )}
        {points.map((point, i) => (
          <g key={i}>
            <circle cx={point.x} cy={point.y} r="12" fill={path.includes(i) ? MINT : BLUE} />
            <text x={point.x} y={point.y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
              {point.value}
            </text>
          </g>
        ))}
      </>
    );
  }

  if (view === "prices") {
    const points = chartPoints(values);
    let buy = 0;
    let sell = 0;
    let best = -Infinity;
    for (let i = 0; i < values.length; i++) {
      for (let j = i + 1; j < values.length; j++) {
        if (values[j] - values[i] > best) {
          best = values[j] - values[i];
          buy = i;
          sell = j;
        }
      }
    }
    return (
      <>
        <line x1="22" y1="132" x2="298" y2="132" stroke={LINE} strokeWidth="2" />
        <polyline points={points.map(p => `${p.x},${p.y}`).join(" ")} fill="none"
          stroke={BLUE} strokeWidth="3" strokeLinejoin="round" />
        {best > 0 && (
          <>
            <line x1={points[buy].x} y1={points[buy].y} x2={points[sell].x} y2={points[sell].y}
              stroke={MINT} strokeWidth="3" strokeDasharray="5 4" />
            <text x={points[buy].x} y={points[buy].y + 26} textAnchor="middle" fontSize="10"
              fontWeight="700" fill={MINT}>Buy</text>
            <text x={points[sell].x} y={points[sell].y - 18} textAnchor="middle" fontSize="10"
              fontWeight="700" fill={PURPLE}>Sell</text>
          </>
        )}
        {points.map((point, i) => (
          <g key={i}>
            <circle cx={point.x} cy={point.y} r="10" fill={i === buy ? MINT : i === sell ? PURPLE : BLUE} />
            <text x={point.x} y={point.y + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">
              {point.value}
            </text>
          </g>
        ))}
      </>
    );
  }

  if (view === "histogram") {
    return (
      <BarLayer values={values} extra={g => {
        const rect = largestRectangle(values);
        if (rect.area <= 0) return null;
        const first = g.bars[rect.start];
        const last = g.bars[rect.end];
        const left = first.x - first.w / 2 - 2;
        const width = last.x + last.w / 2 + 2 - left;
        const height = rect.height * g.unit;
        const top = g.base - height;
        return (
          <>
            <rect x={left} y={top} width={width} height={height} rx="5"
              fill="rgba(11,156,133,.16)" stroke={MINT} strokeWidth="3" />
            <text x={160} y={top - 7} textAnchor="middle" fontSize="10" fontWeight="700" fill={MINT}>
              largest rectangle · {rect.area}
            </text>
          </>
        );
      }} />
    );
  }

  if (view === "rain") {
    return (
      <BarLayer values={values} extra={g => {
        const depths = waterDepths(values);
        return depths.map((depth, i) => {
          if (depth <= 0) return null;
          const bar = g.bars[i];
          const extra = depth * g.unit;
          return (
            <rect key={i} x={bar.x - bar.w / 2} y={bar.top - extra} width={bar.w} height={extra}
              rx="2" fill={WATER} opacity=".62" />
          );
        });
      }} />
    );
  }

  if (view === "minimums") {
    const counts = minimumCounts(values);
    return (
      <BarLayer values={values} colors={i => (i % 2 ? PURPLE : BLUE)}
        extra={g => (
          <>
            {g.bars.map(bar => (
              <text key={bar.index} x={bar.x} y={g.base + 13} textAnchor="middle" fontSize="9"
                fontWeight="700" fill={INK}>{counts[bar.index]}</text>
            ))}
            <text x="160" y="15" textAnchor="middle" fontSize="10" fill={INK}>
              slices sharing each minimum
            </text>
          </>
        )} />
    );
  }

  if (view === "merge") {
    const split = Math.ceil(n / 2);
    return (
      <BarLayer values={values} colors={i => (i < split ? MINT : PURPLE)}
        extra={g => (
          <>
            {[[0, split - 1, MINT, "left run"], [split, n - 1, PURPLE, "right run"]].map(([start, end, color, text]) => {
              const first = g.bars[start as number];
              const last = g.bars[end as number];
              if (!first || !last) return null;
              return (
                <g key={String(text)}>
                  <line x1={first.x - first.w / 2} y1={g.base + 7} x2={last.x + last.w / 2} y2={g.base + 7}
                    stroke={String(color)} strokeWidth="3" />
                  <text x={(first.x + last.x) / 2} y={g.base + 19} textAnchor="middle"
                    fontSize="9" fontWeight="700" fill={String(color)}>{String(text)}</text>
                </g>
              );
            })}
          </>
        )} />
    );
  }

  if (view === "window") {
    const width = Math.min(3, n);
    const first = Math.max(0, Math.floor((n - width) / 2));
    return (
      <BarLayer values={values} extra={g => {
        const start = g.bars[first];
        const end = g.bars[Math.min(n - 1, first + width - 1)];
        if (!start || !end) return null;
        const left = start.x - g.step / 2 + 2;
        const frameWidth = (end.index - start.index) * g.step + g.step - 4;
        return (
          <>
            <rect x={left} y="22" width={frameWidth} height={g.base - 16} rx="10"
              fill="rgba(11,156,133,.10)" stroke={MINT} strokeWidth="3" />
            <text x={left + frameWidth / 2} y="16" textAnchor="middle" fontSize="10"
              fontWeight="700" fill={MINT}>window</text>
          </>
        );
      }} />
    );
  }

  if (view === "shortest") {
    const range = shortestWindow(values);
    return (
      <BarLayer values={values} extra={g => {
        const first = g.bars[range.start];
        const last = g.bars[range.end];
        if (!first || !last) return null;
        const left = first.x - first.w / 2 - 2;
        const width = last.x - first.x + first.w + 4;
        return (
          <>
            <rect x={left} y="34" width={width} height={g.base - 32} rx="8"
              fill="rgba(11,156,133,.14)" stroke={MINT} strokeWidth="3" />
            <text x={160} y="27" textAnchor="middle" fontSize="10" fontWeight="700" fill={MINT}>
              shortest slice with sum at least 7
            </text>
          </>
        );
      }} />
    );
  }

  if (view === "partition") {
    return (
      <BarLayer values={values} colors={i => (i === n - 1 ? GOLD : BLUE)}
        extra={g => (
          <>
            <rect x={g.bars[0].x - g.step / 2 + 2} y="30"
              width={(n - 1) * g.step + g.step - 4} height={g.base - 28} rx="8"
              fill="rgba(138,85,216,.10)" stroke={PURPLE} strokeWidth="3" />
            <text x={g.bars[n - 1].x} y={g.bars[n - 1].top - 8} textAnchor="middle"
              fontSize="10" fontWeight="700" fill={GOLD}>pivot</text>
            <text x="160" y="22" textAnchor="middle" fontSize="10" fontWeight="700" fill={PURPLE}>
              left range / right range
            </text>
          </>
        )} />
    );
  }

  if (view === "split") {
    const split = balancedSplit(values);
    return (
      <BarLayer values={values} colors={i => (i < split ? PURPLE : MINT)}
        extra={g => {
          const boundary = (g.bars[split - 1].x + g.bars[Math.min(split, n - 1)].x) / 2;
          return (
            <>
              <line x1={boundary} y1="18" x2={boundary} y2={g.base + 8}
                stroke={INK} strokeWidth="2" strokeDasharray="4 4" />
              <text x="160" y="14" textAnchor="middle" fontSize="10" fontWeight="700" fill={INK}>
                minimize the larger group
              </text>
            </>
          );
        }} />
    );
  }

  if (view === "heap") {
    const heap = maxHeap(values);
    const nodes = treeNodes(heap.length, 40, 40, 220);
    return (
      <>
        {nodes.map(node => {
          if (node.i === 0) return null;
          const parent = nodes[Math.floor((node.i - 1) / 2)];
          return (
            <line key={`e${node.i}`} x1={parent.x} y1={parent.y} x2={node.x} y2={node.y}
              stroke={LINE} strokeWidth="2.5" />
          );
        })}
        {nodes.map(node => (
          <g key={node.i}>
            <circle cx={node.x} cy={node.y} r="16" fill={node.i === 0 ? GOLD : BLUE} />
            <text x={node.x} y={node.y + 4} textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
              {heap[node.i]}
            </text>
          </g>
        ))}
      </>
    );
  }

  if (view === "segments") {
    const tree = segmentMax(values);
    const total = Math.max(1, 2 * n - 1);
    const nodes = treeNodes(total, 30, 29, 244);
    return (
      <>
        {nodes.map(node => {
          if (node.i === 0) return null;
          const parent = nodes[Math.floor((node.i - 1) / 2)];
          return (
            <line key={`e${node.i}`} x1={parent.x} y1={parent.y} x2={node.x} y2={node.y}
              stroke={LINE} strokeWidth="2" />
          );
        })}
        {nodes.map(node => {
          const j = node.i + 1;
          const included = j === 2 || j === 5;
          const radius = 12;
          return (
            <g key={node.i}>
              <circle cx={node.x} cy={node.y} r={radius} fill={included ? MINT : BLUE} />
              <text x={node.x} y={node.y + 3.5} textAnchor="middle" fontSize="9.5"
                fontWeight="700" fill="#fff">{tree[j]}</text>
            </g>
          );
        })}
      </>
    );
  }

  if (view === "fenwick") {
    const prefix = values.map((_, i) => values.slice(0, i + 1).reduce((sum, value) => sum + value, 0));
    const step = Math.min(34, 240 / Math.max(n, 1));
    const levels = [BLUE, MINT, PURPLE];
    return (
      <>
        {Array.from({ length: n }, (_, index) => {
          const j = index + 1;
          const width = j & -j;
          const level = Math.round(Math.log2(width));
          const x = 160 + (j - width / 2 - (n + 1) / 2) * step;
          const y = 112 - level * 28;
          const boxWidth = width * step - 6;
          return (
            <g key={j}>
              <rect x={x - boxWidth / 2} y={y} width={boxWidth} height="20" rx="5"
                fill={levels[level % levels.length]} />
              <text x={x} y={y + 14} textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#fff">
                {prefix[index]}
              </text>
              <circle cx={x} cy="142" r="7" fill={PALE} />
              <text x={x} y="145" textAnchor="middle" fontSize="8" fontWeight="700" fill={INK}>
                {values[index]}
              </text>
            </g>
          );
        })}
      </>
    );
  }

  if (view === "balloons") {
    const step = Math.min(46, 250 / Math.max(n, 1));
    const peak = Math.max(1, ...values);
    const burst = values.indexOf(Math.max(...values));
    return (
      <>
        {values.map((value, i) => {
          const x = 160 + (i - (n - 1) / 2) * step;
          const radius = 12 + (value / peak) * 12;
          const cy = 104 - radius - (i % 2) * 7;
          if (i === burst) {
            return (
              <g key={i}>
                {Array.from({ length: 8 }, (_, k) => {
                  const angle = (k * Math.PI) / 4;
                  return (
                    <line key={k} x1={x + Math.cos(angle) * 8} y1={cy + Math.sin(angle) * 8}
                      x2={x + Math.cos(angle) * 20} y2={cy + Math.sin(angle) * 20}
                      stroke={GOLD} strokeWidth="3" strokeLinecap="round" />
                  );
                })}
                <text x={x} y={cy + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill={INK}>{value}</text>
                <path d={`M${x} ${cy + 18} q6 12 -2 22 q-8 10 2 18`} fill="none"
                  stroke={LINE} strokeWidth="2" strokeDasharray="3 3" />
              </g>
            );
          }
          const color = i % 2 ? PURPLE : BLUE;
          return (
            <g key={i}>
              <ellipse cx={x} cy={cy} rx={radius * 0.85} ry={radius} fill={color} />
              <path d={`M${x - 4} ${cy + radius + 1} l4 6 l4 -6 z`} fill={color} />
              <path d={`M${x} ${cy + radius + 7} q8 14 -3 24 q-8 10 3 20`} fill="none"
                stroke="#9aa8d4" strokeWidth="2" />
              <text x={x} y={cy + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#fff">{value}</text>
            </g>
          );
        })}
      </>
    );
  }

  if (view === "coins") {
    const step = Math.min(46, 250 / Math.max(n, 1));
    return (
      <>
        {values.map((value, i) => {
          const x = 160 + (i - (n - 1) / 2) * step;
          const edge = i === 0 || i === n - 1;
          return (
            <g key={i}>
              <circle cx={x} cy="74" r="20" fill={GOLD} />
              <circle cx={x} cy="74" r="15" fill="none" stroke={edge ? "#fff1a5" : "#ffe3a3"} strokeWidth="2.5" />
              {edge && <circle cx={x} cy="74" r="21" fill="none" stroke={MINT} strokeWidth="2.5" />}
              <text x={x} y="79" textAnchor="middle" fontSize="12" fontWeight="700" fill={INK}>{value}</text>
              {i === 0 && <text x={x} y="112" textAnchor="middle" fontSize="9" fontWeight="700" fill={MINT}>left</text>}
              {i === n - 1 && <text x={x} y="112" textAnchor="middle" fontSize="9" fontWeight="700" fill={MINT}>right</text>}
            </g>
          );
        })}
        <text x="160" y="134" textAnchor="middle" fontSize="10" fill={INK}>Take a coin from either end</text>
      </>
    );
  }

  if (view === "matrix") {
    const costs = matrixCosts(values);
    return (
      <>
        <Grid count={n}
          fill={(row, col) => ({
            color: row === col ? PALE : row < col ? (row === 0 && col === n - 1 ? GOLD : BLUE) : "#f2f5fe",
            textColor: row === col || row > col ? INK : "#fff",
          })}
          label={(row, col) => (row < col && costs[row]?.[col] !== undefined ? String(costs[row][col]) : undefined)} />
        <text x="160" y="145" textAnchor="middle" fontSize="9" fontWeight="700" fill={INK}>
          interval table · rows = start, columns = end
        </text>
      </>
    );
  }

  if (view === "palindrome") {
    const pal = palindromeTable(values);
    return (
      <>
        <Grid count={n}
          fill={(row, col) => ({
            color: row === col ? PURPLE : row < col && pal[row]?.[col] ? MINT : PALE,
            textColor: row === col || (row < col && pal[row]?.[col]) ? "#fff" : INK,
          })}
          label={(row, col) => (row < col && pal[row]?.[col] ? "✓" : undefined)} />
        <text x="160" y="145" textAnchor="middle" fontSize="9" fontWeight="700" fill={INK}>
          palindromic ranges · green means one piece
        </text>
      </>
    );
  }

  if (view === "pattern") {
    const pattern = [1, 2, 1];
    let offset = -1;
    for (let i = 0; i + pattern.length <= n; i++) {
      if (pattern.every((symbol, j) => values[i + j] === symbol)) {
        offset = i;
        break;
      }
    }
    const columns = Math.max(n, offset + pattern.length, 3);
    const step = tileStep(columns);
    const size = Math.min(28, step - 5);
    const xOf = (col: number) => 160 + (col - (columns - 1) / 2) * step;
    const start = offset >= 0 ? offset : 0;

    return (
      <>
        {values.map((value, i) => (
          <g key={`top${i}`}>
            <rect x={xOf(i) - size / 2} y="36" width={size} height={size} rx="6" fill={BLUE} />
            <text x={xOf(i)} y="54" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{value}</text>
          </g>
        ))}
        {pattern.map((symbol, j) => {
          const matched = offset >= 0 || (start + j < n && values[start + j] === symbol);
          const topX = xOf(start + j);
          return (
            <g key={`bottom${j}`}>
              {matched && (
                <line x1={topX} y1="70" x2={topX} y2="92" stroke={MINT} strokeWidth="2.5" />
              )}
              <rect x={topX - size / 2} y="92" width={size} height={size} rx="6"
                fill={matched ? MINT : PURPLE} />
              <text x={topX} y="110" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">
                {symbol}
              </text>
            </g>
          );
        })}
        <text x="160" y="145" textAnchor="middle" fontSize="9" fontWeight="700" fill={INK}>
          text row follows the pattern row · green = match
        </text>
      </>
    );
  }

  if (view === "prefix") {
    const z = zValues(values);
    const step = tileStep(Math.max(n, 3));
    const xOf = (index: number) => 160 + (index - (n - 1) / 2) * step;
    const longest = z.indexOf(Math.max(0, ...z));
    return (
      <>
        {tileRow(values, 38, () => BLUE)}
        {tileRow(z, 92, i => (z[i] > 0 ? MINT : PALE), i => String(z[i]))}
        {Math.max(0, ...z) > 0 && (
          <path d={`M${xOf(0)} 34 Q${(xOf(0) + xOf(longest)) / 2} 10 ${xOf(longest)} 34`}
            fill="none" stroke={MINT} strokeWidth="2.5" />
        )}
        <text x="160" y="143" textAnchor="middle" fontSize="9" fontWeight="700" fill={INK}>
          prefix vs. start position · green = matching length
        </text>
      </>
    );
  }

  if (view === "mirror") {
    const radii = manacherValues(values);
    const center = radii.indexOf(Math.max(...radii));
    const radius = radii[center] ?? 1;
    const step = tileStep(Math.max(n, 3));
    const size = Math.min(26, step - 5);
    const xOf = (index: number) => 160 + (index - (n - 1) / 2) * step;
    return (
      <>
        {values.map((value, i) => {
          const inside = Math.abs(i - center) < radius;
          const color = i === center ? PURPLE : inside ? MINT : BLUE;
          return (
            <g key={i}>
              <rect x={xOf(i) - size / 2} y="88" width={size} height={size} rx="6" fill={color} />
              <text x={xOf(i)} y="106" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff">{value}</text>
            </g>
          );
        })}
        {Array.from({ length: Math.max(0, radius - 1) }, (_, k) => {
          const distance = k + 1;
          const left = center - distance;
          const right = center + distance;
          if (left < 0 || right >= n) return null;
          const peak = 82 - distance * 12;
          return (
            <path key={k} d={`M${xOf(left)} 84 Q${xOf(center)} ${peak} ${xOf(right)} 84`}
              fill="none" stroke={MINT} strokeWidth="2.5" />
          );
        })}
        <text x="160" y="143" textAnchor="middle" fontSize="9" fontWeight="700" fill={INK}>
          expand around each center · purple = center
        </text>
      </>
    );
  }

  return null;
}

/** Small 2D preview for one algorithm view (used on Library cards). */
export default function ViewThumb({ view, example }: { view: ArrayView; example?: number[] }) {
  const values = example?.length ? example : [3, 1, 4, 1, 5];
  return (
    <div className="lesson-thumb" aria-hidden="true">
      <svg viewBox="0 0 320 155" width="100%" height="100%">
        <Art view={view} values={values} />
      </svg>
    </div>
  );
}
