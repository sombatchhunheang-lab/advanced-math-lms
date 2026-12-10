import React, { useState } from 'react';

/* 1. Fraction Visualizer */
export const FractionVisualizer: React.FC = () => {
  const [num, setNum] = useState(3);
  const [den, setDen] = useState(4);
  const [scale, setScale] = useState(2);

  const safeNum = Math.min(num, den);
  const pct = Math.round((safeNum / den) * 1000) / 10;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="text-sm font-medium">
          Numerator (ភាគយក): <span className="font-bold text-brand-600">{safeNum}</span>
          <input type="range" min={0} max={den} value={safeNum} onChange={(e) => setNum(Number(e.target.value))} className="w-full mt-1" />
        </label>
        <label className="text-sm font-medium">
          Denominator (ភាគបែង): <span className="font-bold text-brand-600">{den}</span>
          <input
            type="range"
            min={1}
            max={12}
            value={den}
            onChange={(e) => {
              const d = Number(e.target.value);
              setDen(d);
              if (num > d) setNum(d);
            }}
            className="w-full mt-1"
          />
        </label>
        <label className="text-sm font-medium">
          Equivalent Scale ×{scale}: <span className="font-bold text-emerald-600">{safeNum * scale}/{den * scale}</span>
          <input type="range" min={1} max={5} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full mt-1" />
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase text-slate-500">Fraction Bar ({safeNum}/{den})</div>
          <div className="flex h-12 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700">
            {Array.from({ length: den }).map((_, i) => (
              <div
                key={i}
                onClick={() => setNum(i + 1)}
                className={`flex-1 border-r last:border-r-0 border-white/60 cursor-pointer transition-colors ${
                  i < safeNum ? 'bg-brand-500 hover:bg-brand-600' : 'bg-slate-200 dark:bg-slate-800 hover:bg-slate-300'
                }`}
              />
            ))}
          </div>
          <div className="text-xs font-bold uppercase text-slate-500 mt-4">Equivalent Bar ({safeNum * scale}/{den * scale})</div>
          <div className="flex h-10 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700">
            {Array.from({ length: den * scale }).map((_, i) => (
              <div
                key={i}
                className={`flex-1 border-r last:border-r-0 border-white/40 ${
                  i < safeNum * scale ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'
                }`}
              />
            ))}
          </div>
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold">
            {safeNum}/{den} = {safeNum * scale}/{den * scale} = {(safeNum / den).toFixed(3)} = {pct}%
          </div>
        </div>

        <svg viewBox="0 0 200 200" className="w-48 h-48 mx-auto">
          {Array.from({ length: den }).map((_, i) => {
            if (den === 1) {
              return <circle key={i} cx="100" cy="100" r="85" className={safeNum === 1 ? 'fill-brand-500' : 'fill-slate-200 dark:fill-slate-700'} />;
            }
            const a1 = (i / den) * 2 * Math.PI - Math.PI / 2;
            const a2 = ((i + 1) / den) * 2 * Math.PI - Math.PI / 2;
            const x1 = 100 + 85 * Math.cos(a1);
            const y1 = 100 + 85 * Math.sin(a1);
            const x2 = 100 + 85 * Math.cos(a2);
            const y2 = 100 + 85 * Math.sin(a2);
            const largeArc = 1 / den > 0.5 ? 1 : 0;
            return (
              <path
                key={i}
                d={`M 100 100 L ${x1} ${y1} A 85 85 0 ${largeArc} 1 ${x2} ${y2} Z`}
                className={`${i < safeNum ? 'fill-brand-500' : 'fill-slate-200 dark:fill-slate-800'} stroke-white dark:stroke-slate-900 cursor-pointer`}
                strokeWidth="2"
                onClick={() => setNum(i + 1)}
              />
            );
          })}
        </svg>
      </div>
    </div>
  );
};

