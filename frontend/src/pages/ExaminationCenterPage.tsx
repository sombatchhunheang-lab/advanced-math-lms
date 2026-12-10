import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Award, CheckCircle2, Clock, Play, PlusCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest } from '../lib/api';

interface ExamItem {
  id: string;
  title_en: string;
  title_km: string;
  exam_type: string;
  time_limit_minutes: number;
  passing_score_percent: number;
  grade_level: number;
  question_count: number;
  total_points: number;
}

interface ActiveAttempt {
  attemptId: string;
  exam: {
    titleEn: string;
    titleKm: string;
    timeLimitMinutes: number;
    maxScore: number;
  };
  questions: Array<{
    id: string;
    promptEn: string;
    promptKm: string;
    questionType: string;
    points: number;
    choices: Array<{ id: string; label: string; textEn: string; textKm: string }>;
  }>;
}

interface AttemptResult {
  attemptId: string;
  status: string;
  totalScore: number;
  maxScore: number;
  percentage: number;
  hasPendingManual: boolean;
  breakdown: Array<{
    questionId: string;
    promptEn: string;
    studentAnswer: string;
    correctAnswer: string;
    isCorrect: boolean | null;
    pointsAwarded: number;
    maxPoints: number;
    needsManualGrading: boolean;
    solutionEn: string;
  }>;
}

