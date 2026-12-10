import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, Clock, Plus, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest } from '../lib/api';

interface LessonSummary {
  id: string;
  slug: string;
  subject_category: string;
  difficulty_level: string;
  estimated_minutes: number;
  grade_level: number;
  curriculum_code: string;
  topic_number: number;
  title_en: string;
  title_km: string;
  summary_en: string;
  summary_km: string;
  progress: { status: string; progress_percent: number } | null;
}

export const LessonLibraryPage: React.FC = () => {
  const { user } = useAuth();
  const { bi, t } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();

  const [lessons, setLessons] = useState<LessonSummary[]>([]);
  const [chapters, setChapters] = useState<Array<{ id: string; grade_level: number; title_en: string }>>([]);
  const [grade, setGrade] = useState(searchParams.get('grade') || '');
  const [curriculum, setCurriculum] = useState('');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newLesson, setNewLesson] = useState({
    gradeLevel: 5,
    chapterId: '',
    subjectCategory: 'Fractions',
    titleEn: '',
    titleKm: '',
    theoryEn: '',
    theoryKm: '',
  });

  const loadLessons = async () => {
    const qs = new URLSearchParams();
    if (grade) qs.set('grade', grade);
    if (curriculum) qs.set('curriculum', curriculum);
    if (search) qs.set('search', search);
    const data = await apiRequest<{ lessons: LessonSummary[] }>(`/lessons?${qs.toString()}`);
    setLessons(data.lessons || []);
  };

  useEffect(() => {
    loadLessons().catch(() => {});
  }, [grade, curriculum]);

  useEffect(() => {
    if (user?.role === 'admin' || user?.role === 'teacher') {
      apiRequest<{ chapters: Array<{ id: string; grade_level: number; title_en: string }> }>('/curriculum/chapters')
        .then((d) => {
          setChapters(d.chapters || []);
          if (d.chapters?.[0]) setNewLesson((l) => ({ ...l, chapterId: d.chapters[0].id }));
        })
        .catch(() => {});
    }
  }, [user]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadLessons();
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLesson.chapterId || !newLesson.titleEn) return;
    const slug = `custom-${Date.now()}-${newLesson.titleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30)}`;
    await apiRequest('/lessons', {
      method: 'POST',
      body: JSON.stringify({
        chapterId: newLesson.chapterId,
        gradeLevel: newLesson.gradeLevel,
        curriculumCode: 'shared',
        slug,
        subjectCategory: newLesson.subjectCategory,
        difficultyLevel: 'medium',
        estimatedMinutes: 40,
        diagramType: 'number_line',
        en: {
          title: newLesson.titleEn,
          learningObjectives: ['Understand core concepts and solve exercises'],
          prerequisiteKnowledge: ['Basic arithmetic'],
          theoryExplanation: newLesson.theoryEn || 'Step-by-step explanation.',
          importantDefinitions: [],
          formulaExplanations: [],
          workedExamples: [],
          realLifeApplications: ['Everyday math applications'],
          easyExercises: ['Practice question 1'],
          mediumExercises: ['Practice question 2'],
          advancedExercises: ['Challenge question 3'],
          answerKeys: ['Verified'],
          detailedSolutions: ['Solve step-by-step'],
          commonMistakes: ['Check units carefully'],
          lessonSummary: newLesson.titleEn,
          endQuiz: [],
        },
        km: {
          title: newLesson.titleKm || newLesson.titleEn,
          learningObjectives: ['យល់ដឹងពីគោលគំនិតស្នូល'],
          prerequisiteKnowledge: ['ប្រមាណវិធីមូលដ្ឋាន'],
          theoryExplanation: newLesson.theoryKm || newLesson.theoryEn || 'ការពន្យល់តាមលំដាប់។',
          importantDefinitions: [],
          formulaExplanations: [],
          workedExamples: [],
          realLifeApplications: ['ការអនុវត្តប្រចាំថ្ងៃ'],
          easyExercises: ['លំហាត់ទី១'],
          mediumExercises: ['លំហាត់ទី២'],
          advancedExercises: ['លំហាត់ទី៣'],
          answerKeys: ['ត្រឹមត្រូវ'],
          detailedSolutions: ['ដោះស្រាយតាមជំហាន'],
          commonMistakes: ['ពិនិត្យឯកតា'],
          lessonSummary: newLesson.titleKm || newLesson.titleEn,
          endQuiz: [],
        },
      }),
    });
    setShowCreate(false);
    setNewLesson({ ...newLesson, titleEn: '', titleKm: '', theoryEn: '', theoryKm: '' });
    loadLessons();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">{t('lessonLibrary')}</h1>
          <p className="text-sm text-slate-500">Complete 20-section bilingual mathematics lessons for Grades 4–7 ({lessons.length} lessons)</p>
        </div>
        {(user?.role === 'admin' || user?.role === 'teacher') && (
          <button
            onClick={() => setShowCreate((s) => !s)}
            className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Create Lesson
          </button>
        )}
      </div>

      {showCreate && (
        <form onSubmit={handleCreateLesson} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <h2 className="font-bold text-sm">Add New Bilingual Lesson</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={newLesson.gradeLevel}
              onChange={(e) => setNewLesson({ ...newLesson, gradeLevel: Number(e.target.value) })}
              className="px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs"
            >
              {[4, 5, 6, 7].map((g) => <option key={g} value={g}>Grade {g}</option>)}
            </select>
            <select
              value={newLesson.chapterId}
              onChange={(e) => setNewLesson({ ...newLesson, chapterId: e.target.value })}
              className="sm:col-span-2 px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs"
            >
              {chapters.map((c) => <option key={c.id} value={c.id}>G{c.grade_level}: {c.title_en}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Lesson Title (English)"
              value={newLesson.titleEn}
              onChange={(e) => setNewLesson({ ...newLesson, titleEn: e.target.value })}
              className="px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs"
            />
            <input
              type="text"
              placeholder="ចំណងជើងមេរៀន (Khmer)"
              value={newLesson.titleKm}
              onChange={(e) => setNewLesson({ ...newLesson, titleKm: e.target.value })}
              className="px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs font-khmer"
            />
          </div>
          <textarea
            placeholder="Theory explanation..."
            value={newLesson.theoryEn}
            onChange={(e) => setNewLesson({ ...newLesson, theoryEn: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs"
            rows={2}
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
            Save Lesson
          </button>
        </form>
      )}

      {/* Filters */}
      <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder={t('search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>
        <select
          value={grade}
          onChange={(e) => {
            setGrade(e.target.value);
            if (e.target.value) setSearchParams({ grade: e.target.value });
            else setSearchParams({});
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        >
          <option value="">{t('allGrades')}</option>
          <option value="4">{t('grade4')}</option>
          <option value="5">{t('grade5')}</option>
          <option value="6">{t('grade6')}</option>
          <option value="7">{t('grade7')}</option>
        </select>
        <select
          value={curriculum}
          onChange={(e) => setCurriculum(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
        >
          <option value="">All Curricula</option>
          <option value="cambodian">{t('cambodianCurriculum')}</option>
          <option value="international">{t('internationalCurriculum')}</option>
          <option value="shared">{t('sharedCurriculum')}</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-sm font-bold">
          Filter
        </button>
      </form>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {lessons.map((l) => (
          <Link
            key={l.id}
            to={`/lessons/${l.slug}`}
            className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 hover:border-brand-400 hover:shadow-md transition-all flex flex-col justify-between space-y-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span className="px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-900/40 text-brand-700 dark:text-brand-300">
                  Grade {l.grade_level} • Topic {l.topic_number}
                </span>
                <span className="uppercase text-slate-400">{l.curriculum_code}</span>
              </div>
              <h3 className="font-bold text-base leading-snug">{bi(l.title_en, l.title_km)}</h3>
              <p className="text-xs text-slate-500 line-clamp-2">{bi(l.summary_en, l.summary_km)}</p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500">
              <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {l.estimated_minutes}m</span>
              {l.progress?.status === 'completed' ? (
                <span className="flex items-center gap-1 text-emerald-600 font-bold"><CheckCircle2 className="w-3.5 h-3.5" /> Completed</span>
              ) : (
                <span className="flex items-center gap-1 text-brand-600 font-bold"><BookOpen className="w-3.5 h-3.5" /> Study Lesson</span>
              )}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};