/* 2. Number Line Tool */
export const NumberLineTool: React.FC = () => {
  const [start, setStart] = useState(-2);
  const [jump, setJump] = useState(5);
  const end = start + jump;

  const toX = (n: number) => 30 + ((n + 10) / 20) * 540;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="text-sm font-medium">
          Start Position: <span className="font-bold text-brand-600">{start}</span>
          <input type="range" min={-8} max={8} value={start} onChange={(e) => setStart(Number(e.target.value))} className="w-full mt-1" />
        </label>
        <label className="text-sm font-medium">
          Jump (Add / Subtract): <span className="font-bold text-emerald-600">{jump >= 0 ? `+${jump}` : jump}</span>
          <input type="range" min={-8} max={8} value={jump} onChange={(e) => setJump(Number(e.target.value))} className="w-full mt-1" />
        </label>
      </div>

      <svg viewBox="0 0 600 150" className="w-full bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
        <line x1="20" y1="95" x2="580" y2="95" stroke="#64748B" strokeWidth="2.5" />
        {Array.from({ length: 21 }).map((_, idx) => {
          const n = idx - 10;
          const x = toX(n);
          return (
            <g key={n}>
              <line x1={x} y1={n === 0 ? 80 : 88} x2={x} y2={n === 0 ? 110 : 102} stroke={n === 0 ? '#EF4444' : '#64748B'} strokeWidth={n === 0 ? 2.5 : 1.5} />
              <text x={x - 5} y="125" className="fill-slate-600 dark:fill-slate-300 text-[10px] font-semibold">
                {n}
              </text>
            </g>
          );
        })}
        {(() => {
          const sx = toX(start);
          const ex = toX(Math.max(-10, Math.min(10, end)));
          const midX = (sx + ex) / 2;
          return (
            <g>
              <path d={`M ${sx} 88 Q ${midX} 20 ${ex} 88`} fill="none" stroke="#2563EB" strokeWidth="3" />
              <circle cx={sx} cy="95" r="6" className="fill-amber-500" />
              <circle cx={ex} cy="95" r="7" className="fill-emerald-600" />
              <text x={midX - 18} y="42" className="fill-brand-600 text-[13px] font-bold">
                {jump >= 0 ? `+${jump}` : jump}
              </text>
            </g>
          );
        })()}
      </svg>

      <div className="p-3 rounded-xl bg-brand-50 dark:bg-brand-900/30 text-sm font-bold text-center">
        {start} {jump >= 0 ? `+ ${jump}` : `− ${Math.abs(jump)}`} = {end}
      </div>
    </div>
  );
};

