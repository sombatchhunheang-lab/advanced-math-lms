import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Calculator,
  Compass,
  FileText,
  FlaskConical,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Presentation,
  Settings,
  Sigma,
  Sun,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useTheme } from '../contexts/ThemeContext';
import { apiRequest } from '../lib/api';

interface NotificationItem {
  id: string;
  title_en: string;
  title_km: string;
  body_en: string;
  body_km: string;
  is_read: boolean;
}

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const { lang, toggleLang, t, bi } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    if (!user) return;
    apiRequest<{ notifications: NotificationItem[] }>('/settings/notifications')
      .then((d) => setNotifications(d.notifications || []))
      .catch(() => {});
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markRead = async (id: string) => {
    try {
      await apiRequest(`/settings/notifications/${id}/read`, { method: 'POST' });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {
      // ignore
    }
  };

  const navItems = [
    {
      label: t('dashboard'),
      to: user?.role === 'admin' ? '/admin' : user?.role === 'teacher' ? '/teacher' : '/student',
      icon: LayoutDashboard,
      roles: ['admin', 'teacher', 'student'],
    },
    { label: t('gradeSelection'), to: '/grades', icon: GraduationCap, roles: ['admin', 'teacher', 'student'] },
    { label: t('curriculumExplorer'), to: '/curriculum', icon: Compass, roles: ['admin', 'teacher', 'student'] },
    { label: t('lessonLibrary'), to: '/lessons', icon: BookOpen, roles: ['admin', 'teacher', 'student'] },
    { label: t('formulaLibrary'), to: '/formulas', icon: Sigma, roles: ['admin', 'teacher', 'student'] },
    { label: t('exerciseCenter'), to: '/exercises', icon: Calculator, roles: ['admin', 'teacher', 'student'] },
    { label: t('examCenter'), to: '/exams', icon: Award, roles: ['admin', 'teacher', 'student'] },
    { label: t('aiTutor'), to: '/ai-tutor', icon: Bot, roles: ['admin', 'teacher', 'student'] },
    { label: t('mathLab'), to: '/math-lab', icon: FlaskConical, roles: ['admin', 'teacher', 'student'] },
    { label: t('slideStudio'), to: '/slide-studio', icon: Presentation, roles: ['admin', 'teacher'] },
    { label: t('pdfCenter'), to: '/pdf-resources', icon: FileText, roles: ['admin', 'teacher', 'student'] },
    { label: t('studentProgress'), to: '/progress', icon: TrendingUp, roles: ['admin', 'teacher', 'student'] },
    { label: t('reportsAnalytics'), to: '/analytics', icon: BarChart3, roles: ['admin', 'teacher'] },
    { label: t('userManagement'), to: '/users', icon: Users, roles: ['admin'] },
    { label: t('systemSettings'), to: '/settings', icon: Settings, roles: ['admin'] },
  ].filter((item) => !user || item.roles.includes(user.role));

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-transform duration-200 lg:static lg:translate-x-0 flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center font-extrabold text-lg shadow">
              π
            </div>
            <div className="leading-tight">
              <div className="font-bold text-sm text-slate-900 dark:text-white line-clamp-1">{t('appName')}</div>
              <div className="text-[11px] text-slate-500">Grades 4–7 • KM/EN</div>
            </div>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-1 text-slate-500">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              location.pathname === item.to ||
              (item.to !== '/' && location.pathname.startsWith(item.to + '/'));
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {user && (
          <div className="p-3 border-t border-slate-200 dark:border-slate-800">
            <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/70 mb-2">
              <div className="text-xs font-bold truncate">{bi(user.fullName, user.fullNameKm)}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between mt-0.5">
                <span className="uppercase font-semibold text-brand-600 dark:text-brand-400">{t(user.role)}</span>
                {user.gradeLevel && <span>{t('grade')} {user.gradeLevel}</span>}
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>{t('logout')}</span>
            </button>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 lg:px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="hidden sm:inline text-sm font-semibold text-slate-600 dark:text-slate-300">
              {t('appSubtitle')}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Bilingual Language Toggle */}
            <button
              onClick={toggleLang}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title={t('language')}
            >
              {lang === 'en' ? '🇰🇭 ខ្មែរ (KM)' : '🇺🇸 English (EN)'}
            </button>

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={t('theme')}
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-amber-400" />}
            </button>

            {/* Notifications */}
            {user && (
              <div className="relative">
                <button
                  onClick={() => setNotifOpen((o) => !o)}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 relative"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-3 z-50">
                    <div className="text-xs font-bold uppercase text-slate-500 mb-2">Notifications</div>
                    {notifications.length === 0 ? (
                      <div className="text-xs text-slate-500 py-4 text-center">{t('noData')}</div>
                    ) : (
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {notifications.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => markRead(n.id)}
                            className={`p-2.5 rounded-lg text-xs cursor-pointer border ${
                              n.is_read
                                ? 'border-slate-100 dark:border-slate-800 opacity-70'
                                : 'border-brand-200 bg-brand-50/60 dark:bg-brand-900/20'
                            }`}
                          >
                            <div className="font-bold">{bi(n.title_en, n.title_km)}</div>
                            <div className="text-slate-600 dark:text-slate-300 mt-0.5">{bi(n.body_en, n.body_km)}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
