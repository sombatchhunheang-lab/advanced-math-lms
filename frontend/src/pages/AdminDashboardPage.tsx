import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BookOpen, FileText, Settings, Sigma, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiRequest } from '../lib/api';

interface AdminAnalytics {
  kpis: {
    totalUsers: number;
    students: number;
    teachers: number;
    lessons: number;
    formulas: number;
    questions: number;
    exams: number;
  };
  gradeComparison: Array<{ grade: string; students: number; completedLessons: number; averageExamScore: number }>;
  weakTopics: Array<{ topic: string; gradeLevel: number; accuracyPercent: number; attempts: number }>;
}

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [logs, setLogs] = useState<Array<{ id: string; action: string; entity_type: string; user_email: string; created_at: string }>>([]);

  useEffect(() => {
    apiRequest<AdminAnalytics>('/analytics/admin').then(setData).catch(() => {});
    apiRequest<{ logs: Array<{ id: string; action: string; entity_type: string; user_email: string; created_at: string }> }>(
      '/settings/audit-logs?limit=8'
    )
      .then((d) => setLogs(d.logs || []))
      .catch(() => {});
  }, []);

  const cards = [
    { label: 'Total Users', value: data?.kpis.totalUsers ?? '—', icon: Users, to: '/users', color: 'text-brand-600 bg-brand-50 dark:bg-brand-900/30' },
    { label: 'Lessons (G4–7)', value: data?.kpis.lessons ?? '—', icon: BookOpen, to: '/lessons', color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/30' },
    { label: 'Formulas', value: data?.kpis.formulas ?? '—', icon: Sigma, to: '/formulas', color: 'text-amber-600 bg-amber-50 dark:bg-amber-900/30' },
    { label: 'Exams & Bank', value: data ? `${data.kpis.exams} / ${data.kpis.questions}` : '—', icon: Award, to: '/exams', color: 'text-purple-600 bg-purple-50 dark:bg-purple-900/30' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Administrator Control Center</h1>
          <p className="text-sm text-slate-500">School-wide user, curriculum, content, and analytics management</p>
        </div>
        <div className="flex gap-2">
          <Link to="/analytics" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-bold">
            Full Analytics
          </Link>
          <Link to="/settings" className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold flex items-center gap-1.5">
            <Settings className="w-4 h-4" /> Settings
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link key={c.label} to={c.to} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-brand-300 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">{c.label}</span>
                <div className={`p-2 rounded-xl ${c.color}`}><Icon className="w-5 h-5" /></div>
              </div>
              <div className="text-2xl font-extrabold mt-2">{c.value}</div>
            </Link>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="font-bold mb-4">Grade-Level Average Exam Scores (%)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.gradeComparison || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="grade" />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="averageExamScore" fill="#3f6bfa" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold">Recent Audit Logs</h2>
            <Link to="/settings" className="text-xs font-bold text-brand-600">View all</Link>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {logs.map((l) => (
              <div key={l.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-brand-600">{l.action}</span> • {l.entity_type}
                  <div className="text-slate-500">{l.user_email || 'System'}</div>
                </div>
                <span className="text-[11px] text-slate-400">{new Date(l.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/users" className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-300">
          <div className="font-bold flex items-center gap-2"><Users className="w-4 h-4 text-brand-600" /> Manage Users & Roles</div>
          <p className="text-xs text-slate-500 mt-1">Create, edit, deactivate, or delete Admin, Teacher, and Student accounts.</p>
        </Link>
        <Link to="/curriculum" className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-300">
          <div className="font-bold flex items-center gap-2"><BookOpen className="w-4 h-4 text-emerald-600" /> Curriculum Review Workflow</div>
          <p className="text-xs text-slate-500 mt-1">Inspect 30-topic Grade 4–7 progression and teacher review status.</p>
        </Link>
        <Link to="/pdf-resources" className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-300">
          <div className="font-bold flex items-center gap-2"><FileText className="w-4 h-4 text-amber-600" /> Slides & PDF Resources</div>
          <p className="text-xs text-slate-500 mt-1">Manage generated PPTX decks and printable A4 PDF worksheets.</p>
        </Link>
      </div>
    </div>
  );
};
