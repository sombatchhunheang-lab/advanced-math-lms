import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, TrendingUp } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest } from '../lib/api';

interface ProgressPayload {
  summary: {
    gradeLevel: number;
    completedLessons: number;
    totalGradeLessons: number;
    averageExamScore: number;
    examsTaken: number;
    totalLearningMinutes: number;
  };
  lessonProgress: Array<{
    lesson_id: string;
    title_en: string;
    title_km: string;
    status: string;
    progress_percent: number;
    quiz_score: number | null;
    grade_level: number;
  }>;
  topicMastery: Array<{ topic: string; accuracy_percent: number; attempts: number }>;
  weakTopics: Array<{ topic: string; accuracy_percent: number }>;
}

export const StudentProgressPage: React.FC = () => {
  const { bi, t } = useI18n();
  const [data, setData] = useState<ProgressPayload | null>(null);

  useEffect(() => {
    apiRequest<ProgressPayload>('/analytics/student').then(setData).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2"><TrendingUp className="w-6 h-6 text-brand-600" /> {t('studentProgress')}</h1>
        <p className="text-sm text-slate-500">Lesson completion, topic mastery, learning time, and weak-topic remediation.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="font-bold mb-4">Topic Mastery Accuracy (%)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.topicMastery || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="topic" tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="accuracy_percent" fill="#059669" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-bold flex items-center gap-2"><AlertCircle className="w-4 h-4 text-amber-500" /> Weak-Topic Detection (&lt; 75%)</h2>
          {data?.weakTopics && data.weakTopics.length > 0 ? (
            <div className="space-y-2">
              {data.weakTopics.map((w) => (
                <div key={w.topic} className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-amber-900 dark:text-amber-300">{w.topic}</div>
                    <div className="text-amber-700 dark:text-amber-400">Current accuracy: {w.accuracy_percent}%</div>
                  </div>
                  <Link to={`/exercises?topic=${encodeURIComponent(w.topic)}`} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold">
                    Practice Now
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-500 py-6">No weak topics detected! Keep up the great work.</div>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h2 className="font-bold">Lesson Progress Log</h2>
        <div className="space-y-2">
          {(data?.lessonProgress || []).map((lp) => (
            <div key={lp.lesson_id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs">
              <div>
                <div className="font-bold">Grade {lp.grade_level} • {bi(lp.title_en, lp.title_km)}</div>
                <div className="text-slate-500">Quiz Score: {lp.quiz_score !== null ? `${lp.quiz_score}%` : 'Not taken'}</div>
              </div>
              <span className={`inline-flex items-center gap-1 font-bold ${lp.status === 'completed' ? 'text-emerald-600' : 'text-amber-600'}`}>
                <CheckCircle2 className="w-3.5 h-3.5" /> {lp.progress_percent}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
