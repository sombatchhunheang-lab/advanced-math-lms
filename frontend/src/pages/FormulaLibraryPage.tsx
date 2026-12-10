import React, { useEffect, useState } from 'react';
import { Calculator, Search, Sigma } from 'lucide-react';
import { MathFormula } from '../components/MathFormula';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest } from '../lib/api';

interface FormulaItem {
  id: string;
  code: string;
  category: string;
  name_en: string;
  name_km: string;
  expression_latex: string;
  expression_plain: string;
  variables: Array<{ symbol: string; nameEn: string; nameKm: string; meaningEn: string; meaningKm: string }>;
  explanation_en: string;
  explanation_km: string;
  conditions_en: string;
  conditions_km: string;
  applicable_grades: number[];
  related_topics: string[];
  calculator_key: string;
  examples: Array<{
    id: string;
    title_en: string;
    title_km: string;
    problem_en: string;
    problem_km: string;
    steps_en: string[];
    steps_km: string[];
    final_answer_en: string;
  }>;
}

const CALCULATOR_INPUTS: Record<string, Array<{ key: string; label: string; placeholder: string }>> = {
  arithmetic_add: [{ key: 'a', label: 'a', placeholder: '25' }, { key: 'b', label: 'b', placeholder: '17' }],
  arithmetic_sub: [{ key: 'a', label: 'a', placeholder: '100' }, { key: 'b', label: 'b', placeholder: '38' }],
  arithmetic_mul: [{ key: 'a', label: 'a', placeholder: '12' }, { key: 'b', label: 'b', placeholder: '8' }],
  arithmetic_div: [{ key: 'a', label: 'a', placeholder: '144' }, { key: 'b', label: 'b', placeholder: '12' }],
  order_of_operations: [{ key: 'expression', label: 'Expression', placeholder: '4 + 3 * (10 - 6)' }],
  fraction_add: [{ key: 'a', label: 'a', placeholder: '1' }, { key: 'b', label: 'b', placeholder: '3' }, { key: 'c', label: 'c', placeholder: '1' }, { key: 'd', label: 'd', placeholder: '4' }],
  fraction_sub: [{ key: 'a', label: 'a', placeholder: '5' }, { key: 'b', label: 'b', placeholder: '6' }, { key: 'c', label: 'c', placeholder: '1' }, { key: 'd', label: 'd', placeholder: '3' }],
  fraction_mul: [{ key: 'a', label: 'a', placeholder: '2' }, { key: 'b', label: 'b', placeholder: '3' }, { key: 'c', label: 'c', placeholder: '3' }, { key: 'd', label: 'd', placeholder: '4' }],
  fraction_div: [{ key: 'a', label: 'a', placeholder: '3' }, { key: 'b', label: 'b', placeholder: '4' }, { key: 'c', label: 'c', placeholder: '1' }, { key: 'd', label: 'd', placeholder: '2' }],
  equivalent_fraction: [{ key: 'a', label: 'a', placeholder: '2' }, { key: 'b', label: 'b', placeholder: '3' }, { key: 'k', label: 'Multiplier k', placeholder: '4' }],
  percentage_basic: [{ key: 'part', label: 'Part', placeholder: '18' }, { key: 'whole', label: 'Whole', placeholder: '25' }],
  percentage_change: [{ key: 'original', label: 'Original', placeholder: '200' }, { key: 'newVal', label: 'New', placeholder: '250' }],
  percentage_of_number: [{ key: 'rate', label: 'Rate %', placeholder: '15' }, { key: 'number', label: 'Number', placeholder: '80' }],
  rectangle_area: [{ key: 'length', label: 'Length', placeholder: '15' }, { key: 'width', label: 'Width', placeholder: '8' }],
  rectangle_perimeter: [{ key: 'length', label: 'Length', placeholder: '12' }, { key: 'width', label: 'Width', placeholder: '5' }],
  square_area: [{ key: 'side', label: 'Side', placeholder: '9' }],
  square_perimeter: [{ key: 'side', label: 'Side', placeholder: '7' }],
  triangle_area: [{ key: 'base', label: 'Base', placeholder: '10' }, { key: 'height', label: 'Height', placeholder: '6' }],
  circle_area: [{ key: 'radius', label: 'Radius r', placeholder: '7' }],
  circle_circumference: [{ key: 'radius', label: 'Radius r', placeholder: '10' }],
  cuboid_volume: [{ key: 'length', label: 'Length', placeholder: '4' }, { key: 'width', label: 'Width', placeholder: '3' }, { key: 'height', label: 'Height', placeholder: '2' }],
  cube_volume: [{ key: 'side', label: 'Side', placeholder: '5' }],
  stats_mean: [{ key: 'values', label: 'Numbers (comma-separated)', placeholder: '8, 10, 6, 12' }],
  stats_median: [{ key: 'values', label: 'Numbers (comma-separated)', placeholder: '12, 5, 9, 15, 7' }],
  stats_mode: [{ key: 'values', label: 'Numbers (comma-separated)', placeholder: '36, 37, 37, 38, 37' }],
  stats_range: [{ key: 'values', label: 'Numbers (comma-separated)', placeholder: '24, 29, 33, 27' }],
  algebra_distributive: [{ key: 'a', label: 'a', placeholder: '3' }, { key: 'b', label: 'b', placeholder: '2' }, { key: 'c', label: 'c', placeholder: '5' }],
  linear_equation: [{ key: 'a', label: 'a', placeholder: '2' }, { key: 'b', label: 'b', placeholder: '5' }, { key: 'c', label: 'c', placeholder: '15' }],
  algebra_substitution: [{ key: 'a', label: 'a', placeholder: '4' }, { key: 'b', label: 'b', placeholder: '-3' }, { key: 'x', label: 'x', placeholder: '5' }],
  algebra_inequality: [{ key: 'a', label: 'a', placeholder: '3' }, { key: 'b', label: 'b', placeholder: '-2' }, { key: 'c', label: 'c', placeholder: '10' }],
  fin_profit: [{ key: 'sellingPrice', label: 'Selling Price', placeholder: '5000' }, { key: 'costPrice', label: 'Cost Price', placeholder: '4000' }],
  fin_loss: [{ key: 'costPrice', label: 'Cost Price', placeholder: '50' }, { key: 'sellingPrice', label: 'Selling Price', placeholder: '40' }],
  fin_discount: [{ key: 'markedPrice', label: 'Marked Price', placeholder: '25' }, { key: 'discountRate', label: 'Discount %', placeholder: '20' }],
  fin_simple_interest: [{ key: 'principal', label: 'Principal P', placeholder: '1000' }, { key: 'rate', label: 'Rate R (%)', placeholder: '5' }, { key: 'time', label: 'Time T (yrs)', placeholder: '3' }],
};

