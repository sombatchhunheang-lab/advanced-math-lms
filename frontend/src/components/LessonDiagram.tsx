import React from 'react';

interface LessonDiagramProps {
  diagramType: string;
  gradeLevel?: number;
  title?: string;
}

export const LessonDiagram: React.FC<LessonDiagramProps> = ({ diagramType, gradeLevel = 5, title }) => {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4">
      <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
        <span>Visual Concept Diagram {title ? `• ${title}` : ''}</span>
        <span className="rounded bg-brand-100 dark:bg-brand-900/40 px-2 py-0.5 text-brand-700 dark:text-brand-300">
          Grade {gradeLevel}
        </span>
      </div>
      <svg viewBox="0 0 420 150" className="w-full max-w-lg mx-auto h-36">
        {diagramType === 'fraction_bar' && (
          <g>
            <text x="20" y="25" className="fill-slate-600 dark:fill-slate-300 text-[12px] font-semibold">
              Fraction Equivalence & Parts of a Whole
            </text>
            {[0, 1, 2, 3].map((i) => (
              <rect
                key={i}
                x={20 + i * 95}
                y="40"
                width="92"
                height="34"
                rx="4"
                className={i < 3 ? 'fill-brand-500 stroke-brand-700' : 'fill-slate-200 dark:fill-slate-700 stroke-slate-400'}
                strokeWidth="1.5"
              />
            ))}
            <text x="150" y="95" className="fill-brand-700 dark:fill-brand-300 text-[13px] font-bold">
              3 / 4 = 6 / 8 = 75%
            </text>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <rect
                key={i}
                x={20 + i * 47.5}
                y="108"
                width="45"
                height="26"
                rx="3"
                className={i < 6 ? 'fill-emerald-500 stroke-emerald-700' : 'fill-slate-200 dark:fill-slate-700 stroke-slate-400'}
                strokeWidth="1.2"
              />
            ))}
          </g>
        )}

        {diagramType === 'triangle_area' && (
          <g>
            <polygon points="60,125 320,125 180,28" className="fill-brand-500/20 stroke-brand-600" strokeWidth="2.5" />
            <line x1="180" y1="28" x2="180" y2="125" stroke="#EF4444" strokeWidth="2" strokeDasharray="5,4" />
            <rect x="180" y="113" width="12" height="12" fill="none" stroke="#EF4444" strokeWidth="1.5" />
            <text x="188" y="82" className="fill-rose-600 text-[12px] font-bold">h (height)</text>
            <text x="175" y="143" className="fill-brand-700 dark:fill-brand-300 text-[12px] font-bold">b (base)</text>
            <text x="275" y="55" className="fill-slate-700 dark:fill-slate-200 text-[12px] font-semibold">A = ½ × b × h</text>
          </g>
        )}

        {diagramType === 'circle_radius' && (
          <g>
            <circle cx="150" cy="75" r="56" className="fill-sky-500/15 stroke-sky-600" strokeWidth="2.5" />
            <circle cx="150" cy="75" r="3.5" className="fill-rose-600" />
            <line x1="150" y1="75" x2="206" y2="75" stroke="#E11D48" strokeWidth="2.5" />
            <text x="170" y="68" className="fill-rose-600 text-[12px] font-bold">r</text>
            <text x="235" y="60" className="fill-slate-700 dark:fill-slate-200 text-[12px] font-semibold">C = 2πr</text>
            <text x="235" y="86" className="fill-slate-700 dark:fill-slate-200 text-[12px] font-semibold">A = πr²</text>
            <text x="235" y="112" className="fill-slate-500 text-[11px]">d = 2r</text>
          </g>
        )}

        {diagramType === 'algebra_balance' && (
          <g>
            <polygon points="210,132 190,145 230,145" className="fill-slate-600" />
            <line x1="70" y1="92" x2="350" y2="92" stroke="#334155" strokeWidth="4" />
            <line x1="210" y1="92" x2="210" y2="132" stroke="#334155" strokeWidth="4" />
            <rect x="85" y="52" width="44" height="36" rx="6" className="fill-brand-600" />
            <text x="101" y="75" className="fill-white text-[13px] font-bold">2x</text>
            <rect x="135" y="58" width="38" height="30" rx="6" className="fill-amber-500" />
            <text x="147" y="78" className="fill-white text-[12px] font-bold">+5</text>
            <rect x="275" y="52" width="54" height="36" rx="6" className="fill-emerald-600" />
            <text x="294" y="75" className="fill-white text-[13px] font-bold">15</text>
            <text x="195" y="34" className="fill-slate-700 dark:fill-slate-200 text-[13px] font-bold">2x + 5 = 15 → x = 5</text>
          </g>
        )}

        {diagramType === 'angle_protractor' && (
          <g>
            <path d="M 110 120 A 80 80 0 0 1 270 120" fill="none" stroke="#94A3B8" strokeWidth="2" strokeDasharray="3,3" />
            <line x1="190" y1="120" x2="300" y2="120" stroke="#2563EB" strokeWidth="3" />
            <line x1="190" y1="120" x2="260" y2="45" stroke="#059669" strokeWidth="3" />
            <path d="M 225 120 A 35 35 0 0 0 213 94" fill="none" stroke="#F59E0B" strokeWidth="2.5" />
            <text x="232" y="103" className="fill-amber-600 text-[12px] font-bold">48° (Acute)</text>
          </g>
        )}

        {diagramType === 'cuboid_3d' && (
          <g>
            <rect x="115" y="45" width="120" height="75" className="fill-brand-500/20 stroke-brand-600" strokeWidth="2" />
            <polygon points="115,45 155,20 275,20 235,45" className="fill-brand-400/25 stroke-brand-600" strokeWidth="2" />
            <polygon points="235,45 275,20 275,95 235,120" className="fill-brand-600/25 stroke-brand-600" strokeWidth="2" />
            <text x="165" y="138" className="fill-slate-700 dark:fill-slate-200 text-[12px] font-bold">V = l × w × h</text>
          </g>
        )}

        {diagramType === 'bar_chart' && (
          <g>
            <line x1="55" y1="125" x2="360" y2="125" stroke="#64748B" strokeWidth="2" />
            <line x1="55" y1="20" x2="55" y2="125" stroke="#64748B" strokeWidth="2" />
            <rect x="85" y="65" width="42" height="60" rx="3" className="fill-brand-500" />
            <rect x="155" y="40" width="42" height="85" rx="3" className="fill-emerald-500" />
            <rect x="225" y="55" width="42" height="70" rx="3" className="fill-amber-500" />
            <rect x="295" y="30" width="42" height="95" rx="3" className="fill-sky-500" />
            <text x="145" y="142" className="fill-slate-600 dark:fill-slate-300 text-[11px] font-semibold">Mean • Median • Mode</text>
          </g>
        )}

        {diagramType === 'ratio_tape' && (
          <g>
            <text x="40" y="42" className="fill-slate-700 dark:fill-slate-200 text-[12px] font-semibold">Part A (2 units):</text>
            <rect x="165" y="25" width="60" height="26" className="fill-brand-500 stroke-white" strokeWidth="2" />
            <rect x="225" y="25" width="60" height="26" className="fill-brand-500 stroke-white" strokeWidth="2" />
            <text x="40" y="92" className="fill-slate-700 dark:fill-slate-200 text-[12px] font-semibold">Part B (3 units):</text>
            <rect x="165" y="75" width="60" height="26" className="fill-emerald-500 stroke-white" strokeWidth="2" />
            <rect x="225" y="75" width="60" height="26" className="fill-emerald-500 stroke-white" strokeWidth="2" />
            <rect x="285" y="75" width="60" height="26" className="fill-emerald-500 stroke-white" strokeWidth="2" />
            <text x="165" y="130" className="fill-slate-600 dark:fill-slate-300 text-[12px] font-bold">Ratio A : B = 2 : 3</text>
          </g>
        )}

        {['rectangle_grid', 'number_line'].includes(diagramType) && (
          <g>
            {diagramType === 'rectangle_grid' ? (
              <>
                {[0, 1, 2, 3, 4].map((c) =>
                  [0, 1, 2].map((r) => (
                    <rect
                      key={`${c}-${r}`}
                      x={95 + c * 40}
                      y={25 + r * 30}
                      width="38"
                      height="28"
                      className="fill-brand-500/20 stroke-brand-600"
                      strokeWidth="1.5"
                    />
                  ))
                )}
                <text x="155" y="136" className="fill-slate-700 dark:fill-slate-200 text-[12px] font-bold">
                  5 × 3 = 15 square units
                </text>
              </>
            ) : (
              <>
                <line x1="30" y1="80" x2="390" y2="80" stroke="#334155" strokeWidth="2.5" />
                {[-3, -2, -1, 0, 1, 2, 3, 4, 5].map((n, idx) => (
                  <g key={n}>
                    <line x1={45 + idx * 41} y1="72" x2={45 + idx * 41} y2="88" stroke="#334155" strokeWidth="2" />
                    <text x={40 + idx * 41} y="106" className="fill-slate-700 dark:fill-slate-200 text-[12px] font-semibold">
                      {n}
                    </text>
                  </g>
                ))}
                <path d="M 168 70 Q 209 30 250 70" fill="none" stroke="#2563EB" strokeWidth="2.5" />
                <text x="195" y="38" className="fill-brand-600 text-[12px] font-bold">+2</text>
              </>
            )}
          </g>
        )}
      </svg>
    </div>
  );
};
