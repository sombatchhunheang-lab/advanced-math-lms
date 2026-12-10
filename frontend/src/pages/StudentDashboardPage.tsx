import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BookOpen, Bot, Clock, FlaskConical, Sigma, TrendingUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest } from '../lib/api';

interface StudentAnalytics {
  summary: {
    gradeLevel: number;
    completedLessons: number;
    totalGradeLessons: number;
    averageExamScore: number;
    examsTaken: number;
    totalLearningMinutes: number;
  };
  recentExams: Array<{ id: string; title_en: string; title_km: string; percentage: number; status: string }>;
  weakTopics: Array<{ topic: string; accuracy_percent: number }>;
}

interface AssignmentItem {
  id: string;
  title_en: string;
  title_km: string;
  class_name: string;
  lesson_id: string | null;
  submission_status: string | null;
}

export const StudentDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { bi, t } = useI18n();
  const [analytics, setAnalytics] = useState<StudentAnalytics | null>(null);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);

  useEffect(() => {
    apiRequest<StudentAnalytics>('/analytics/student').then(setAnalytics).catch(() => {});
    apiRequest<{ assignments: AssignmentItem[] }>('/assignments').then((d) => setAssignments(d.assignments || [])).catch(() => {});
  }, []);

  const grade = user?.gradeLevel || analytics?.summary.gradeLevel || 5;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-brand-700 to-brand-500 text-white p-6 flex flex-wrap items-center justify-between gap-4 shadow-lg">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-brand-100">
            {t('grade')} {grade} • {t('student')}
          </div>
          <h1 className="text-2xl font-extrabold mt-1">
            {t('welcomeBack')}, {bi(user?.fullName, user?.fullNameKm)}!
          </h1>
          <p className="text-sm text-brand-100 mt-1">
            Explore interactive lessons, practice exercises, visual math tools, and your AI Mathematics Tutor.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/lessons?grade=${grade}`} className="px-4 py-2 rounded-xl bg-white text-brand-700 text-xs font-extrabold shadow">
            Start Grade {grade} Lessons
          </Link>
          <Link to="/ai-tutor" className="px-4 py-2 rounded-xl bg-brand-800/70 hover:bg-brand-800 text-white text-xs font-bold flex items-center gap-1.5">
            <Bot className="w-4 h-4" /> Ask AI Tutor
          </Link>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Lessons Completed</span>
            <BookOpen className="w-4 h-4 text-brand-600" />
          </div>
          <div className="text-2xl font-extrabold mt-2">
            {analytics?.summary.completedLessons ?? 0} / {analytics?.summary.totalGradeLessons ?? 30}
          </div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Average Score</span>
            <Award className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold mt-2">{analytics?.summary.averageExamScore ?? 0}%</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Exams Taken</span>
            <TrendingUp className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold mt-2">{analytics?.summary.examsTaken ?? 0}</div>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between text-xs font-bold uppercase text-slate-500">
            <span>Study Time</span>
            <Clock className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-extrabold mt-2">{analytics?.summary.totalLearningMinutes ?? 0} min</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assigned Lessons */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-bold">Assigned Classwork</h2>
          {assignments.length === 0 ? (
            <div className="text-xs text-slate-500 py-4">{t('noData')}</div>
          ) : (
            <div className="space-y-2">
              {assignments.map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2 text-sm">
                  <div>
                    <div className="font-bold">{bi(a.title_en, a.title_km)}</div>
                    <div className="text-xs text-slate-500">{a.class_name}</div>
                  </div>
                  {a.lesson_id && (
                    <Link to={`/lessons/${a.lesson_id}`} className="px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-bold">
                      Study
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Weak Topic Recommendations & Quick Tools */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h2 className="font-bold">Focus Topics & Quick Launch</h2>
          {analytics?.weakTopics && analytics.weakTopics.length > 0 ? (
            <div className="space-y-2">
              {analytics.weakTopics.map((w) => (
                <div key={w.topic} className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-800 dark:text-amber-300">{w.topic} ({w.accuracy_percent}% accuracy)</span>
                  <Link to={`/exercises?topic=${encodeURIComponent(w.topic)}`} className="font-bold text-brand-600 hover:underline">
                    Practice →
                  </Link>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-slate-500">Complete an examination to unlock personalized weak-topic recommendations.</div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-2">
            <Link to="/math-lab" className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-300 flex items-center gap-2 text-xs font-bold">
              <FlaskConical className="w-4 h-4 text-brand-600" /> {t('mathLab')}
            </Link>
            <Link to="/formulas" className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-300 flex items-center gap-2 text-xs font-bold">
              <Sigma className="w-4 h-4 text-emerald-600" /> {t('formulaLibrary')}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
