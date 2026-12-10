import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@mathschool.edu.kh', pass: 'Admin123!', role: 'admin' },
  { label: 'Teacher (Sokha)', email: 'teacher.sokha@mathschool.edu.kh', pass: 'Teacher123!', role: 'teacher' },
  { label: 'Student G4', email: 'student.g4@mathschool.edu.kh', pass: 'Student123!', role: 'student' },
  { label: 'Student G5', email: 'student.g5@mathschool.edu.kh', pass: 'Student123!', role: 'student' },
  { label: 'Student G6', email: 'student.g6@mathschool.edu.kh', pass: 'Student123!', role: 'student' },
  { label: 'Student G7', email: 'student.g7@mathschool.edu.kh', pass: 'Student123!', role: 'student' },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { t, lang, toggleLang } = useI18n();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const performLogin = async (targetEmail: string, targetPass: string) => {
    setError('');
    setSubmitting(true);
    try {
      const user = await login(targetEmail, targetPass);
      if (user.role === 'admin') navigate('/admin');
      else if (user.role === 'teacher') navigate('/teacher');
      else navigate('/student');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin(email, password);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-50 via-white to-sky-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-brand-600 text-white flex items-center justify-center font-extrabold text-2xl shadow">
              π
            </div>
            <div>
              <h1 className="text-xl font-extrabold">{t('appName')}</h1>
              <p className="text-xs text-slate-500">{t('appSubtitle')}</p>
            </div>
          </div>
          <button
            onClick={toggleLang}
            className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold"
          >
            {lang === 'en' ? 'ខ្មែរ' : 'EN'}
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">{t('email')}</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student.g5@mathschool.edu.kh"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">{t('password')}</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" />
            <span>{submitting ? t('loading') : t('login')}</span>
          </button>
        </form>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>{t('quickDemoLogin')}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => performLogin(acc.email, acc.pass)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-brand-50 dark:hover:bg-brand-900/30 hover:border-brand-300 text-left transition-colors"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <div className="text-center text-xs text-slate-500">
          New to the platform?{' '}
          <Link to="/register" className="text-brand-600 font-bold hover:underline">
            {t('register')}
          </Link>
        </div>
      </div>
    </div>
  );
};
