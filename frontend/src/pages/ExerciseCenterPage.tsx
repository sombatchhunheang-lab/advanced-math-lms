import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calculator, CheckCircle2, HelpCircle, Shuffle, XCircle } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest } from '../lib/api';

interface QuestionItem {
  id: string;
  gradeLevel: number;
  topic: string;
  questionType: string;
  difficulty: string;
  promptEn: string;
  promptKm: string;
  hintEn: string;
  hintKm: string;
  points: number;
  choices: Array<{ id: string; label: string; textEn: string; textKm: string }>;
}

interface CheckResult {
  isCorrect: boolean | null;
  pointsAwarded: number;
  needsManualGrading: boolean;
  correctAnswer: string;
  solutionEn: string;
  solutionKm: string;
}

export const ExerciseCenterPage: React.FC = () => {
  const { bi, t } = useI18n();
  const [searchParams] = useSearchParams();
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [grade, setGrade] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [type, setType] = useState('');
  const [topic, setTopic] = useState(searchParams.get('topic') || '');
  const [answers, setAnswers] = useState<Record<string, { text: string; choiceId?: string }>>({});
  const [hintsOpen, setHintsOpen] = useState<Record<string, boolean>>({});
  const [results, setResults] = useState<Record<string, CheckResult>>({});

  const loadQuestions = async (random = false) => {
    const qs = new URLSearchParams();
    if (grade) qs.set('grade', grade);
    if (difficulty) qs.set('difficulty', difficulty);
    if (type) qs.set('type', type);
    if (topic) qs.set('topic', topic);
    if (random) qs.set('random', 'true');
    const data = await apiRequest<{ questions: QuestionItem[] }>(`/questions?${qs.toString()}`);
    setQuestions(data.questions || []);
    setResults({});
  };

  useEffect(() => {
    loadQuestions().catch(() => {});
  }, [grade, difficulty, type]);

  const checkOne = async (qId: string) => {
    const ans = answers[qId] || { text: '' };
    const res = await apiRequest<CheckResult>(`/questions/${qId}/check`, {
      method: 'POST',
      body: JSON.stringify({ answerText: ans.text, selectedChoiceId: ans.choiceId ?? null }),
    });
    setResults((prev) => ({ ...prev, [qId]: res }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2"><Calculator className="w-6 h-6 text-brand-600" /> {t('exerciseCenter')}</h1>
          <p className="text-sm text-slate-500">Interactive practice bank across all 7 question types and 5 difficulty levels.</p>
        </div>
        <button
          onClick={() => loadQuestions(true)}
          className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold flex items-center gap-1.5"
        >
          <Shuffle className="w-4 h-4" /> Random Practice Set
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2.5">
        <select value={grade} onChange={(e) => setGrade(e.target.value)} className="px-3 py-2 rounded-xl border dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-xs font-semibold">
          <option value="">{t('allGrades')}</option>
          {[4, 5, 6, 7].map((g) => <option key={g} value={g}>Grade {g}</option>)}
        </select>
        <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="px-3 py-2 rounded-xl border dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-xs font-semibold">
          <option value="">All Difficulties</option>
          {['beginner', 'easy', 'medium', 'hard', 'advanced'].map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select value={type} onChange={(e) => setType(e.target.value)} className="px-3 py-2 rounded-xl border dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-xs font-semibold">
          <option value="">All 7 Question Types</option>
          {['multiple_choice', 'true_false', 'fill_blank', 'numerical', 'short_answer', 'proof_explanation', 'word_problem'].map((qt) => (
            <option key={qt} value={qt}>{qt.replace(/_/g, ' ')}</option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Filter by topic..."
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="px-3 py-2 rounded-xl border dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-xs"
        />
        <button onClick={() => loadQuestions(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold">
          Apply
        </button>
      </div>

      <div className="space-y-4">
        {questions.map((q, idx) => {
          const res = results[q.id];
          return (
            <div key={q.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-brand-600">#{idx + 1}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-bold">Grade {q.gradeLevel}</span>
                  <span className="px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 font-semibold">{q.topic}</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 capitalize">{q.difficulty}</span>
                </div>
                <span className="text-slate-400 capitalize">{q.questionType.replace(/_/g, ' ')} • {q.points} pts</span>
              </div>

              <div className="text-sm font-semibold">{bi(q.promptEn, q.promptKm)}</div>

              {q.choices.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.choices.map((c) => (
                    <label
                      key={c.id}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer ${
                        answers[q.id]?.choiceId === c.id
                          ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-900/30'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        checked={answers[q.id]?.choiceId === c.id}
                        onChange={() => setAnswers({ ...answers, [q.id]: { text: c.label, choiceId: c.id } })}
                      />
                      <span className="font-bold">{c.label}.</span>
                      <span>{bi(c.textEn, c.textKm)}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <input
                  type="text"
                  placeholder="Enter your answer..."
                  value={answers[q.id]?.text || ''}
                  onChange={(e) => setAnswers({ ...answers, [q.id]: { text: e.target.value } })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              )}

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => checkOne(q.id)}
                  className="px-4 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
                >
                  Check Answer
                </button>
                {q.hintEn && (
                  <button
                    onClick={() => setHintsOpen({ ...hintsOpen, [q.id]: !hintsOpen[q.id] })}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-amber-500" /> Hint
                  </button>
                )}
              </div>

              {hintsOpen[q.id] && (
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-300">
                  Hint: {bi(q.hintEn, q.hintKm)}
                </div>
              )}

              {res && (
                <div
                  className={`p-3 rounded-xl text-xs space-y-1 border ${
                    res.isCorrect === true
                      ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 text-emerald-800 dark:text-emerald-300'
                      : res.needsManualGrading
                      ? 'bg-sky-50 dark:bg-sky-950/30 border-sky-200 text-sky-800 dark:text-sky-300'
                      : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 text-rose-800 dark:text-rose-300'
                  }`}
                >
                  <div className="font-bold flex items-center gap-1.5">
                    {res.isCorrect === true ? (
                      <><CheckCircle2 className="w-4 h-4" /> Correct! (+{res.pointsAwarded} pts)</>
                    ) : res.needsManualGrading ? (
                      <>Sample Reference Solution (Teacher-graded question type):</>
                    ) : (
                      <><XCircle className="w-4 h-4" /> Not quite. Correct Answer: {res.correctAnswer}</>
                    )}
                  </div>
                  <div>{bi(res.solutionEn, res.solutionKm)}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
