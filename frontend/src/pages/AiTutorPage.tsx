import React, { useEffect, useState } from 'react';
import { Bot, Plus, Send, Sparkles } from 'lucide-react';
import { MathText } from '../components/MathFormula';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest } from '../lib/api';

interface TutorSession {
  id: string;
  grade_level: number;
  language: 'en' | 'km';
  topic: string;
  mode: 'hint' | 'step_by_step' | 'explain' | 'practice';
  provider_used: string;
  messages: Array<{ role: 'user' | 'assistant'; content: string; timestamp: string; provider?: string }>;
}

const STARTER_PROMPTS = [
  '3/4 + 1/6',
  '2x + 5 = 15',
  '25% of 80',
  'Explain Triangle Area formula',
  '(12 + 8) * 3 - 10',
];

export const AiTutorPage: React.FC = () => {
  const { user } = useAuth();
  const { lang, t } = useI18n();
  const [sessions, setSessions] = useState<TutorSession[]>([]);
  const [active, setActive] = useState<TutorSession | null>(null);
  const [gradeLevel, setGradeLevel] = useState<number>(user?.gradeLevel || 5);
  const [tutorLang, setTutorLang] = useState<'en' | 'km'>(lang);
  const [mode, setMode] = useState<'hint' | 'step_by_step' | 'explain' | 'practice'>('step_by_step');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [providerLabel, setProviderLabel] = useState('verified_math_engine');

  const createSession = async (initialPrompt?: string) => {
    const res = await apiRequest<{ session: TutorSession }>('/ai-tutor/sessions', {
      method: 'POST',
      body: JSON.stringify({ gradeLevel, language: tutorLang, topic: 'Mathematics', mode }),
    });
    const newSess = res.session;
    setSessions((prev) => [newSess, ...prev]);
    setActive(newSess);
    if (initialPrompt) {
      await sendMessageToSession(newSess.id, initialPrompt);
    }
  };

  useEffect(() => {
    apiRequest<{ activeProvider: string }>('/ai-tutor/status')
      .then((d) => setProviderLabel(d.activeProvider))
      .catch(() => {});
    apiRequest<{ sessions: TutorSession[] }>('/ai-tutor/sessions')
      .then((d) => {
        const list = d.sessions || [];
        setSessions(list);
        if (list[0]) setActive(list[0]);
      })
      .catch(() => {});
  }, []);

  const sendMessageToSession = async (sessionId: string, text: string) => {
    setSending(true);
    try {
      const res = await apiRequest<{ session: TutorSession; providerUsed: string }>(`/ai-tutor/sessions/${sessionId}/message`, {
        method: 'POST',
        body: JSON.stringify({ message: text, gradeLevel, language: tutorLang, mode }),
      });
      setActive(res.session);
      setSessions((prev) => prev.map((s) => (s.id === res.session.id ? res.session : s)));
      setProviderLabel(res.providerUsed);
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput('');
    if (!active) {
      await createSession(text);
    } else {
      await sendMessageToSession(active.id, text);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2"><Bot className="w-6 h-6 text-brand-600" /> {t('aiTutor')}</h1>
          <p className="text-sm text-slate-500">Bilingual Grade 4–7 Mathematics Tutor • Engine: <span className="font-mono text-xs font-bold text-emerald-600">{providerLabel}</span></p>
        </div>
        <button
          onClick={() => createSession()}
          className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> New Tutor Session
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
        {/* Controls & Session History */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase text-slate-500">Grade Level</label>
            <select value={gradeLevel} onChange={(e) => setGradeLevel(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs font-bold">
              {[4, 5, 6, 7].map((g) => <option key={g} value={g}>Grade {g}</option>)}
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase text-slate-500">Tutor Language</label>
            <select value={tutorLang} onChange={(e) => setTutorLang(e.target.value as 'en' | 'km')} className="w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs font-bold">
              <option value="en">English</option>
              <option value="km">ខ្មែរ (Khmer)</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase text-slate-500">Pedagogy Mode</label>
            <select value={mode} onChange={(e) => setMode(e.target.value as typeof mode)} className="w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs font-bold">
              <option value="hint">Hint First (No Spoiler)</option>
              <option value="step_by_step">Step-by-Step Solution</option>
              <option value="explain">Explain Concept & Formula</option>
              <option value="practice">Generate Practice Questions</option>
            </select>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-bold uppercase text-slate-500 mb-2">Recent Sessions</div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {sessions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setActive(s)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold truncate ${
                    active?.id === s.id ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  G{s.grade_level} • {s.mode} ({s.messages?.length || 0} msgs)
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chat Area */}
        <div className="lg:col-span-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col h-[540px]">
          <div className="flex-1 overflow-y-auto p-5 space-y-3">
            {(!active || !active.messages || active.messages.length === 0) && (
              <div className="text-center py-10 space-y-4">
                <Sparkles className="w-10 h-10 text-brand-600 mx-auto" />
                <div className="font-bold">Ask any Grade {gradeLevel} mathematics question!</div>
                <div className="flex flex-wrap justify-center gap-2">
                  {STARTER_PROMPTS.map((p) => (
                    <button
                      key={p}
                      onClick={() => (active ? sendMessageToSession(active.id, p) : createSession(p))}
                      className="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-brand-50 text-xs font-semibold"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {active?.messages?.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                    m.role === 'user'
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  <MathText text={m.content} />
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleSend} className="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
            <input
              type="text"
              placeholder="Ask e.g. '3/4 + 1/6' or '2x + 5 = 15' or 'Explain Triangle Area'..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
            <button
              type="submit"
              disabled={sending}
              className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold flex items-center gap-1.5 disabled:opacity-60"
            >
              <Send className="w-4 h-4" /> {sending ? '...' : 'Send'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
