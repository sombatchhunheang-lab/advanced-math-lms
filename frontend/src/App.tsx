import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthProvider, useAuth, UserRole } from './contexts/AuthContext';
import { I18nProvider } from './contexts/I18nContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AiTutorPage } from './pages/AiTutorPage';
import { CurriculumExplorerPage } from './pages/CurriculumExplorerPage';
import { ExaminationCenterPage } from './pages/ExaminationCenterPage';
import { ExerciseCenterPage } from './pages/ExerciseCenterPage';
import { FormulaLibraryPage } from './pages/FormulaLibraryPage';
import { GradeSelectionPage } from './pages/GradeSelectionPage';
import { InteractiveMathLabPage } from './pages/InteractiveMathLabPage';
import { LessonDetailPage } from './pages/LessonDetailPage';
import { LessonLibraryPage } from './pages/LessonLibraryPage';
import { LoginPage } from './pages/LoginPage';
import { PdfResourceCenterPage } from './pages/PdfResourceCenterPage';
import { RegisterPage } from './pages/RegisterPage';
import { ReportsAnalyticsPage } from './pages/ReportsAnalyticsPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { StudentProgressPage } from './pages/StudentProgressPage';
import { SystemSettingsPage } from './pages/SystemSettingsPage';
import { TeacherDashboardPage } from './pages/TeacherDashboardPage';
import { TeachingSlideStudioPage } from './pages/TeachingSlideStudioPage';
import { UserManagementPage } from './pages/UserManagementPage';

const ProtectedRoute: React.FC<{ children: React.ReactNode; roles?: UserRole[] }> = ({ children, roles }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-center text-sm">Loading session...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    const fallback = user.role === 'admin' ? '/admin' : user.role === 'teacher' ? '/teacher' : '/student';
    return <Navigate to={fallback} replace />;
  }
  return <Layout>{children}</Layout>;
};

const HomeRedirect: React.FC = () => {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8 text-center text-sm">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'teacher') return <Navigate to="/teacher" replace />;
  return <Navigate to="/student" replace />;
};

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<HomeRedirect />} />

      <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboardPage /></ProtectedRoute>} />
      <Route path="/teacher" element={<ProtectedRoute roles={['admin', 'teacher']}><TeacherDashboardPage /></ProtectedRoute>} />
      <Route path="/student" element={<ProtectedRoute><StudentDashboardPage /></ProtectedRoute>} />
      <Route path="/grades" element={<ProtectedRoute><GradeSelectionPage /></ProtectedRoute>} />
      <Route path="/curriculum" element={<ProtectedRoute><CurriculumExplorerPage /></ProtectedRoute>} />
      <Route path="/lessons" element={<ProtectedRoute><LessonLibraryPage /></ProtectedRoute>} />
      <Route path="/lessons/:id" element={<ProtectedRoute><LessonDetailPage /></ProtectedRoute>} />
      <Route path="/formulas" element={<ProtectedRoute><FormulaLibraryPage /></ProtectedRoute>} />
      <Route path="/exercises" element={<ProtectedRoute><ExerciseCenterPage /></ProtectedRoute>} />
      <Route path="/exams" element={<ProtectedRoute><ExaminationCenterPage /></ProtectedRoute>} />
      <Route path="/ai-tutor" element={<ProtectedRoute><AiTutorPage /></ProtectedRoute>} />
      <Route path="/math-lab" element={<ProtectedRoute><InteractiveMathLabPage /></ProtectedRoute>} />
      <Route path="/slide-studio" element={<ProtectedRoute roles={['admin', 'teacher']}><TeachingSlideStudioPage /></ProtectedRoute>} />
      <Route path="/pdf-resources" element={<ProtectedRoute><PdfResourceCenterPage /></ProtectedRoute>} />
      <Route path="/progress" element={<ProtectedRoute><StudentProgressPage /></ProtectedRoute>} />
      <Route path="/analytics" element={<ProtectedRoute roles={['admin', 'teacher']}><ReportsAnalyticsPage /></ProtectedRoute>} />
      <Route path="/users" element={<ProtectedRoute roles={['admin']}><UserManagementPage /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute roles={['admin']}><SystemSettingsPage /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