export const FormulaLibraryPage: React.FC = () => {
  const { bi, lang, t } = useI18n();
  const [formulas, setFormulas] = useState<FormulaItem[]>([]);
  const [category, setCategory] = useState('');
  const [grade, setGrade] = useState('');
  const [search, setSearch] = useState('');
  const [activeCalcFormula, setActiveCalcFormula] = useState<FormulaItem | null>(null);
  const [calcInputs, setCalcInputs] = useState<Record<string, string>>({});
  const [calcResult, setCalcResult] = useState<{ result: string | number; stepsEn: string[]; stepsKm: string[] } | null>(null);
  const [calcError, setCalcError] = useState('');

  useEffect(() => {
    const qs = new URLSearchParams();
    if (category) qs.set('category', category);
    if (grade) qs.set('grade', grade);
    if (search) qs.set('search', search);
    apiRequest<{ formulas: FormulaItem[] }>(`/formulas?${qs.toString()}`)
      .then((d) => setFormulas(d.formulas || []))
      .catch(() => {});
  }, [category, grade, search]);

  const openCalculator = (f: FormulaItem) => {
    setActiveCalcFormula(f);
    setCalcResult(null);
    setCalcError('');
    const fields = CALCULATOR_INPUTS[f.calculator_key] || [];
    const defaults: Record<string, string> = {};
    fields.forEach((fld) => {
      defaults[fld.key] = fld.placeholder;
    });
    setCalcInputs(defaults);
  };

  const runCalculation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCalcFormula) return;
    setCalcError('');
    try {
      const res = await apiRequest<{ calculation: { result: string | number; stepsEn: string[]; stepsKm: string[] } }>(
        '/formulas/calculate',
        {
          method: 'POST',
          body: JSON.stringify({ calculatorKey: activeCalcFormula.calculator_key, inputs: calcInputs }),
        }
      );
      setCalcResult(res.calculation);
    } catch (err) {
      setCalcError(err instanceof Error ? err.message : 'Calculation failed');
    }
  };

  const categories = ['Arithmetic', 'Fractions', 'Percentages', 'Geometry', 'Statistics', 'Algebra', 'Financial Mathematics'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2"><Sigma className="w-6 h-6 text-brand-600" /> {t('formulaLibrary')}</h1>
        <p className="text-sm text-slate-500">Searchable bilingual formulas with variable definitions, validity conditions, examples, and live verified calculator.</p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search formula name or keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2 rounded-xl border dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-sm">
          <option value="">All 7 Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={grade} onChange={(e) => setGrade(e.target.value)} className="px-3 py-2 rounded-xl border dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-sm">
          <option value="">{t('allGrades')}</option>
          {[4, 5, 6, 7].map((g) => <option key={g} value={g}>Grade {g}</option>)}
        </select>
      </div>

      {/* Interactive Calculator Panel */}
      {activeCalcFormula && (
        <div className="rounded-2xl bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold uppercase text-brand-600">Interactive Verified Formula Calculator</div>
              <h2 className="text-lg font-extrabold">{bi(activeCalcFormula.name_en, activeCalcFormula.name_km)}</h2>
            </div>
            <button onClick={() => setActiveCalcFormula(null)} className="text-xs font-bold text-slate-500 hover:text-slate-800">Close</button>
          </div>
          <form onSubmit={runCalculation} className="flex flex-wrap items-end gap-3">
            {(CALCULATOR_INPUTS[activeCalcFormula.calculator_key] || []).map((fld) => (
              <label key={fld.key} className="text-xs font-bold">
                {fld.label}
                <input
                  type="text"
                  value={calcInputs[fld.key] ?? ''}
                  onChange={(e) => setCalcInputs({ ...calcInputs, [fld.key]: e.target.value })}
                  className="mt-1 block px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm w-40"
                />
              </label>
            ))}
            <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold">
              Calculate & Show Steps
            </button>
          </form>
          {calcError && <div className="text-xs text-rose-600 font-bold">{calcError}</div>}
          {calcResult && (
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-brand-200 dark:border-slate-800 space-y-2 text-sm">
              <div className="font-extrabold text-emerald-600 text-base">Result: {calcResult.result}</div>
              <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {(lang === 'km' ? calcResult.stepsKm : calcResult.stepsEn).map((s, i) => <li key={i}>{s}</li>)}
              </ol>
            </div>
          )}
        </div>
      )}

      {/* Formula Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {formulas.map((f) => (
          <div key={f.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-sm">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase text-brand-600">{f.category} • Grades {f.applicable_grades.join(', ')}</span>
                <h3 className="text-lg font-extrabold">{f.name_en}</h3>
                <div className="text-sm font-khmer text-slate-500">{f.name_km}</div>
              </div>
              {f.calculator_key && CALCULATOR_INPUTS[f.calculator_key] && (
                <button
                  onClick={() => openCalculator(f)}
                  className="px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center gap-1 shrink-0"
                >
                  <Calculator className="w-3.5 h-3.5" /> Calculate
                </button>
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 overflow-x-auto text-center">
              <MathFormula latex={f.expression_latex} displayMode />
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300">{bi(f.explanation_en, f.explanation_km)}</p>

            {f.variables && f.variables.length > 0 && (
              <div className="text-xs space-y-1 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-xl">
                {f.variables.map((v, idx) => (
                  <div key={idx}>
                    <b className="text-brand-600">{v.symbol}</b> ({bi(v.nameEn, v.nameKm)}): {bi(v.meaningEn, v.meaningKm)}
                  </div>
                ))}
              </div>
            )}

            {f.conditions_en && (
              <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
                Condition: {bi(f.conditions_en, f.conditions_km)}
              </div>
            )}

            {f.examples && f.examples[0] && (
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                <div className="font-bold">Example: {bi(f.examples[0].problem_en, f.examples[0].problem_km)}</div>
                <div className="text-slate-500">
                  {(lang === 'km' ? f.examples[0].steps_km : f.examples[0].steps_en).join(' → ')}
                </div>
                <div className="font-bold text-emerald-600">Answer: {f.examples[0].final_answer_en}</div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
