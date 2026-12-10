import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, Eye, HelpCircle, Lightbulb } from 'lucide-react';
import { LessonDiagram } from '../components/LessonDiagram';
import { MathFormula, MathText } from '../components/MathFormula';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest } from '../lib/api';

interface LessonTranslation {
  title: string;
  learning_objectives: string[];
  prerequisite_knowledge: string[];
  theory_explanation: string;
  important_definitions: Array<{ term: string; definition: string }>;
  formula_explanations: Array<{ name?: string; formula: string; variables?: Array<{ symbol: string; meaning: string }> }>;
  worked_examples: Array<{ title: string; problem: string; steps: string[]; answer: string }>;
  real_life_applications: string[];
  easy_exercises: string[];
  medium_exercises: string[];
  advanced_exercises: string[];
  answer_keys: string[];
  detailed_solutions: string[];
  common_mistakes: string[];
  lesson_summary: string;
  end_quiz: Array<{ id?: string; question: string; options: string[]; correctAnswer: string; explanation?: string }>;
}

interface LessonResponse {
  lesson: {
    id: string;
    slug: string;
    grade_level: number;
    subject_category: string;
    difficulty_level: string;
    estimated_minutes: number;
    diagram_type: string;
    curriculum_code: string;
  };
  translations: { en: LessonTranslation | null; km: LessonTranslation | null };
  progress: { status: string; progress_percent: number; quiz_score: number | null } | null;
}

