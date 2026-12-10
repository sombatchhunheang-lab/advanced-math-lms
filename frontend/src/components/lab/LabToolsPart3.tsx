import React, { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

/* 11. Circle Visualization */
export const CircleVisualizer: React.FC = () => {
  const [r, setR] = useState(5);
  const d = 2 * r;
  const c = 2 * Math.PI * r;
  const a = Math.PI * r * r;

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium">
        Radius (r): <span className="font-bold text-brand-600">{r} cm</span>
        <input type="range" min={1} max={10} step={0.5} value={r} onChange={(e) => setR(Number(e.target.value))} className="w-full mt-1" />
      </label>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <svg viewBox="0 0 220 220" className="w-48 h-48 mx-auto bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
          <circle cx="110" cy="110" r={r * 9} className="fill-sky-500/20 stroke-sky-600" strokeWidth="2.5" />
          <line x1="110" y1="110" x2={110 + r * 9} y2="110" stroke="#E11D48" strokeWidth="2.5" />
          <circle cx="110" cy="110" r="3.5" className="fill-rose-600" />
          <text x={110 + (r * 9) / 2 - 8} y="103" className="fill-rose-600 text-[12px] font-bold">r={r}</text>
        </svg>

        <div className="space-y-2 p-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold">
          <div>Diameter (d = 2r): <span className="font-bold">{d} cm</span></div>
          <div>Circumference (2πr): <span className="font-bold text-sky-600">{c.toFixed(2)} cm</span></div>
          <div>Area (πr²): <span className="font-bold text-emerald-600">{a.toFixed(2)} cm²</span></div>
        </div>
      </div>
    </div>
  );
};

/* 12. Area & Perimeter Calculator */
export const AreaPerimeterLab: React.FC = () => {
  const [length, setLength] = useState(7);
  const [width, setWidth] = useState(4);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="text-sm font-medium">
          Length: <span className="font-bold text-brand-600">{length}</span>
          <input type="range" min={1} max={12} value={length} onChange={(e) => setLength(Number(e.target.value))} className="w-full mt-1" />
        </label>
        <label className="text-sm font-medium">
          Width: <span className="font-bold text-emerald-600">{width}</span>
          <input type="range" min={1} max={10} value={width} onChange={(e) => setWidth(Number(e.target.value))} className="w-full mt-1" />
        </label>
      </div>

      <div className="overflow-x-auto flex justify-center p-4 bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${length}, 26px)` }}>
          {Array.from({ length: length * width }).map((_, i) => (
            <div key={i} className="w-6 h-6 bg-brand-500/80 border border-white/50 rounded-sm" />
          ))}
        </div>
      </div>

      <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold flex flex-wrap justify-around gap-2">
        <span>Area = {length} × {width} = {length * width} sq units</span>
        <span>Perimeter = 2({length} + {width}) = {2 * (length + width)} units</span>
      </div>
    </div>
  );
};

/* 13. Volume 3D Visualization */
export const Volume3DLab: React.FC = () => {
  const [l, setL] = useState(4);
  const [w, setW] = useState(3);
  const [h, setH] = useState(2);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="text-sm font-medium">
          Length (l): <span className="font-bold">{l}</span>
          <input type="range" min={1} max={6} value={l} onChange={(e) => setL(Number(e.target.value))} className="w-full mt-1" />
        </label>
        <label className="text-sm font-medium">
          Width (w): <span className="font-bold">{w}</span>
          <input type="range" min={1} max={6} value={w} onChange={(e) => setW(Number(e.target.value))} className="w-full mt-1" />
        </label>
        <label className="text-sm font-medium">
          Height (h): <span className="font-bold">{h}</span>
          <input type="range" min={1} max={6} value={h} onChange={(e) => setH(Number(e.target.value))} className="w-full mt-1" />
        </label>
      </div>

      <svg viewBox="0 0 380 200" className="w-full max-w-md mx-auto bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
        {(() => {
          const px = 90;
          const py = 150;
          const dx = l * 26;
          const dy = h * 18;
          const ox = w * 14;
          const oy = w * 10;
          return (
            <g>
              <rect x={px} y={py - dy} width={dx} height={dy} className="fill-brand-500/35 stroke-brand-700" strokeWidth="2" />
              <polygon
                points={`${px},${py - dy} ${px + ox},${py - dy - oy} ${px + dx + ox},${py - dy - oy} ${px + dx},${py - dy}`}
                className="fill-brand-400/45 stroke-brand-700"
                strokeWidth="2"
              />
              <polygon
                points={`${px + dx},${py - dy} ${px + dx + ox},${py - dy - oy} ${px + dx + ox},${py - oy} ${px + dx},${py}`}
                className="fill-brand-700/40 stroke-brand-700"
                strokeWidth="2"
              />
              <text x={px + dx / 2 - 15} y={py + 18} className="fill-slate-700 dark:fill-slate-200 text-[12px] font-bold">l={l}</text>
              <text x={px + dx + ox + 8} y={py - dy / 2} className="fill-slate-700 dark:fill-slate-200 text-[12px] font-bold">h={h}</text>
            </g>
          );
        })()}
      </svg>

      <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-sm font-bold text-center">
        Volume = {l} × {w} × {h} = {l * w * h} cubic units | Surface Area = {2 * (l * w + l * h + w * h)} sq units
      </div>
    </div>
  );
};

