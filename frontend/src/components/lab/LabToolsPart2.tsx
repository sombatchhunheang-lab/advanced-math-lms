import React, { useState } from 'react';

/* 6. Ratio Visualizer */
export const RatioVisualizer: React.FC = () => {
  const [a, setA] = useState(2);
  const [b, setB] = useState(3);
  const [total, setTotal] = useState(50);

  const unitVal = total / (a + b);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="text-sm font-medium">
          Part A: <span className="font-bold text-brand-600">{a}</span>
          <input type="range" min={1} max={8} value={a} onChange={(e) => setA(Number(e.target.value))} className="w-full mt-1" />
        </label>
        <label className="text-sm font-medium">
          Part B: <span className="font-bold text-emerald-600">{b}</span>
          <input type="range" min={1} max={8} value={b} onChange={(e) => setB(Number(e.target.value))} className="w-full mt-1" />
        </label>
        <label className="text-sm font-medium">
          Total Quantity:
          <input type="number" value={total} onChange={(e) => setTotal(Number(e.target.value) || 0)} className="ml-2 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 w-24" />
        </label>
      </div>

      <div className="space-y-2 p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <span className="w-16 text-xs font-bold">Part A ({a}):</span>
          <div className="flex gap-1">
            {Array.from({ length: a }).map((_, i) => (
              <div key={i} className="w-12 h-8 rounded bg-brand-500 text-white text-xs font-bold flex items-center justify-center">
                {unitVal.toFixed(1)}
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-16 text-xs font-bold">Part B ({b}):</span>
          <div className="flex gap-1">
            {Array.from({ length: b }).map((_, i) => (
              <div key={i} className="w-12 h-8 rounded bg-emerald-500 text-white text-xs font-bold flex items-center justify-center">
                {unitVal.toFixed(1)}
              </div>
            ))}
          </div>
        </div>
        <div className="pt-2 text-sm font-bold">
          Ratio {a}:{b} of {total} → A = {(a * unitVal).toFixed(2)}, B = {(b * unitVal).toFixed(2)}
        </div>
      </div>
    </div>
  );
};

/* 7. Algebra Balance Model */
export const AlgebraBalanceModel: React.FC = () => {
  const [a, setA] = useState(2);
  const [b, setB] = useState(4);
  const [c, setC] = useState(14);

  const x = (c - b) / a;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="text-sm font-medium">
          Coefficient a: <span className="font-bold">{a}</span>
          <input type="range" min={1} max={6} value={a} onChange={(e) => setA(Number(e.target.value))} className="w-full mt-1" />
        </label>
        <label className="text-sm font-medium">
          Constant b: <span className="font-bold">{b}</span>
          <input type="range" min={0} max={15} value={b} onChange={(e) => setB(Number(e.target.value))} className="w-full mt-1" />
        </label>
        <label className="text-sm font-medium">
          Right Side c: <span className="font-bold">{c}</span>
          <input type="range" min={b} max={35} value={c} onChange={(e) => setC(Number(e.target.value))} className="w-full mt-1" />
        </label>
      </div>

      <svg viewBox="0 0 460 170" className="w-full max-w-xl mx-auto bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
        <polygon points="230,130 205,155 255,155" className="fill-slate-600" />
        <line x1="60" y1="100" x2="400" y2="100" stroke="#334155" strokeWidth="5" />
        <line x1="230" y1="100" x2="230" y2="135" stroke="#334155" strokeWidth="5" />

        {/* Left pan: a blocks of x + b */}
        {Array.from({ length: a }).map((_, i) => (
          <g key={i}>
            <rect x={65 + i * 32} y="62" width="28" height="34" rx="5" className="fill-brand-600" />
            <text x={75 + i * 32} y="84" className="fill-white text-[13px] font-bold">x</text>
          </g>
        ))}
        {b > 0 && (
          <g>
            <rect x={65 + a * 32 + 6} y="66" width="38" height="30" rx="5" className="fill-amber-500" />
            <text x={73 + a * 32 + 6} y="86" className="fill-white text-[12px] font-bold">+{b}</text>
          </g>
        )}

        {/* Right pan: c */}
        <rect x="315" y="60" width="70" height="36" rx="6" className="fill-emerald-600" />
        <text x="342" y="83" className="fill-white text-[14px] font-bold">{c}</text>
      </svg>

      <div className="p-3 rounded-xl bg-brand-50 dark:bg-brand-900/30 text-sm font-semibold space-y-1">
        <div>Equation: {a}x + {b} = {c}</div>
        <div>Step 1 (Subtract {b} from both pans): {a}x = {c - b}</div>
        <div className="text-brand-700 dark:text-brand-300 font-bold">Step 2 (Divide by {a}): x = {Number.isInteger(x) ? x : x.toFixed(2)}</div>
      </div>
    </div>
  );
};

/* 8. Geometry Drawing Tool */
export const GeometryDrawingTool: React.FC = () => {
  const [points, setPoints] = useState<Array<{ x: number; y: number }>>([
    { x: 2, y: 2 },
    { x: 8, y: 2 },
    { x: 8, y: 6 },
    { x: 2, y: 6 },
  ]);

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const gx = Math.round(((e.clientX - rect.left) / rect.width) * 12);
    const gy = Math.round(((e.clientY - rect.top) / rect.height) * 8);
    setPoints((prev) => [...prev, { x: Math.max(0, Math.min(12, gx)), y: Math.max(0, Math.min(8, gy)) }]);
  };

  let perimeter = 0;
  let area = 0;
  if (points.length >= 2) {
    for (let i = 0; i < points.length; i++) {
      const p1 = points[i];
      const p2 = points[(i + 1) % points.length];
      perimeter += Math.hypot(p2.x - p1.x, p2.y - p1.y);
      area += p1.x * p2.y - p2.x * p1.y;
    }
    area = Math.abs(area) / 2;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-slate-500">Click anywhere on the grid to add polygon vertices.</span>
        <div className="flex gap-2">
          <button onClick={() => setPoints((p) => p.slice(0, -1))} className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-xs font-semibold">
            Undo Point
          </button>
          <button onClick={() => setPoints([])} className="px-3 py-1 rounded-lg bg-rose-100 text-rose-700 text-xs font-semibold">
            Clear
          </button>
        </div>
      </div>

      <svg
        viewBox="0 0 480 320"
        onClick={handleSvgClick}
        className="w-full max-w-lg mx-auto bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl cursor-crosshair"
      >
        {Array.from({ length: 13 }).map((_, i) => (
          <line key={`v-${i}`} x1={i * 40} y1="0" x2={i * 40} y2="320" stroke="#E2E8F0" strokeWidth="1" />
        ))}
        {Array.from({ length: 9 }).map((_, i) => (
          <line key={`h-${i}`} x1="0" y1={i * 40} x2="480" y2={i * 40} stroke="#E2E8F0" strokeWidth="1" />
        ))}
        {points.length >= 3 && (
          <polygon
            points={points.map((p) => `${p.x * 40},${p.y * 40}`).join(' ')}
            className="fill-brand-500/20 stroke-brand-600"
            strokeWidth="2.5"
          />
        )}
        {points.map((p, idx) => (
          <circle key={idx} cx={p.x * 40} cy={p.y * 40} r="5" className="fill-rose-600" />
        ))}
      </svg>

      <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold flex flex-wrap gap-6 justify-center">
        <span>Vertices: {points.length}</span>
        <span>Perimeter: {perimeter.toFixed(2)} units</span>
        <span>Polygon Area: {area.toFixed(2)} sq units</span>
      </div>
    </div>
  );
};

