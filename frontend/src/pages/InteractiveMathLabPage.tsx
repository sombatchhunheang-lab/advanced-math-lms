import React, { useState } from 'react';
import { FlaskConical } from 'lucide-react';
import {
  DecimalPlaceValueChart,
  FractionVisualizer,
  MultiplicationGrid,
  NumberLineTool,
  PercentageGridTool,
} from '../components/lab/LabToolsPart1';
import {
  AlgebraBalanceModel,
  AngleProtractorTool,
  GeometryDrawingTool,
  RatioVisualizer,
  TriangleVisualizer,
} from '../components/lab/LabToolsPart2';
import {
  AreaPerimeterLab,
  CircleVisualizer,
  CoordinatePlaneLab,
  StatisticsChartLab,
  Volume3DLab,
} from '../components/lab/LabToolsPart3';
import { useI18n } from '../contexts/I18nContext';

const LAB_TOOLS = [
  { id: 'fraction', en: 'Fraction Visualizer', km: 'ប្រភាគ (Fraction)', component: FractionVisualizer },
  { id: 'number_line', en: 'Number Line', km: 'បន្ទាត់ចំនួន', component: NumberLineTool },
  { id: 'multiplication', en: 'Multiplication Grid', km: 'តារាងគុណ', component: MultiplicationGrid },
  { id: 'decimal', en: 'Decimal Place-Value', km: 'ខ្ទង់ទសភាគ', component: DecimalPlaceValueChart },
  { id: 'percentage', en: 'Percentage Calculator', km: 'ភាគរយ', component: PercentageGridTool },
  { id: 'ratio', en: 'Ratio Visualizer', km: 'ផលធៀប', component: RatioVisualizer },
  { id: 'algebra', en: 'Algebra Balance Model', km: 'ជញ្ជីងពិជគណិត', component: AlgebraBalanceModel },
  { id: 'drawing', en: 'Geometry Drawing Tool', km: 'គូរធរណីមាត្រ', component: GeometryDrawingTool },
  { id: 'angle', en: 'Angle Protractor', km: 'វាស់មុំ', component: AngleProtractorTool },
  { id: 'triangle', en: 'Triangle Visualizer', km: 'ត្រីកោណ', component: TriangleVisualizer },
  { id: 'circle', en: 'Circle Visualizer', km: 'រង្វង់', component: CircleVisualizer },
  { id: 'area_perim', en: 'Area & Perimeter', km: 'ក្រឡាផ្ទៃ និងបរិមាត្រ', component: AreaPerimeterLab },
  { id: 'volume', en: '3D Volume Builder', km: 'មាឌ 3D', component: Volume3DLab },
  { id: 'coordinate', en: 'Coordinate Plane', km: 'ប្លង់កូអរដោនេ', component: CoordinatePlaneLab },
  { id: 'statistics', en: 'Statistics Charts', km: 'ក្រាហ្វិកស្ថិតិ', component: StatisticsChartLab },
];

export const InteractiveMathLabPage: React.FC = () => {
  const { bi, t } = useI18n();
  const [activeId, setActiveId] = useState(LAB_TOOLS[0].id);
  const current = LAB_TOOLS.find((tool) => tool.id === activeId) || LAB_TOOLS[0];
  const ActiveComponent = current.component;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300">
          <FlaskConical className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold">{t('mathLab')}</h1>
          <p className="text-sm text-slate-500">15 Interactive Mathematics Visualization Tools (Grades 4–7)</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {LAB_TOOLS.map((tool) => (
          <button
            key={tool.id}
            onClick={() => setActiveId(tool.id)}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors border ${
              tool.id === activeId
                ? 'bg-brand-600 text-white border-brand-600 shadow'
                : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {bi(tool.en, tool.km)}
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
        <h2 className="text-lg font-bold mb-4">{bi(current.en, current.km)}</h2>
        <ActiveComponent />
      </div>
    </div>
  );
};
