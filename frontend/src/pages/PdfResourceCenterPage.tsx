import React, { useEffect, useState } from 'react';
import { Download, FileText, Sparkles, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest, downloadAuthorizedFile, getAccessToken } from '../lib/api';

interface ResourceItem {
  id: string;
  title_en: string;
  title_km: string;
  resource_type: string;
  language: string;
  grade_level: number | null;
  file_size_bytes: number;
  created_at: string;
}

export const PdfResourceCenterPage: React.FC = () => {
  const { user } = useAuth();
  const { bi, t } = useI18n();
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [lessons, setLessons] = useState<Array<{ id: string; title_en: string; grade_level: number }>>([]);
  const [form, setForm] = useState({
    resourceType: 'worksheet_pdf',
    lessonId: '',
    gradeLevel: 5,
    language: 'bilingual',
    includeAnswerKey: true,
  });
  const [generating, setGenerating] = useState(false);

  const loadData = async () => {
    const [rRes, lRes] = await Promise.all([
      apiRequest<{ resources: ResourceItem[] }>('/studio/resources'),
      apiRequest<{ lessons: Array<{ id: string; title_en: string; grade_level: number }> }>('/lessons'),
    ]);
    setResources(rRes.resources || []);
    setLessons(lRes.lessons || []);
    if (lRes.lessons?.[0]) setForm((f) => ({ ...f, lessonId: f.lessonId || lRes.lessons[0].id }));
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      await apiRequest('/studio/pdf/generate', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      loadData();
    } finally {
      setGenerating(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('titleEn', file.name);
    const token = getAccessToken();
    const base = import.meta.env.VITE_API_URL || '/api/v1';
    await fetch(`${base}/studio/resources/upload`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    });
    loadData();
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/studio/resources/${id}`, { method: 'DELETE' });
    loadData();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2"><FileText className="w-6 h-6 text-emerald-600" /> {t('pdfCenter')}</h1>
        <p className="text-sm text-slate-500">Printable A4 PDF worksheets, lesson handouts, formula reference sheets, and embedded Khmer Unicode documents.</p>
      </div>

      {(user?.role === 'admin' || user?.role === 'teacher') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleGenerate} className="lg:col-span-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <h2 className="font-bold text-sm">Generate A4 Printable PDF</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="text-xs font-bold">
                Document Type
                <select value={form.resourceType} onChange={(e) => setForm({ ...form, resourceType: e.target.value })} className="mt-1 block w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs">
                  <option value="worksheet_pdf">Printable Worksheet (A4)</option>
                  <option value="handout_pdf">Lesson Handout</option>
                  <option value="formula_pdf">Formula Reference Sheet</option>
                </select>
              </label>
              <label className="text-xs font-bold sm:col-span-2">
                Source Lesson
                <select
                  value={form.lessonId}
                  onChange={(e) => {
                    const l = lessons.find((x) => x.id === e.target.value);
                    setForm({ ...form, lessonId: e.target.value, gradeLevel: l?.grade_level || form.gradeLevel });
                  }}
                  className="mt-1 block w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs"
                >
                  {lessons.map((l) => <option key={l.id} value={l.id}>G{l.grade_level}: {l.title_en}</option>)}
                </select>
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-semibold">
                <input type="checkbox" checked={form.includeAnswerKey} onChange={(e) => setForm({ ...form, includeAnswerKey: e.target.checked })} />
                Include Separate Teacher Answer Key Page
              </label>
              <button type="submit" disabled={generating} className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> {generating ? 'Generating PDF...' : 'Generate PDF'}
              </button>
            </div>
          </form>

          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-center items-center text-center space-y-3">
            <Upload className="w-7 h-7 text-brand-600" />
            <div className="text-xs font-bold">Upload Custom Resource (PDF/PPTX/PNG)</div>
            <label className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold cursor-pointer">
              Choose File
              <input type="file" accept=".pdf,.pptx,.png,.jpg,.jpeg" onChange={handleUpload} className="hidden" />
            </label>
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h2 className="font-bold">Downloadable PDF & Resource Library ({resources.length})</h2>
        {resources.length === 0 ? (
          <div className="text-xs text-slate-500 py-6 text-center">No resources generated yet. Teachers can generate worksheets or formula sheets above.</div>
        ) : (
          <div className="space-y-2">
            {resources.map((r) => (
              <div key={r.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold">{bi(r.title_en, r.title_km)}</div>
                  <div className="text-slate-500">
                    {r.resource_type.replace(/_/g, ' ')} • {r.grade_level ? `Grade ${r.grade_level}` : 'All Grades'} • {Math.round(r.file_size_bytes / 1024)} KB
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => downloadAuthorizedFile(`/studio/resources/${r.id}/download`, `${r.title_en}.pdf`)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> Download
                  </button>
                  {(user?.role === 'admin' || user?.role === 'teacher') && (
                    <button onClick={() => handleDelete(r.id)} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