/* 9. Angle Measurement Tool */
export const AngleProtractorTool: React.FC = () => {
  const [angle, setAngle] = useState(55);
  const rad = (angle * Math.PI) / 180;
  const rx = 200 + 110 * Math.cos(-rad);
  const ry = 160 + 110 * Math.sin(-rad);

  const type =
    angle === 0 ? 'Zero Angle' : angle < 90 ? 'Acute Angle (មុំស្រួច)' : angle === 90 ? 'Right Angle (មុំកែង)' : angle < 180 ? 'Obtuse Angle (មុំទាល)' : 'Straight Angle (មុំរាប)';

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium">
        Angle Measure: <span className="font-bold text-brand-600">{angle}°</span> — <span className="font-semibold text-emerald-600">{type}</span>
        <input type="range" min={0} max={180} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full mt-1" />
      </label>

      <svg viewBox="0 0 400 190" className="w-full max-w-md mx-auto bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
        <path d="M 80 160 A 120 120 0 0 1 320 160" fill="none" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4,4" />
        <line x1="200" y1="160" x2="325" y2="160" stroke="#2563EB" strokeWidth="3.5" />
        <line x1="200" y1="160" x2={rx} y2={ry} stroke="#059669" strokeWidth="3.5" />
        <circle cx="200" cy="160" r="5" className="fill-rose-600" />
        <text x="215" y="135" className="fill-amber-600 text-[14px] font-bold">{angle}°</text>
      </svg>
    </div>
  );
};

