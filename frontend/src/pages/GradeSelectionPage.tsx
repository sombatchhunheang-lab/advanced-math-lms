import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, GraduationCap } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest } from '../lib/api';

interface GradeInfo {
  id: string;
  level: number;
  name_en: string;
  name_km: string;
  age_range: string;
  description_en: string;
  description_km: string;
}

export const GradeSelectionPage: React.FC = () => {
  const { bi, t } = useI18n();
  const [grades, setGrades] = useState<GradeInfo[]>([]);

  useEffect(() => {
    apiRequest<{ grades: GradeInfo[] }>('/curriculum/overview')
      .then((d) => setGrades(d.grades || []))
      .catch(() => {});
  }, []);

  const colors = [
    'from-blue-600 to-indigo-600',
    'from-emerald-600 to-teal-600',
    'from-amber-600 to-orange-600',
    'from-purple-600 to-fuchsia-600',
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">{t('gradeSelection')}</h1>
        <p className="text-sm text-slate-500">Select a grade level (Grades 4–7) to explore progressive bilingual lessons, formulas, and exams.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {grades.map((g, idx) => (
          <div key={g.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm flex flex-col">
            <div className={`p-5 bg-gradient-to-r ${colors[idx % colors.length]} text-white flex items-center justify-between`}>
              <div>
                <div className="text-xs font-bold uppercase opacity-80">{g.age_range}</div>
                <h2 className="text-2xl font-extrabold mt-0.5">{bi(g.name_en, g.name_km)}</h2>
              </div>
              <GraduationCap className="w-10 h-10 opacity-80" />
            </div>
            <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">{bi(g.description_en, g.description_km)}</p>
              <div className="flex flex-wrap gap-2">
                <Link
                  to={`/lessons?grade=${g.level}`}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <span>Browse 30 Topics</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to={`/exams?grade=${g.level}`}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Grade {g.level} Exams
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
