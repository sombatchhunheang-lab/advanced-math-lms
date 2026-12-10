import React, { useEffect, useState } from 'react';
import { Plus, Search, Shield, Trash2, UserCheck, UserX, Users } from 'lucide-react';
import { useI18n } from '../contexts/I18nContext';
import { apiRequest } from '../lib/api';

interface UserRow {
  id: string;
  email: string;
  role: 'admin' | 'teacher' | 'student';
  fullName: string;
  fullNameKm: string;
  gradeLevel: number | null;
  isActive: boolean;
}

export const UserManagementPage: React.FC = () => {
  const { t } = useI18n();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [form, setForm] = useState({
    fullName: '',
    fullNameKm: '',
    email: '',
    password: 'Password123!',
    role: 'student' as 'admin' | 'teacher' | 'student',
    gradeLevel: 5,
  });
  const [msg, setMsg] = useState('');

  const loadUsers = async () => {
    const qs = new URLSearchParams();
    if (search) qs.set('search', search);
    if (roleFilter) qs.set('role', roleFilter);
    const res = await apiRequest<{ users: UserRow[] }>(`/users?${qs.toString()}`);
    setUsers(res.users || []);
  };

  useEffect(() => {
    loadUsers().catch(() => {});
  }, [roleFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/users', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        gradeLevel: form.role === 'student' ? form.gradeLevel : null,
      }),
    });
    setForm({ ...form, fullName: '', fullNameKm: '', email: '' });
    setMsg('User created successfully.');
    loadUsers();
  };

  const toggleActive = async (u: UserRow) => {
    await apiRequest(`/users/${u.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    loadUsers();
  };

  const deleteUser = async (id: string) => {
    await apiRequest(`/users/${id}`, { method: 'DELETE' });
    loadUsers();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2"><Users className="w-6 h-6 text-brand-600" /> {t('userManagement')}</h1>
        <p className="text-sm text-slate-500">Create, edit, activate/deactivate, and manage Admin, Teacher, and Student accounts.</p>
      </div>

      {msg && <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-bold">{msg}</div>}

      <form onSubmit={handleCreate} className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <div className="text-xs font-bold uppercase text-slate-500">Create New Account</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input type="text" required placeholder="Full Name (EN)" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs" />
          <input type="text" placeholder="ឈ្មោះ (KM)" value={form.fullNameKm} onChange={(e) => setForm({ ...form, fullNameKm: e.target.value })} className="px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs font-khmer" />
          <input type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs" />
          <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as typeof form.role })} className="px-3 py-2 rounded-xl border dark:bg-slate-950 text-xs">
            <option value="student">Student</option>
            <option value="teacher">Teacher</option>
            <option value="admin">Admin</option>
          </select>
          <button type="submit" className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold flex items-center justify-center gap-1">
            <Plus className="w-4 h-4" /> Create User
          </button>
        </div>
      </form>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-xs"
          />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-2 rounded-xl border dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-xs">
          <option value="">All Roles</option>
          <option value="admin">Admin</option>
          <option value="teacher">Teacher</option>
          <option value="student">Student</option>
        </select>
        <button onClick={() => loadUsers()} className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold">
          Search
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 uppercase text-slate-500">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Email</th>
              <th className="p-3">Role</th>
              <th className="p-3">Grade</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="p-3 font-bold">
                  <div>{u.fullName}</div>
                  <div className="text-[11px] font-khmer text-slate-400">{u.fullNameKm}</div>
                </td>
                <td className="p-3">{u.email}</td>
                <td className="p-3">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 font-bold uppercase text-[10px]">
                    <Shield className="w-3 h-3" /> {u.role}
                  </span>
                </td>
                <td className="p-3">{u.gradeLevel ? `Grade ${u.gradeLevel}` : '—'}</td>
                <td className="p-3">
                  <span className={`font-bold ${u.isActive ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {u.isActive ? 'Active' : 'Deactivated'}
                  </span>
                </td>
                <td className="p-3 text-right space-x-2">
                  <button onClick={() => toggleActive(u)} className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-semibold inline-flex items-center gap-1">
                    {u.isActive ? <><UserX className="w-3.5 h-3.5 text-amber-500" /> Deactivate</> : <><UserCheck className="w-3.5 h-3.5 text-emerald-600" /> Activate</>}
                  </button>
                  <button onClick={() => deleteUser(u.id)} className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