export const LessonDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { lang } = useI18n();
  const [data, setData] = useState<LessonResponse | null>(null);
  const [viewLang, setViewLang] = useState<'en' | 'km'>(lang);
  const [exTab, setExTab] = useState<'easy' | 'medium' | 'advanced'>('easy');
  const [showSolutions, setShowSolutions] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizResult, setQuizResult] = useState<{ scorePercent: number; correctCount: number; totalQuestions: number } | null>(null);
  const [completedMsg, setCompletedMsg] = useState('');

  useEffect(() => {
    setViewLang(lang);
  }, [lang]);

  useEffect(() => {
    if (!id) return;
    apiRequest<LessonResponse>(`/lessons/${id}`).then(setData).catch(() => {});
  }, [id]);

  if (!data) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading lesson...</div>;
  }

  const { lesson, translations, progress } = data;
  const activeT = (viewLang === 'km' ? translations.km : translations.en) || translations.en || translations.km;
  const altT = viewLang === 'km' ? translations.en : translations.km;

  if (!activeT) return null;

  const markComplete = async () => {
    await apiRequest(`/lessons/${lesson.id}/progress`, {
      method: 'POST',
      body: JSON.stringify({ status: 'completed', progressPercent: 100, timeSpentSeconds: 600 }),
    });
    setCompletedMsg('Lesson marked as completed! Progress saved.');
  };

  const submitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiRequest<{ scorePercent: number; correctCount: number; totalQuestions: number }>(
      `/lessons/${lesson.id}/quiz-submit`,
      {
        method: 'POST',
        body: JSON.stringify({ answers: quizAnswers, timeSpentSeconds: 180 }),
      }
    );
    setQuizResult(res);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/lessons" className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-brand-600">
          <ArrowLeft className="w-4 h-4" /> Back to Lessons
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setViewLang((v) => (v === 'en' ? 'km' : 'en'))}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold"
          >
            Switch Lesson View: {viewLang === 'en' ? '🇰🇭 Khmer' : '🇺🇸 English'}
          </button>
          <button
            onClick={markComplete}
            className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" /> {progress?.status === 'completed' ? 'Completed' : 'Mark Complete'}
          </button>
        </div>
      </div>

      {completedMsg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">{completedMsg}</div>}

      {/* 1-3. Bilingual Title, Grade Level, Subject Category */}
      <div className="rounded-2xl bg-gradient-to-r from-brand-700 to-brand-500 text-white p-6 space-y-2 shadow-lg">
        <div className="flex flex-wrap gap-2 text-xs font-bold uppercase">
          <span className="px-2.5 py-0.5 rounded-full bg-white/20">Grade {lesson.grade_level}</span>
          <span className="px-2.5 py-0.5 rounded-full bg-white/20">{lesson.subject_category}</span>
          <span className="px-2.5 py-0.5 rounded-full bg-white/20">{lesson.curriculum_code}</span>
        </div>
        <h1 className="text-2xl font-extrabold">{activeT.title}</h1>
        {altT && <p className="text-sm text-brand-100 font-khmer">{altT.title}</p>}
      </div>

      {/* 4 & 5. Learning Objectives & Prerequisites */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="font-bold text-sm uppercase text-brand-600 mb-2">Learning Objectives / គោលបំណងសិក្សា</h2>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            {activeT.learning_objectives.map((o, i) => <li key={i}>{o}</li>)}
          </ul>
        </div>
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5">
          <h2 className="font-bold text-sm uppercase text-amber-600 mb-2">Prerequisite Knowledge / ចំណេះដឹងមុន</h2>
          <ul className="list-disc pl-5 space-y-1 text-sm">
            {activeT.prerequisite_knowledge.map((p, i) => <li key={i}>{p}</li>)}
          </ul>
        </div>
      </div>

      {/* 6 & 12. Simple Theory & Visual Diagram */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div>
          <h2 className="text-lg font-bold mb-2">Theory Explanation / ទ្រឹស្តីមេរៀន</h2>
          <div className="text-sm leading-relaxed text-slate-700 dark:text-slate-200">
            <MathText text={activeT.theory_explanation} />
          </div>
        </div>
        <LessonDiagram diagramType={lesson.diagram_type} gradeLevel={lesson.grade_level} title={lesson.subject_category} />
      </div>

      {/* 7, 8, 9. Definitions, Mathematical Formulas & Variable Explanations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-bold">Important Definitions / និយមន័យសំខាន់ៗ</h2>
          {activeT.important_definitions.map((d, i) => (
            <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-sm">
              <div className="font-bold text-brand-600">{d.term}</div>
              <div className="text-slate-600 dark:text-slate-300 mt-0.5">{d.definition}</div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-bold">Formulas & Variables / រូបមន្ត និងអថេរ</h2>
          {activeT.formula_explanations.map((f, i) => (
            <div key={i} className="p-3 rounded-xl bg-brand-50/70 dark:bg-brand-900/20 border border-brand-200 dark:border-brand-800 space-y-2">
              {f.name && <div className="text-xs font-bold text-brand-700 dark:text-brand-300">{f.name}</div>}
              <div className="py-1 overflow-x-auto"><MathFormula latex={f.formula} displayMode /></div>
              {f.variables && (
                <div className="text-xs space-y-1">
                  {f.variables.map((v, vi) => (
                    <div key={vi}><b>{v.symbol}</b>: {v.meaning}</div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 10 & 11. Step-by-Step Worked Examples & Real-Life Applications */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-bold flex items-center gap-2"><Lightbulb className="w-4 h-4 text-amber-500" /> Worked Examples / ឧទាហរណ៍គំរូ</h2>
          {activeT.worked_examples.map((ex, i) => (
            <div key={i} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-sm space-y-2">
              <div className="font-bold">{ex.title}</div>
              <div className="text-slate-700 dark:text-slate-200">{ex.problem}</div>
              <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                {ex.steps.map((st, si) => <li key={si}>{st}</li>)}
              </ol>
              <div className="text-xs font-extrabold text-emerald-600">Answer: {ex.answer}</div>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-bold">Real-Life Applications / ការអនុវត្តក្នុងជីវិតពិត</h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700 dark:text-slate-300">
            {activeT.real_life_applications.map((a, i) => <li key={i}>{a}</li>)}
          </ul>
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <h3 className="font-bold text-rose-600 flex items-center gap-1.5 text-sm mb-2">
              <AlertTriangle className="w-4 h-4" /> Common Mistakes / កំហុសដែលកើតមានញឹកញាប់
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600 dark:text-slate-400">
              {activeT.common_mistakes.map((m, i) => <li key={i}>{m}</li>)}
            </ul>
          </div>
        </div>
      </div>

      {/* 13, 14, 15, 16, 17. Exercises (Easy/Medium/Advanced) + Reveal Answer Keys & Detailed Solutions */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-lg">Practice Exercises / លំហាត់អនុវត្ត</h2>
          <div className="flex gap-2">
            {(['easy', 'medium', 'advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                onClick={() => setExTab(lvl)}
                className={`px-3 py-1 rounded-lg text-xs font-bold capitalize ${
                  exTab === lvl ? 'bg-brand-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <ol className="list-decimal pl-5 space-y-2 text-sm">
          {(exTab === 'easy'
            ? activeT.easy_exercises
            : exTab === 'medium'
            ? activeT.medium_exercises
            : activeT.advanced_exercises
          ).map((q, i) => (
            <li key={i} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">{q}</li>
          ))}
        </ol>

        <button
          onClick={() => setShowSolutions((s) => !s)}
          className="px-4 py-2 rounded-xl border border-brand-300 text-brand-700 dark:text-brand-300 text-xs font-bold inline-flex items-center gap-1.5"
        >
          <Eye className="w-4 h-4" /> {showSolutions ? 'Hide Answer Keys & Solutions' : 'Reveal Answer Keys & Detailed Solutions'}
        </button>

        {showSolutions && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-xs space-y-1">
              <div className="font-bold text-emerald-700 dark:text-emerald-300 mb-1">Answer Keys</div>
              {activeT.answer_keys.map((a, i) => <div key={i}>{i + 1}. {a}</div>)}
            </div>
            <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs space-y-1">
              <div className="font-bold mb-1">Detailed Solutions</div>
              {activeT.detailed_solutions.map((s, i) => <div key={i}>{i + 1}. {s}</div>)}
            </div>
          </div>
        )}
      </div>

      {/* 19. Lesson Summary */}
      <div className="rounded-2xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 p-5">
        <h2 className="font-bold text-sky-800 dark:text-sky-300 mb-1">Lesson Summary / សង្ខេបមេរៀន</h2>
        <div className="text-sm text-sky-900 dark:text-sky-100"><MathText text={activeT.lesson_summary} /></div>
      </div>

      {/* 20. End-of-Lesson Quiz */}
      {activeT.end_quiz && activeT.end_quiz.length > 0 && (
        <form onSubmit={submitQuiz} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-brand-600" /> End-of-Lesson Quiz / តេស្តចុងមេរៀន
          </h2>
          {activeT.end_quiz.map((q, idx) => {
            const key = q.id || String(idx);
            return (
              <div key={key} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-2 text-sm">
                <div className="font-bold">{idx + 1}. {q.question}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt) => (
                    <label key={opt} className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer hover:bg-white dark:hover:bg-slate-900">
                      <input
                        type="radio"
                        name={`quiz-${key}`}
                        value={opt}
                        checked={quizAnswers[key] === opt}
                        onChange={(e) => setQuizAnswers({ ...quizAnswers, [key]: e.target.value })}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold">
            Submit End-of-Lesson Quiz
          </button>

          {quizResult && (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 text-sm font-bold text-emerald-800 dark:text-emerald-300">
              Score: {quizResult.correctCount} / {quizResult.totalQuestions} ({quizResult.scorePercent}%) — Progress updated!
            </div>
          )}
        </form>
      )}
    </div>
  );
};
