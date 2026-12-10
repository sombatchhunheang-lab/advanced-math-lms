import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest } from '../lib/api';

interface MatrixEntry {
  id: string;
  topic_number: number;
  grade_level: number;
  curriculum_code: 'cambodian' | 'international' | 'shared';
  title_en: string;
  title_km: string;
  difficulty_level: string;
  review_status: string;
  lesson_id: string | null;
  lesson_slug: string | null;
}

export const CurriculumExplorerPage: React.FC = () => {
  const { user } = useAuth();
  const { bi, t } = useI18n();
  const [entries, setEntries] = useState<MatrixEntry[]>([]);
  const [disclaimer, setDisclaimer] = useState({ en: '', km: '' });
  const [curriculumFilter, setCurriculumFilter] = useState<string>('all');
  const [statusMsg, setStatusMsg] = useState('');

  const load = async () => {
    const [mat, ov] = await Promise.all([
      apiRequest<{ entries: MatrixEntry[] }>('/curriculum/matrix'),
      apiRequest<{ disclaimer: { curriculum_disclaimer_en: string; curriculum_disclaimer_km: string } }>('/curriculum/overview'),
    ]);
    setEntries(mat.entries || []);
    if (ov.disclaimer) {
      setDisclaimer({
        en: ov.disclaimer.curriculum_disclaimer_en,
        km: ov.disclaimer.curriculum_disclaimer_km,
      });
    }
  };

  useEffect(() => {
    load().catch(() => {});
  }, []);

  const approveChapter = async (chapterId: string) => {
    await apiRequest(`/curriculum/chapters/${chapterId}/review`, {
      method: 'POST',
      body: JSON.stringify({ reviewStatus: 'approved_by_teacher' }),
    });
    setStatusMsg('Chapter marked as reviewed & approved by qualified teacher.');
    load();
  };

  const filtered = curriculumFilter === 'all' ? entries : entries.filter((e) => e.curriculum_code === curriculumFilter);
  const topicNumbers = Array.from(new Set(filtered.map((e) => e.topic_number))).sort((a, b) => a - b);
  const byTopicGrade = new Map<string, MatrixEntry>();
  filtered.forEach((e) => byTopicGrade.set(`${e.topic_number}-${e.grade_level}`, e));

  const badgeClass = (code: string) =>
    code === 'cambodian'
      ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
      : code === 'international'
      ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300'
      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{t('curriculumExplorer')}</h1>
          <p className="text-sm text-slate-500">Progressive 30-Topic Mathematics Matrix across Grades 4–7</p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All Pathways' },
            { id: 'cambodian', label: t('cambodianCurriculum') },
            { id: 'international', label: t('internationalCurriculum') },
            { id: 'shared', label: t('sharedCurriculum') },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setCurriculumFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border ${
                curriculumFilter === tab.id
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Explicit Disclaimer (Never falsely claim official approval) */}
      <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-4 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
        <Info className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
        <div>
          <div className="font-bold">{t('curriculumDisclaimerTitle')}</div>
          <p className="mt-0.5">{bi(disclaimer.en, disclaimer.km)}</p>
        </div>
      </div>

      {statusMsg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">{statusMsg}</div>}

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto shadow-sm">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-bold uppercase text-slate-500">
              <th className="p-3 w-16">#</th>
              <th className="p-3">Grade 4</th>
              <th className="p-3">Grade 5</th>
              <th className="p-3">Grade 6</th>
              <th className="p-3">Grade 7</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {topicNumbers.map((num) => (
              <tr key={num} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                <td className="p-3 font-extrabold text-slate-400">{num}</td>
                {[4, 5, 6, 7].map((g) => {
                  const item = byTopicGrade.get(`${num}-${g}`);
                  if (!item) return <td key={g} className="p-3 text-slate-400">—</td>;
                  return (
                    <td key={g} className="p-3 align-top space-y-1.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeClass(item.curriculum_code)}`}>
                          {item.curriculum_code}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] capitalize">
                          {item.difficulty_level}
                        </span>
                      </div>
                      <Link
                        to={item.lesson_slug ? `/lessons/${item.lesson_slug}` : `/lessons?grade=${g}`}
                        className="block font-bold text-slate-800 dark:text-slate-100 hover:text-brand-600 line-clamp-2"
                      >
                        {bi(item.title_en, item.title_km)}
                      </Link>
                      <div className="flex items-center justify-between pt-0.5">
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> {item.review_status.replace(/_/g, ' ')}
                        </span>
                        {(user?.role === 'teacher' || user?.role === 'admin') && item.review_status !== 'approved_by_teacher' && (
                          <button
                            onClick={() => approveChapter(item.id)}
                            className="inline-flex items-center gap-1 text-[10px] font-bold text-brand-600 hover:underline"
                          >
                            <ShieldCheck className="w-3 h-3" /> Approve
                          </button>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
