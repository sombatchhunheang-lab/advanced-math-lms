import React, { useEffect, useState } from 'react';
import { BarChart3, Download, FileSpreadsheet } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest, downloadAuthorizedFile } from '../lib/api';

interface AnalyticsData {
  kpis: { students: number; teachers: number; lessons: number; formulas: number; questions: number; exams: number };
  gradeComparison: Array<{ grade: string; students: number; completedLessons: number; averageExamScore: number }>;
  weakTopics: Array<{ topic: string; gradeLevel: number; accuracyPercent: number; attempts: number }>;
  recentExams: Array<{ studentName: string; examTitle: string; gradeLevel: number; percentage: number; status: string }>;
  teacherActivity: Array<{ teacher_name: string; classes_count: number; slides_count: number; resources_count: number }>;
}

export const ReportsAnalyticsPage: React.FC = () => {
  const { t } = useI18n();
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    apiRequest<AnalyticsData>('/analytics/teacher').then(setData).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2"><BarChart3 className="w-6 h-6 text-brand-600" /> {t('reportsAnalytics')}</h1>
          <p className="text-sm text-slate-500">Grade comparison, weak-topic detection, teacher activity, and PDF/Excel report exports.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => downloadAuthorizedFile('/analytics/export/pdf', 'analytics-report.pdf')}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Export PDF
          </button>
          <button
            onClick={() => downloadAuthorizedFile('/analytics/export/excel', 'analytics-report.xlsx')}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Excel (.xlsx)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="font-bold mb-4">Grade 4–7 Performance & Lesson Completion</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.gradeComparison || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="grade" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="averageExamScore" name="Avg Exam (%)" fill="#3f6bfa" radius={[4, 4, 0, 0]} />
                <Bar dataKey="completedLessons" name="Completed Lessons" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-bold">Weak Topics Across Classes (&lt; 75%)</h2>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {(data?.weakTopics || []).map((w, i) => (
              <div key={i} className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-xs flex items-center justify-between">
                <span className="font-bold">Grade {w.gradeLevel} — {w.topic}</span>
                <span className="font-extrabold text-amber-700">{w.accuracyPercent}% ({w.attempts} attempts)</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-bold">Recent Student Examination Results</h2>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {(data?.recentExams || []).map((e, i) => (
              <div key={i} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold">{e.studentName} (Grade {e.gradeLevel})</div>
                  <div className="text-slate-500">{e.examTitle}</div>
                </div>
                <span className="font-extrabold text-brand-600">{e.percentage}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-bold">Teacher Activity Summary</h2>
          <div className="space-y-2">
            {(data?.teacherActivity || []).map((ta, i) => (
              <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs">
                <span className="font-bold">{ta.teacher_name}</span>
                <span className="text-slate-500">{ta.classes_count} classes • {ta.slides_count} PPTX • {ta.resources_count} PDFs</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