export const ExaminationCenterPage: React.FC = () => {
  const { user } = useAuth();
  const { bi, t } = useI18n();
  const [searchParams] = useSearchParams();
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [history, setHistory] = useState<Array<{ id: string; title_en: string; percentage: number; status: string; submitted_at: string }>>([]);
  const [queue, setQueue] = useState<Array<{ answer_id: string; student_name: string; exam_title_en: string; prompt_en: string; answer_text: string; max_points: number }>>([]);
  const [gradeFilter, setGradeFilter] = useState(searchParams.get('grade') || '');
  const [activeAttempt, setActiveAttempt] = useState<ActiveAttempt | null>(null);
  const [answers, setAnswers] = useState<Record<string, { answerText: string; selectedChoiceId?: string }>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submittedResult, setSubmittedResult] = useState<AttemptResult | null>(null);
  const [genForm, setGenForm] = useState({ titleEn: '', gradeLevel: 5, questionCount: 5, timeLimitMinutes: 20 });
  const [msg, setMsg] = useState('');

  const loadAll = async () => {
    const qs = gradeFilter ? `?grade=${gradeFilter}` : '';
    const [exRes, histRes] = await Promise.all([
      apiRequest<{ exams: ExamItem[] }>(`/exams${qs}`),
      apiRequest<{ attempts: Array<{ id: string; title_en: string; percentage: number; status: string; submitted_at: string }> }>('/exams/attempts/my'),
    ]);
    setExams(exRes.exams || []);
    setHistory(histRes.attempts || []);

    if (user?.role === 'teacher' || user?.role === 'admin') {
      const qRes = await apiRequest<{ queue: typeof queue }>('/exams/grading-queue').catch(() => ({ queue: [] }));
      setQueue(qRes.queue || []);
    }
  };

  useEffect(() => {
    loadAll().catch(() => {});
  }, [gradeFilter, user]);

  useEffect(() => {
    if (!activeAttempt || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeAttempt, secondsLeft]);

  const startExam = async (examId: string) => {
    setSubmittedResult(null);
    const data = await apiRequest<ActiveAttempt>(`/exams/${examId}/start`, { method: 'POST' });
    setActiveAttempt(data);
    setAnswers({});
    setSecondsLeft(data.exam.timeLimitMinutes * 60);
  };

  const submitAttempt = async () => {
    if (!activeAttempt) return;
    const totalAllowed = activeAttempt.exam.timeLimitMinutes * 60;
    const payload = {
      answers: activeAttempt.questions.map((q) => ({
        questionId: q.id,
        answerText: answers[q.id]?.answerText || '',
        selectedChoiceId: answers[q.id]?.selectedChoiceId ?? null,
      })),
      timeSpentSeconds: Math.max(1, totalAllowed - secondsLeft),
    };
    const res = await apiRequest<AttemptResult>(`/exams/attempts/${activeAttempt.attemptId}/submit`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setActiveAttempt(null);
    setSubmittedResult(res);
    loadAll();
  };

  const generateRandomExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genForm.titleEn) return;
    await apiRequest('/exams/generate', { method: 'POST', body: JSON.stringify(genForm) });
    setGenForm({ ...genForm, titleEn: '' });
    setMsg('Random examination generated successfully!');
    loadAll();
  };

  const gradeWrittenAnswer = async (answerId: string, pts: number) => {
    await apiRequest(`/exams/answers/${answerId}/grade`, {
      method: 'POST',
      body: JSON.stringify({ pointsAwarded: pts, teacherFeedback: 'Graded in Examination Center.' }),
    });
    setMsg('Written answer graded & student notified!');
    loadAll();
  };

  if (activeAttempt) {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="rounded-2xl bg-brand-700 text-white p-5 flex items-center justify-between sticky top-20 z-10 shadow-lg">
          <div>
            <h1 className="text-lg font-extrabold">{bi(activeAttempt.exam.titleEn, activeAttempt.exam.titleKm)}</h1>
            <div className="text-xs text-brand-100">Max Score: {activeAttempt.exam.maxScore} points</div>
          </div>
          <div className="px-4 py-2 rounded-xl bg-white/15 font-mono font-extrabold text-lg flex items-center gap-2">
            <Clock className="w-5 h-5" /> {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </div>
        </div>

        <div className="space-y-4">
          {activeAttempt.questions.map((q, idx) => (
            <div key={q.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
              <div className="text-xs font-bold text-slate-500">Question {idx + 1} • {q.points} points ({q.questionType.replace(/_/g, ' ')})</div>
              <div className="font-semibold text-sm">{bi(q.promptEn, q.promptKm)}</div>
              {q.choices.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.choices.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs cursor-pointer">
                      <input
                        type="radio"
                        name={`ex-${q.id}`}
                        checked={answers[q.id]?.selectedChoiceId === c.id}
                        onChange={() => setAnswers({ ...answers, [q.id]: { answerText: c.label, selectedChoiceId: c.id } })}
                      />
                      <b>{c.label}.</b> {bi(c.textEn, c.textKm)}
                    </label>
                  ))}
                </div>
              ) : (
                <textarea
                  rows={q.questionType === 'short_answer' || q.questionType === 'proof_explanation' ? 3 : 1}
                  placeholder="Type your answer..."
                  value={answers[q.id]?.answerText || ''}
                  onChange={(e) => setAnswers({ ...answers, [q.id]: { answerText: e.target.value } })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              )}
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-3">
          <button onClick={() => setActiveAttempt(null)} className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-bold">
            Cancel
          </button>
          <button onClick={submitAttempt} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold">
            Submit Examination
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2"><Award className="w-6 h-6 text-brand-600" /> {t('examCenter')}</h1>
          <p className="text-sm text-slate-500">Timed examinations, automatic objective grading, manual written review, and exam history.</p>
        </div>
        <select value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)} className="px-3 py-2 rounded-xl border dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-sm">
          <option value="">{t('allGrades')}</option>
          {[4, 5, 6, 7].map((g) => <option key={g} value={g}>Grade {g}</option>)}
        </select>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">{msg}</div>}

      {/* Post-Submission Result Review */}
      {submittedResult && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border-2 border-emerald-500 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-emerald-600">
              Examination Submitted! Score: {submittedResult.totalScore} / {submittedResult.maxScore} ({submittedResult.percentage}%)
            </h2>
            {submittedResult.hasPendingManual && (
              <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">Written answer pending teacher review</span>
            )}
          </div>
          <div className="space-y-2">
            {submittedResult.breakdown.map((b, i) => (
              <div key={b.questionId} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1">
                <div className="font-bold">Q{i + 1}: {b.promptEn}</div>
                <div>Your Answer: <b>{b.studentAnswer || '(blank)'}</b> | Correct: <b>{b.correctAnswer}</b> | Awarded: <b>{b.pointsAwarded}/{b.maxPoints}</b></div>
                <div className="text-slate-500">Solution: {b.solutionEn}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Teacher/Admin Quick Random Exam Generator */}
      {(user?.role === 'teacher' || user?.role === 'admin') && (
        <form onSubmit={generateRandomExam} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-600" /> Auto-Generate Random Exam
            </label>
            <input
              type="text"
              required
              placeholder="Exam title (e.g. Grade 5 Fractions Midterm)"
              value={genForm.titleEn}
              onChange={(e) => setGenForm({ ...genForm, titleEn: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs"
            />
          </div>
          <label className="text-xs font-bold">
            Grade
            <select value={genForm.gradeLevel} onChange={(e) => setGenForm({ ...genForm, gradeLevel: Number(e.target.value) })} className="block mt-1 px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs">
              {[4, 5, 6, 7].map((g) => <option key={g} value={g}>G{g}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold">
            Questions
            <input type="number" min={1} max={20} value={genForm.questionCount} onChange={(e) => setGenForm({ ...genForm, questionCount: Number(e.target.value) })} className="block mt-1 px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs w-20" />
          </label>
          <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold flex items-center gap-1">
            <PlusCircle className="w-4 h-4" /> Generate Exam
          </button>
        </form>
      )}

      {/* Available Exams */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {exams.map((ex) => (
          <div key={ex.id} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between space-y-3 shadow-sm">
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-brand-600">
                <span>Grade {ex.grade_level} • {ex.exam_type.replace(/_/g, ' ').toUpperCase()}</span>
                <span>{ex.time_limit_minutes} mins</span>
              </div>
              <h3 className="text-base font-extrabold mt-1">{bi(ex.title_en, ex.title_km)}</h3>
              <p className="text-xs text-slate-500 mt-1">{ex.question_count} questions • {ex.total_points} points • Pass ≥ {ex.passing_score_percent}%</p>
            </div>
            <button
              onClick={() => startExam(ex.id)}
              className="w-full py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Play className="w-4 h-4" /> Start Timed Examination
            </button>
          </div>
        ))}
      </div>

      {/* Teacher Manual Grading Queue */}
      {(user?.role === 'teacher' || user?.role === 'admin') && queue.length > 0 && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-bold flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-amber-500" /> Teacher Manual Grading Queue ({queue.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {queue.map((item) => (
              <div key={item.answer_id} className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs space-y-2">
                <div className="font-bold">{item.student_name} — {item.exam_title_en}</div>
                <div className="text-slate-600 dark:text-slate-300">{item.prompt_en}</div>
                <div className="p-2 rounded bg-slate-100 dark:bg-slate-800 font-mono">{item.answer_text}</div>
                <div className="flex gap-2">
                  <button onClick={() => gradeWrittenAnswer(item.answer_id, item.max_points)} className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold">
                    Award {item.max_points} pts
                  </button>
                  <button onClick={() => gradeWrittenAnswer(item.answer_id, Math.round(item.max_points / 2))} className="px-3 py-1 rounded-lg bg-amber-500 text-white font-bold">
                    Award {Math.round(item.max_points / 2)} pts
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Exam History */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h2 className="font-bold">My Examination History</h2>
        {history.length === 0 ? (
          <div className="text-xs text-slate-500">No completed attempts yet.</div>
        ) : (
          <div className="space-y-2">
            {history.map((h) => (
              <div key={h.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold">{h.title_en}</div>
                  <div className="text-slate-500">{h.submitted_at ? new Date(h.submitted_at).toLocaleString() : 'In progress'}</div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-sm text-brand-600">{h.percentage}%</div>
                  <div className="uppercase text-[10px] text-slate-400">{h.status}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
