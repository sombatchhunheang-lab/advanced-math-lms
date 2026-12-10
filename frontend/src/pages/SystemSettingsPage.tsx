import React, { useEffect, useState } from 'react';
import { Database, Save, Settings } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest, downloadAuthorizedFile } from '../lib/api';

export const SystemSettingsPage: React.FC = () => {
  const { t } = useI18n();
  const [settings, setSettings] = useState({
    schoolNameEn: '',
    schoolNameKm: '',
    academicYear: '',
    defaultCurriculum: 'shared',
    defaultLanguage: 'en',
    aiTutorEnabled: true,
    curriculumDisclaimerEn: '',
    curriculumDisclaimerKm: '',
  });
  const [logs, setLogs] = useState<Array<{ id: string; action: string; entity_type: string; user_email: string; created_at: string }>>([]);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    apiRequest<{ settings: Record<string, unknown> | null }>('/settings/school')
      .then((d) => {
        if (d.settings) {
          setSettings({
            schoolNameEn: String(d.settings.school_name_en || ''),
            schoolNameKm: String(d.settings.school_name_km || ''),
            academicYear: String(d.settings.academic_year || ''),
            defaultCurriculum: String(d.settings.default_curriculum || 'shared'),
            defaultLanguage: String(d.settings.default_language || 'en'),
            aiTutorEnabled: Boolean(d.settings.ai_tutor_enabled ?? true),
            curriculumDisclaimerEn: String(d.settings.curriculum_disclaimer_en || ''),
            curriculumDisclaimerKm: String(d.settings.curriculum_disclaimer_km || ''),
          });
        }
      })
      .catch(() => {});

    apiRequest<{ logs: typeof logs }>('/settings/audit-logs?limit=30')
      .then((d) => setLogs(d.logs || []))
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/settings/school', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
    setSavedMsg('System settings saved!');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2"><Settings className="w-6 h-6 text-brand-600" /> {t('systemSettings')}</h1>
          <p className="text-sm text-slate-500">Configure school branding, bilingual defaults, audit logs, and database backups.</p>
        </div>
        <button
          onClick={() => downloadAuthorizedFile('/settings/backup/export', 'advanced-math-lms-backup.json')}
          className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
        >
          <Database className="w-4 h-4" /> Export DB Backup (JSON)
        </button>
      </div>

      {savedMsg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">{savedMsg}</div>}

      <form onSubmit={handleSave} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="text-xs font-bold">
            School Name (English)
            <input type="text" value={settings.schoolNameEn} onChange={(e) => setSettings({ ...settings, schoolNameEn: e.target.value })} className="mt-1 block w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs" />
          </label>
          <label className="text-xs font-bold">
            School Name (Khmer)
            <input type="text" value={settings.schoolNameKm} onChange={(e) => setSettings({ ...settings, schoolNameKm: e.target.value })} className="mt-1 block w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs font-khmer" />
          </label>
          <label className="text-xs font-bold">
            Academic Year
            <input type="text" value={settings.academicYear} onChange={(e) => setSettings({ ...settings, academicYear: e.target.value })} className="mt-1 block w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs" />
          </label>
          <label className="text-xs font-bold">
            Default Curriculum
            <select value={settings.defaultCurriculum} onChange={(e) => setSettings({ ...settings, defaultCurriculum: e.target.value })} className="mt-1 block w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs">
              <option value="shared">Shared Core</option>
              <option value="cambodian">Cambodian National</option>
              <option value="international">International</option>
            </select>
          </label>
        </div>

        <label className="block text-xs font-bold">
          Curriculum Alignment Disclaimer (English)
          <textarea rows={2} value={settings.curriculumDisclaimerEn} onChange={(e) => setSettings({ ...settings, curriculumDisclaimerEn: e.target.value })} className="mt-1 block w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs" />
        </label>

        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-xs font-bold">
            <input type="checkbox" checked={settings.aiTutorEnabled} onChange={(e) => setSettings({ ...settings, aiTutorEnabled: e.target.checked })} />
            Enable AI Mathematics Tutor
          </label>
          <button type="submit" className="px-5 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold flex items-center gap-1.5">
            <Save className="w-4 h-4" /> Save Settings
          </button>
        </div>
      </form>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <h2 className="font-bold">Security & Activity Audit Logs</h2>
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {logs.map((l) => (
            <div key={l.id} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold text-brand-600">{l.action}</span> • {l.entity_type} • {l.user_email || 'System'}
              </div>
              <span className="text-slate-400">{new Date(l.created_at).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