/* 10. Triangle Visualization */
export const TriangleVisualizer: React.FC = () => {
  const [base, setBase] = useState(10);
  const [height, setHeight] = useState(6);
  const [apexOffset, setApexOffset] = useState(5);

  const area = 0.5 * base * height;
  const sideA = Math.hypot(apexOffset, height);
  const sideB = Math.hypot(base - apexOffset, height);
  const angA = (Math.atan2(height, apexOffset) * 180) / Math.PI;
  const angB = (Math.atan2(height, base - apexOffset) * 180) / Math.PI;
  const angC = Math.max(0, 180 - angA - angB);

  const bx1 = 60;
  const bx2 = 60 + base * 22;
  const ax = 60 + apexOffset * 22;
  const ay = 170 - height * 15;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="text-sm font-medium">
          Base b: <span className="font-bold">{base}</span>
          <input type="range" min={4} max={14} value={base} onChange={(e) => setBase(Number(e.target.value))} className="w-full mt-1" />
        </label>
        <label className="text-sm font-medium">
          Height h: <span className="font-bold">{height}</span>
          <input type="range" min={2} max={9} value={height} onChange={(e) => setHeight(Number(e.target.value))} className="w-full mt-1" />
        </label>
        <label className="text-sm font-medium">
          Apex Shift: <span className="font-bold">{apexOffset}</span>
          <input type="range" min={1} max={12} value={apexOffset} onChange={(e) => setApexOffset(Number(e.target.value))} className="w-full mt-1" />
        </label>
      </div>

      <svg viewBox="0 0 420 190" className="w-full max-w-lg mx-auto bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
        <polygon points={`${bx1},170 ${bx2},170 ${ax},${ay}`} className="fill-brand-500/20 stroke-brand-600" strokeWidth="2.5" />
        <line x1={ax} y1={ay} x2={ax} y2="170" stroke="#EF4444" strokeWidth="2" strokeDasharray="4,4" />
        <text x={(bx1 + bx2) / 2 - 15} y="185" className="fill-slate-700 dark:fill-slate-200 text-[11px] font-bold">b = {base}</text>
      </svg>

      <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold flex flex-wrap justify-between gap-2">
        <span>Area = ½ × {base} × {height} = <b>{area}</b></span>
        <span>Perimeter ≈ {(base + sideA + sideB).toFixed(2)}</span>
        <span>Angles ≈ {angA.toFixed(0)}° + {angB.toFixed(0)}° + {angC.toFixed(0)}° = 180°</span>
      </div>
    </div>
  );
};
