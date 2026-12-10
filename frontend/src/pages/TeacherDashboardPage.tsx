import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ClipboardList, FileText, Plus, Presentation, Users } from 'lucide-react';
import { apiRequest } from '../lib/api';

interface ClassItem {
  id: string;
  name: string;
  name_km: string;
  grade_level: number;
  student_count: number;
}

interface GradingQueueItem {
  answer_id: string;
  student_name: string;
  exam_title_en: string;
  prompt_en: string;
  answer_text: string;
  max_points: number;
}

export const TeacherDashboardPage: React.FC = () => {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [lessons, setLessons] = useState<Array<{ id: string; title_en: string; grade_level: number }>>([]);
  const [queue, setQueue] = useState<GradingQueueItem[]>([]);
  const [students, setStudents] = useState<Array<{ id: string; full_name: string; grade_level: number }>>([]);
  const [newClass, setNewClass] = useState({ gradeLevel: 5, name: '', nameKm: '' });
  const [assignForm, setAssignForm] = useState({ classId: '', lessonId: '', titleEn: '' });
  const [enrollForm, setEnrollForm] = useState({ classId: '', studentId: '' });
  const [msg, setMsg] = useState('');

  const loadData = async () => {
    const [clsRes, lesRes, qRes, stuRes] = await Promise.all([
      apiRequest<{ classes: ClassItem[] }>('/classes').catch(() => ({ classes: [] })),
      apiRequest<{ lessons: Array<{ id: string; title_en: string; grade_level: number }> }>('/lessons').catch(() => ({ lessons: [] })),
      apiRequest<{ queue: GradingQueueItem[] }>('/exams/grading-queue').catch(() => ({ queue: [] })),
      apiRequest<{ users: Array<{ id: string; full_name: string; grade_level: number }> }>('/users?role=student').catch(() => ({ users: [] })),
    ]);
    setClasses(clsRes.classes || []);
    setLessons(lesRes.lessons || []);
    setQueue(qRes.queue || []);
    setStudents(stuRes.users || []);
    if (clsRes.classes?.[0]) {
      setAssignForm((f) => ({ ...f, classId: f.classId || clsRes.classes[0].id }));
      setEnrollForm((f) => ({ ...f, classId: f.classId || clsRes.classes[0].id }));
    }
    if (lesRes.lessons?.[0]) {
      setAssignForm((f) => ({ ...f, lessonId: f.lessonId || lesRes.lessons[0].id }));
    }
    if (stuRes.users?.[0]) {
      setEnrollForm((f) => ({ ...f, studentId: f.studentId || stuRes.users[0].id }));
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClass.name) return;
    await apiRequest('/classes', { method: 'POST', body: JSON.stringify(newClass) });
    setNewClass({ gradeLevel: 5, name: '', nameKm: '' });
    setMsg('Class created!');
    loadData();
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignForm.classId || !assignForm.titleEn) return;
    await apiRequest('/assignments', {
      method: 'POST',
      body: JSON.stringify({
        classId: assignForm.classId,
        lessonId: assignForm.lessonId || null,
        titleEn: assignForm.titleEn,
      }),
    });
    setAssignForm((f) => ({ ...f, titleEn: '' }));
    setMsg('Lesson assigned to class!');
  };

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollForm.classId || !enrollForm.studentId) return;
    await apiRequest(`/classes/${enrollForm.classId}/students`, {
      method: 'POST',
      body: JSON.stringify({ studentId: enrollForm.studentId }),
    });
    setMsg('Student enrolled!');
    loadData();
  };

  const quickGrade = async (answerId: string, pts: number) => {
    await apiRequest(`/exams/answers/${answerId}/grade`, {
      method: 'POST',
      body: JSON.stringify({ pointsAwarded: pts, teacherFeedback: 'Reviewed by teacher.' }),
    });
    setMsg('Answer graded!');
    loadData();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Teacher Studio & Class Dashboard</h1>
          <p className="text-sm text-slate-500">Manage classes, assign lessons, generate PowerPoints/PDFs, and grade written work</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/slide-studio" className="px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold flex items-center gap-1.5">
            <Presentation className="w-4 h-4" /> PPTX Slide Studio
          </Link>
          <Link to="/pdf-resources" className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5">
            <FileText className="w-4 h-4" /> PDF Worksheets
          </Link>
        </div>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-sm font-semibold">{msg}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Classes List + Create */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <h2 className="font-bold flex items-center gap-2"><Users className="w-4 h-4 text-brand-600" /> My Classes ({classes.length})</h2>
          <div className="space-y-2 max-h-52 overflow-y-auto">
            {classes.map((c) => (
              <div key={c.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-sm">
                <div>
                  <div className="font-bold">{c.name}</div>
                  <div className="text-xs text-slate-500">Grade {c.grade_level} • {c.student_count} students</div>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={handleCreateClass} className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-bold uppercase text-slate-500">Create New Class</div>
            <div className="flex gap-2">
              <select
                value={newClass.gradeLevel}
                onChange={(e) => setNewClass({ ...newClass, gradeLevel: Number(e.target.value) })}
                className="px-2.5 py-1.5 rounded-lg border dark:bg-slate-950 text-xs"
              >
                {[4, 5, 6, 7].map((g) => <option key={g} value={g}>G{g}</option>)}
              </select>
              <input
                type="text"
                placeholder="Class name (e.g. Grade 5B)"
                value={newClass.name}
                onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
                className="flex-1 px-2.5 py-1.5 rounded-lg border dark:bg-slate-950 text-xs"
              />
            </div>
            <button type="submit" className="w-full py-1.5 rounded-lg bg-brand-600 text-white text-xs font-bold flex items-center justify-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Add Class
            </button>
          </form>
        </div>

        {/* Enroll Student + Assign Lesson */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-5">
          <form onSubmit={handleCreateAssignment} className="space-y-2.5">
            <h2 className="font-bold flex items-center gap-2"><ClipboardList className="w-4 h-4 text-emerald-600" /> Assign Lesson to Class</h2>
            <select
              value={assignForm.classId}
              onChange={(e) => setAssignForm({ ...assignForm, classId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs"
            >
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select
              value={assignForm.lessonId}
              onChange={(e) => setAssignForm({ ...assignForm, lessonId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs"
            >
              {lessons.slice(0, 40).map((l) => <option key={l.id} value={l.id}>G{l.grade_level}: {l.title_en}</option>)}
            </select>
            <input
              type="text"
              placeholder="Assignment title..."
              value={assignForm.titleEn}
              onChange={(e) => setAssignForm({ ...assignForm, titleEn: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs"
            />
            <button type="submit" className="w-full py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold">
              Assign Lesson
            </button>
          </form>

          <form onSubmit={handleEnroll} className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-bold uppercase text-slate-500">Enroll Student</div>
            <div className="flex gap-2">
              <select
                value={enrollForm.studentId}
                onChange={(e) => setEnrollForm({ ...enrollForm, studentId: e.target.value })}
                className="flex-1 px-2.5 py-1.5 rounded-lg border dark:bg-slate-950 text-xs"
              >
                {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} (G{s.grade_level})</option>)}
              </select>
              <button type="submit" className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold">
                Enroll
              </button>
            </div>
          </form>
        </div>

        {/* Manual Grading Queue */}
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-amber-500" /> Written Grading Queue ({queue.length})</h2>
            <Link to="/exams" className="text-xs text-brand-600 font-bold">Exam Center</Link>
          </div>
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {queue.length === 0 ? (
              <div className="text-xs text-slate-500 py-8 text-center">All written answers are graded!</div>
            ) : (
              queue.map((item) => (
                <div key={item.answer_id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-xs space-y-1.5">
                  <div className="font-bold">{item.student_name} • {item.exam_title_en}</div>
                  <div className="text-slate-600 dark:text-slate-300">{item.prompt_en}</div>
                  <div className="p-2 rounded bg-slate-100 dark:bg-slate-800 font-mono">"{item.answer_text}"</div>
                  <div className="flex gap-2 pt-1">
                    <button onClick={() => quickGrade(item.answer_id, item.max_points)} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold">
                      Full ({item.max_points})
                    </button>
                    <button onClick={() => quickGrade(item.answer_id, Math.round(item.max_points / 2))} className="px-2.5 py-1 rounded bg-amber-500 text-white font-bold">
                      Half ({Math.round(item.max_points / 2)})
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
