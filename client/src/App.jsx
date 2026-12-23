import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import { LoadingState } from './components/ui';
import { TeacherLayout } from './components/layout/TeacherLayout';
import { StudentLayout } from './components/layout/StudentLayout';

// Public pages
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { StudentRegisterPage } from './pages/public/StudentRegisterPage';
import { TeacherRegisterPage } from './pages/public/TeacherRegisterPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/public/ResetPasswordPage';
import { VerifyEmailPage } from './pages/public/VerifyEmailPage';

// Teacher pages
import { TeacherDashboard } from './pages/teacher/TeacherDashboard';
import { ClassesPage } from './pages/teacher/ClassesPage';
import { ClassDetailPage } from './pages/teacher/ClassDetailPage';
import { StudentsPage } from './pages/teacher/StudentsPage';
import { StudentProfileView } from './pages/teacher/StudentProfileView';
import { CreateQuizPage } from './pages/teacher/CreateQuizPage';
import { QuestionBankPage } from './pages/teacher/QuestionBankPage';
import { LiveQuizHostPage } from './pages/teacher/LiveQuizHostPage';
import { AssignmentsPage } from './pages/teacher/AssignmentsPage';
import { AttendancePage } from './pages/teacher/AttendancePage';
import { AnalyticsPage } from './pages/teacher/AnalyticsPage';
import { AnnouncementsPage } from './pages/teacher/AnnouncementsPage';
import { DoubtManagementPage } from './pages/teacher/DoubtManagementPage';
import { TeacherSettingsPage } from './pages/teacher/TeacherSettingsPage';

// Student pages
import { StudentDashboard } from './pages/student/StudentDashboard';
import { JoinQuizPage } from './pages/student/JoinQuizPage';
import { LiveQuizPlayerPage } from './pages/student/LiveQuizPlayerPage';
import { PracticeZonePage } from './pages/student/PracticeZonePage';
import { TeamBattlePage } from './pages/student/TeamBattlePage';
import { DailyChallengePage } from './pages/student/DailyChallengePage';
import { MyPerformancePage } from './pages/student/MyPerformancePage';
import { MistakeNotebookPage } from './pages/student/MistakeNotebookPage';
import { QuizHistoryPage } from './pages/student/QuizHistoryPage';
import { AchievementsPage } from './pages/student/AchievementsPage';
import { StudentAssignmentsPage } from './pages/student/StudentAssignmentsPage';
import { StudentAttendancePage } from './pages/student/StudentAttendancePage';
import { DoubtZonePage } from './pages/student/DoubtZonePage';
import { StudentAnnouncementsPage } from './pages/student/StudentAnnouncementsPage';
import { StudentSettingsPage } from './pages/student/StudentSettingsPage';

// Shared
import { QuizAttemptPage } from './pages/shared/QuizAttemptPage';
import { ResultReviewPage } from './pages/shared/ResultReviewPage';

const ProtectedRoute = ({ allowedRoles, children }) => {
  const { loading, isAuthenticated, user } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingState /></div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard'} replace />;
  }
  return children;
};

const ResultReviewShell = () => {
  const { user } = useAuth();
  return user?.role === 'teacher' ? (
    <TeacherLayout />
  ) : (
    <StudentLayout />
  );
};

export const App = () => (
  <MotionConfig reducedMotion="user">
    <ThemeProvider>
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register/student" element={<StudentRegisterPage />} />
            <Route path="/register/teacher" element={<TeacherRegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/join" element={<JoinQuizPage standalone />} />

            {/* Teacher / Admin Console */}
            <Route
              path="/teacher"
              element={
                <ProtectedRoute allowedRoles={['teacher']}>
                  <TeacherLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/teacher/dashboard" replace />} />
              <Route path="dashboard" element={<TeacherDashboard />} />
              <Route path="classes" element={<ClassesPage />} />
              <Route path="classes/:id" element={<ClassDetailPage />} />
              <Route path="students" element={<StudentsPage />} />
              <Route path="students/:id" element={<StudentProfileView />} />
              <Route path="create-quiz" element={<CreateQuizPage />} />
              <Route path="question-bank" element={<QuestionBankPage />} />
              <Route path="live-quiz" element={<LiveQuizHostPage />} />
              <Route path="assignments" element={<AssignmentsPage />} />
              <Route path="attendance" element={<AttendancePage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="announcements" element={<AnnouncementsPage />} />
              <Route path="doubts" element={<DoubtManagementPage />} />
              <Route path="settings" element={<TeacherSettingsPage />} />
            </Route>

            {/* Student Live Player (full focus screen) */}
            <Route
              path="/student/live/:pin"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <LiveQuizPlayerPage />
                </ProtectedRoute>
              }
            />

            {/* Student Learning Hub */}
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/student/dashboard" replace />} />
              <Route path="dashboard" element={<StudentDashboard />} />
              <Route path="join-quiz" element={<JoinQuizPage />} />
              <Route path="practice" element={<PracticeZonePage />} />
              <Route path="team-battle" element={<TeamBattlePage />} />
              <Route path="daily-challenge" element={<DailyChallengePage />} />
              <Route path="performance" element={<MyPerformancePage />} />
              <Route path="mistakes" element={<MistakeNotebookPage />} />
              <Route path="history" element={<QuizHistoryPage />} />
              <Route path="achievements" element={<AchievementsPage />} />
              <Route path="assignments" element={<StudentAssignmentsPage />} />
              <Route path="attendance" element={<StudentAttendancePage />} />
              <Route path="doubts" element={<DoubtZonePage />} />
              <Route path="announcements" element={<StudentAnnouncementsPage />} />
              <Route path="settings" element={<StudentSettingsPage />} />
              <Route path="attempt/:quizId" element={<QuizAttemptPage />} />
            </Route>

            {/* Shared Answer Review (Mode 2 & 3) */}
            <Route
              path="/results"
              element={
                <ProtectedRoute allowedRoles={['teacher', 'student']}>
                  <ResultReviewShell />
                </ProtectedRoute>
              }
            >
              <Route path=":resultId" element={<ResultReviewPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  </ThemeProvider>
  </MotionConfig>
);

export default App;
