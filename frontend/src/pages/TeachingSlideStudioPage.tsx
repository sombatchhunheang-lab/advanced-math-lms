import React, { useEffect, useState } from 'react';
import { Download, Presentation, Sparkles, Trash2 } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest, downloadAuthorizedFile } from '../lib/api';

interface SlideDeck {
  id: string;
  title_en: string;
  title_km: string;
  deck_type: string;
  template_name: string;
  language: string;
  grade_level: number;
  slides_payload: Array<{ slideNumber: number; title: string; subtitle: string }>;
  created_at: string;
}

export const TeachingSlideStudioPage: React.FC = () => {
  const { t } = useI18n();
  const [lessons, setLessons] = useState<Array<{ id: string; title_en: string; grade_level: number }>>([]);
  const [decks, setDecks] = useState<SlideDeck[]>([]);
  const [form, setForm] = useState({
    lessonId: '',
    gradeLevel: 5,
    deckType: 'full_lesson',
    templateName: 'angkor_blue',
    language: 'bilingual',
    schoolName: 'Cambodia STEM Mathematics Academy',
  });
  const [generating, setGenerating] = useState(false);
  const [previewDeck, setPreviewDeck] = useState<SlideDeck | null>(null);

  const loadData = async () => {
    const [lRes, sRes] = await Promise.all([
      apiRequest<{ lessons: Array<{ id: string; title_en: string; grade_level: number }> }>('/lessons'),
      apiRequest<{ slides: SlideDeck[] }>('/studio/slides'),
    ]);
    setLessons(lRes.lessons || []);
    setDecks(sRes.slides || []);
    if (lRes.lessons?.[0]) {
      setForm((f) => ({ ...f, lessonId: f.lessonId || lRes.lessons[0].id }));
    }
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await apiRequest<{ slideDeck: SlideDeck }>('/studio/pptx/generate', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setPreviewDeck(res.slideDeck);
      loadData();
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/studio/slides/${id}`, { method: 'DELETE' });
    loadData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2"><Presentation className="w-6 h-6 text-brand-600" /> {t('slideStudio')}</h1>
        <p className="text-sm text-slate-500">Generate editable 15-slide PowerPoint (.pptx) decks with bilingual Khmer & English support.</p>
      </div>

      <form onSubmit={handleGenerate} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="text-xs font-bold">
            Select Lesson
            <select
              value={form.lessonId}
              onChange={(e) => {
                const selected = lessons.find((l) => l.id === e.target.value);
                setForm({ ...form, lessonId: e.target.value, gradeLevel: selected?.grade_level || form.gradeLevel });
              }}
              className="mt-1 block w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs"
            >
              {lessons.map((l) => <option key={l.id} value={l.id}>G{l.grade_level}: {l.title_en}</option>)}
            </select>
          </label>

          <label className="text-xs font-bold">
            Deck Structure
            <select value={form.deckType} onChange={(e) => setForm({ ...form, deckType: e.target.value })} className="mt-1 block w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs">
              <option value="full_lesson">Full Lesson (15 Slides)</option>
              <option value="formula_deck">Formula Presentation</option>
              <option value="exercise_slides">Exercise Slides</option>
              <option value="exam_slides">Examination Slides</option>
              <option value="revision">Revision Presentation</option>
              <option value="chapter_summary">Chapter Summary</option>
            </select>
          </label>

          <label className="text-xs font-bold">
            Slide Template
            <select value={form.templateName} onChange={(e) => setForm({ ...form, templateName: e.target.value })} className="mt-1 block w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs">
              <option value="angkor_blue">Angkor Royal Blue</option>
              <option value="emerald_chalkboard">Emerald Chalkboard</option>
              <option value="sunrise_modern">Sunrise Modern</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <label className="text-xs font-bold">
            Language
            <select value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} className="mt-1 block w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs">
              <option value="bilingual">Bilingual (Khmer + English)</option>
              <option value="en">English Only</option>
              <option value="km">Khmer Only</option>
            </select>
          </label>

          <label className="text-xs font-bold">
            School Branding
            <input type="text" value={form.schoolName} onChange={(e) => setForm({ ...form, schoolName: e.target.value })} className="mt-1 block w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs" />
          </label>

          <button type="submit" disabled={generating} className="py-2.5 px-4 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center justify-center gap-1.5">
            <Sparkles className="w-4 h-4" /> {generating ? 'Generating PPTX...' : 'Generate PowerPoint (.pptx)'}
          </button>
        </div>
      </form>

      {previewDeck && (
        <div className="rounded-2xl bg-brand-50 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-brand-700 dark:text-brand-300">Generated Deck Outline ({previewDeck.slides_payload.length} Slides): {previewDeck.title_en}</h2>
            <button
              onClick={() => downloadAuthorizedFile(`/studio/slides/${previewDeck.id}/download`, `${previewDeck.title_en}.pptx`)}
              className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" /> Download .pptx
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {previewDeck.slides_payload.map((s) => (
              <div key={s.slideNumber} className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px]">
                <div className="font-extrabold text-brand-600">Slide {s.slideNumber}</div>
                <div className="font-bold line-clamp-2 mt-0.5">{s.title}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h2 className="font-bold">Generated Presentation Library ({decks.length})</h2>
        <div className="space-y-2">
          {decks.map((d) => (
            <div key={d.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <div className="font-bold">{d.title_en}</div>
                <div className="text-slate-500">
                  {d.deck_type} • {d.template_name} • {d.slides_payload?.length || 15} slides • {d.language}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => downloadAuthorizedFile(`/studio/slides/${d.id}/download`, `${d.title_en}.pptx`)}
                  className="px-3 py-1.5 rounded-lg bg-brand-600 text-white font-bold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> PPTX
                </button>
                <button onClick={() => handleDelete(d.id)} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