/* 3. Multiplication Grid */
export const MultiplicationGrid: React.FC = () => {
  const [rows, setRows] = useState(4);
  const [cols, setCols] = useState(6);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="text-sm font-medium">
          Rows (ជួរដេក): <span className="font-bold text-brand-600">{rows}</span>
          <input type="range" min={1} max={12} value={rows} onChange={(e) => setRows(Number(e.target.value))} className="w-full mt-1" />
        </label>
        <label className="text-sm font-medium">
          Columns (ជួរឈរ): <span className="font-bold text-brand-600">{cols}</span>
          <input type="range" min={1} max={12} value={cols} onChange={(e) => setCols(Number(e.target.value))} className="w-full mt-1" />
        </label>
      </div>

      <div className="overflow-x-auto">
        <div className="inline-grid gap-1 p-3 bg-slate-100 dark:bg-slate-900 rounded-xl" style={{ gridTemplateColumns: `repeat(12, minmax(26px, 32px))` }}>
          {Array.from({ length: 12 }).map((_, rIdx) =>
            Array.from({ length: 12 }).map((__, cIdx) => {
              const r = rIdx + 1;
              const c = cIdx + 1;
              const active = r <= rows && c <= cols;
              const corner = r === rows && c === cols;
              return (
                <button
                  key={`${r}-${c}`}
                  onClick={() => {
                    setRows(r);
                    setCols(c);
                  }}
                  className={`h-7 text-[11px] font-bold rounded transition-colors ${
                    corner
                      ? 'bg-amber-500 text-white ring-2 ring-amber-300'
                      : active
                      ? 'bg-brand-500 text-white'
                      : 'bg-white dark:bg-slate-800 text-slate-400 hover:bg-slate-200'
                  }`}
                >
                  {r * c}
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-sm font-bold">
        Area Array: {rows} × {cols} = {rows * cols} square units
      </div>
    </div>
  );
};

/* 4. Decimal Place-Value Chart */
export const DecimalPlaceValueChart: React.FC = () => {
  const [value, setValue] = useState('342.68');
  const parsed = Number(value);
  const valid = Number.isFinite(parsed);
  const formatted = valid ? Math.abs(parsed).toFixed(3).padStart(8, '0') : '0000.000';
  const [intPart, decPart] = formatted.split('.');
  const digits = [
    { label: 'Thousands (1000)', d: intPart[intPart.length - 4] || '0', color: 'bg-purple-100 dark:bg-purple-900/40' },
    { label: 'Hundreds (100)', d: intPart[intPart.length - 3] || '0', color: 'bg-blue-100 dark:bg-blue-900/40' },
    { label: 'Tens (10)', d: intPart[intPart.length - 2] || '0', color: 'bg-cyan-100 dark:bg-cyan-900/40' },
    { label: 'Ones (1)', d: intPart[intPart.length - 1] || '0', color: 'bg-emerald-100 dark:bg-emerald-900/40' },
    { label: 'Tenths (0.1)', d: decPart[0] || '0', color: 'bg-amber-100 dark:bg-amber-900/40' },
    { label: 'Hundredths (0.01)', d: decPart[1] || '0', color: 'bg-orange-100 dark:bg-orange-900/40' },
    { label: 'Thousandths (0.001)', d: decPart[2] || '0', color: 'bg-rose-100 dark:bg-rose-900/40' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm font-semibold">Enter Decimal Number:</label>
        <input
          type="number"
          step="0.001"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
        />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {digits.map((col) => (
          <div key={col.label} className={`p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-center ${col.color}`}>
            <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">{col.label}</div>
            <div className="text-3xl font-extrabold mt-2">{col.d}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* 5. Percentage Grid & Calculator */
export const PercentageGridTool: React.FC = () => {
  const [pct, setPct] = useState(35);
  const [whole, setWhole] = useState(200);
  const part = Math.round((pct / 100) * whole * 100) / 100;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="text-sm font-medium">
          Percentage: <span className="font-bold text-brand-600">{pct}%</span>
          <input type="range" min={0} max={100} value={pct} onChange={(e) => setPct(Number(e.target.value))} className="w-full mt-1" />
        </label>
        <label className="text-sm font-medium">
          Whole Amount:
          <input
            type="number"
            value={whole}
            onChange={(e) => setWhole(Number(e.target.value) || 0)}
            className="ml-2 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 w-28"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div className="grid grid-cols-10 gap-1 max-w-xs mx-auto">
          {Array.from({ length: 100 }).map((_, i) => (
            <button
              key={i}
              onClick={() => setPct(i + 1)}
              className={`w-6 h-6 rounded-sm transition-colors ${
                i < pct ? 'bg-brand-500 hover:bg-brand-600' : 'bg-slate-200 dark:bg-slate-800'
              }`}
              title={`${i + 1}%`}
            />
          ))}
        </div>
        <div className="space-y-2 p-4 rounded-xl bg-slate-100 dark:bg-slate-800/70 text-sm">
          <div>Fraction: <span className="font-bold">{pct}/100</span></div>
          <div>Decimal: <span className="font-bold">{(pct / 100).toFixed(2)}</span></div>
          <div className="text-lg font-extrabold text-brand-600">
            {pct}% of {whole} = {part}
          </div>
        </div>
      </div>
    </div>
  );
};