/* 14. Coordinate Plane */
export const CoordinatePlaneLab: React.FC = () => {
  const [x1, setX1] = useState(1);
  const [y1, setY1] = useState(2);
  const [x2, setX2] = useState(5);
  const [y2, setY2] = useState(5);

  const toPx = (x: number, y: number) => ({ px: 160 + x * 20, py: 160 - y * 20 });
  const p1 = toPx(x1, y1);
  const p2 = toPx(x2, y2);
  const dist = Math.hypot(x2 - x1, y2 - y1);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
        <label>A.x: <input type="number" min={-7} max={7} value={x1} onChange={(e) => setX1(Number(e.target.value))} className="w-16 ml-1 px-2 py-1 rounded border dark:bg-slate-900" /></label>
        <label>A.y: <input type="number" min={-7} max={7} value={y1} onChange={(e) => setY1(Number(e.target.value))} className="w-16 ml-1 px-2 py-1 rounded border dark:bg-slate-900" /></label>
        <label>B.x: <input type="number" min={-7} max={7} value={x2} onChange={(e) => setX2(Number(e.target.value))} className="w-16 ml-1 px-2 py-1 rounded border dark:bg-slate-900" /></label>
        <label>B.y: <input type="number" min={-7} max={7} value={y2} onChange={(e) => setY2(Number(e.target.value))} className="w-16 ml-1 px-2 py-1 rounded border dark:bg-slate-900" /></label>
      </div>

      <svg viewBox="0 0 320 320" className="w-72 h-72 mx-auto bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
        {Array.from({ length: 15 }).map((_, i) => {
          const pos = 20 + i * 20;
          return (
            <g key={i}>
              <line x1={pos} y1="0" x2={pos} y2="320" stroke="#E2E8F0" strokeWidth="1" />
              <line x1="0" y1={pos} x2="320" y2={pos} stroke="#E2E8F0" strokeWidth="1" />
            </g>
          );
        })}
        <line x1="0" y1="160" x2="320" y2="160" stroke="#475569" strokeWidth="2" />
        <line x1="160" y1="0" x2="160" y2="320" stroke="#475569" strokeWidth="2" />
        <line x1={p1.px} y1={p1.py} x2={p2.px} y2={p2.py} stroke="#2563EB" strokeWidth="2.5" />
        <circle cx={p1.px} cy={p1.py} r="5" className="fill-rose-600" />
        <circle cx={p2.px} cy={p2.py} r="5" className="fill-emerald-600" />
        <text x={p1.px + 6} y={p1.py - 6} className="fill-rose-600 text-[11px] font-bold">A({x1},{y1})</text>
        <text x={p2.px + 6} y={p2.py - 6} className="fill-emerald-600 text-[11px] font-bold">B({x2},{y2})</text>
      </svg>

      <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold text-center">
        Midpoint = ({((x1 + x2) / 2).toFixed(1)}, {((y1 + y2) / 2).toFixed(1)})  |  Distance = {dist.toFixed(2)} units
      </div>
    </div>
  );
};

/* 15. Basic Statistics Charts */
export const StatisticsChartLab: React.FC = () => {
  const [raw, setRaw] = useState('6, 8, 10, 8, 12, 14');
  const nums = raw
    .split(/[,;\s]+/)
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isFinite(n));

  const sorted = [...nums].sort((a, b) => a - b);
  const sum = nums.reduce((s, n) => s + n, 0);
  const mean = nums.length ? sum / nums.length : 0;
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length === 0 ? 0 : sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const range = sorted.length ? sorted[sorted.length - 1] - sorted[0] : 0;

  const freq = new Map<number, number>();
  let maxF = 0;
  nums.forEach((n) => {
    const f = (freq.get(n) || 0) + 1;
    freq.set(n, f);
    if (f > maxF) maxF = f;
  });
  const modes = maxF > 1 ? [...freq.entries()].filter(([, f]) => f === maxF).map(([v]) => v).join(', ') : 'None';

  const chartData = nums.map((val, idx) => ({ item: `#${idx + 1}`, value: val }));

  return (
    <div className="space-y-4">
      <div>
        <label className="block text-sm font-semibold mb-1">Enter Numbers (comma-separated):</label>
        <input
          type="text"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
        <div className="p-3 rounded-xl bg-brand-50 dark:bg-brand-900/30"><div className="text-xs text-slate-500">Mean</div><div className="text-xl font-bold">{mean.toFixed(2)}</div></div>
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/30"><div className="text-xs text-slate-500">Median</div><div className="text-xl font-bold">{median}</div></div>
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/30"><div className="text-xs text-slate-500">Mode</div><div className="text-xl font-bold">{modes}</div></div>
        <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-900/30"><div className="text-xs text-slate-500">Range</div><div className="text-xl font-bold">{range}</div></div>
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="item" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="value" fill="#3f6bfa" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
