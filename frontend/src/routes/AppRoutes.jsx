import { Routes, Route, Navigate } from 'react-router-dom';
import { lazyPage } from '@/utils/lazyPage';
import PortfolioPage from '@/features/portfolio/PortfolioPage';
import GuestRoute from './GuestRoute';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';

// Pages other than the portfolio are downloaded only when they are opened.
const LoginPage = lazyPage(() => import('@/features/auth/LoginPage'));
const DashboardPage = lazyPage(() => import('@/features/dashboard/DashboardPage'));
const NotesPage = lazyPage(() => import('@/features/notes/NotesPage'));
const InterviewPrepPage = lazyPage(() => import('@/features/interview-prep/InterviewPrepPage'));
const DailyPrepPage = lazyPage(() => import('@/features/daily-prep/DailyPrepPage'));
const ResumeBuilderPage = lazyPage(() => import('@/features/resume-builder/ResumeBuilderPage'));
const PortfolioEditorPage = lazyPage(() => import('@/features/portfolio-editor/PortfolioEditorPage'));
const AdminDashboardPage = lazyPage(() => import('@/features/admin/AdminDashboardPage'));
const SuperAdminDashboardPage = lazyPage(() => import('@/features/admin/SuperAdminDashboardPage'));
const LearningTrackerPage = lazyPage(() => import('@/features/learning/LearningTrackerPage'));
const TodoBoardPage = lazyPage(() => import('@/features/todos/TodoBoardPage'));
const BookmarksPage = lazyPage(() => import('@/features/bookmarks/BookmarksPage'));
const ProjectTrackerPage = lazyPage(() => import('@/features/projects/ProjectTrackerPage'));
const NotificationsPage = lazyPage(() => import('@/features/notifications/NotificationsPage'));
const ActivityLogPage = lazyPage(() => import('@/features/activity-log/ActivityLogPage'));
const CalendarPage = lazyPage(() => import('@/features/calendar/CalendarPage'));
const SnippetsPage = lazyPage(() => import('@/features/snippets/SnippetsPage'));
const InsightsPage = lazyPage(() => import('@/features/insights/InsightsPage'));
const JobTrackerPage = lazyPage(() => import('@/features/jobs/JobTrackerPage'));
const FindJobsPage = lazyPage(() => import('@/features/find-jobs/FindJobsPage'));
const MockInterviewPage = lazyPage(() => import('@/features/mock-interview/MockInterviewPage'));
const NewsPage = lazyPage(() => import('@/features/news/NewsPage'));
const SecurityPage = lazyPage(() => import('@/features/security/SecurityPage'));
const MessagesPage = lazyPage(() => import('@/features/messages/MessagesPage'));

/** Every address of the site and the page it opens. */
export default function AppRoutes() {
  return (
    <Routes>
      {/* Public portfolio */}
      <Route path="/"               element={<PortfolioPage />} />
      <Route path="/advanced"       element={<PortfolioPage />} />
      <Route path="/login"          element={<GuestRoute><LoginPage /></GuestRoute>} />
      <Route path="/register"       element={<Navigate to="/" replace />} />
      <Route path="/forgot-password" element={<Navigate to="/login" replace />} />

      {/* Private — any authenticated user */}
      <Route path="/dashboard" element={
        <ProtectedRoute><DashboardPage /></ProtectedRoute>
      } />
      <Route path="/notifications" element={
        <ProtectedRoute><NotificationsPage /></ProtectedRoute>
      } />
      <Route path="/notes" element={
        <ProtectedRoute><NotesPage /></ProtectedRoute>
      } />
      <Route path="/interview" element={
        <ProtectedRoute><InterviewPrepPage /></ProtectedRoute>
      } />
      <Route path="/prep" element={
        <ProtectedRoute><DailyPrepPage /></ProtectedRoute>
      } />
      <Route path="/resume" element={
        <ProtectedRoute><ResumeBuilderPage /></ProtectedRoute>
      } />
      <Route path="/portfolio-editor" element={
        <ProtectedRoute><PortfolioEditorPage /></ProtectedRoute>
      } />
      <Route path="/learning" element={
        <ProtectedRoute><LearningTrackerPage /></ProtectedRoute>
      } />
      <Route path="/todos" element={
        <ProtectedRoute><TodoBoardPage /></ProtectedRoute>
      } />
      <Route path="/bookmarks" element={
        <ProtectedRoute><BookmarksPage /></ProtectedRoute>
      } />
      <Route path="/projects" element={
        <ProtectedRoute><ProjectTrackerPage /></ProtectedRoute>
      } />
      <Route path="/find-jobs" element={
        <RoleRoute roles={['super_admin']}><FindJobsPage /></RoleRoute>
      } />
      <Route path="/jobs" element={
        <ProtectedRoute><JobTrackerPage /></ProtectedRoute>
      } />
      <Route path="/mock-interview" element={
        <ProtectedRoute><MockInterviewPage /></ProtectedRoute>
      } />
      <Route path="/news" element={
        <ProtectedRoute><NewsPage /></ProtectedRoute>
      } />
      <Route path="/calendar" element={
        <ProtectedRoute><CalendarPage /></ProtectedRoute>
      } />
      <Route path="/snippets" element={
        <ProtectedRoute><SnippetsPage /></ProtectedRoute>
      } />

      {/* Role-gated */}
      <Route path="/messages" element={
        <RoleRoute roles={['super_admin']}><MessagesPage /></RoleRoute>
      } />
      <Route path="/activity" element={
        <RoleRoute roles={['super_admin']}><ActivityLogPage /></RoleRoute>
      } />
      <Route path="/insights" element={
        <RoleRoute roles={['super_admin']}><InsightsPage /></RoleRoute>
      } />
      <Route path="/security" element={
        <RoleRoute roles={['super_admin']}><SecurityPage /></RoleRoute>
      } />
      <Route path="/admin" element={
        <RoleRoute roles={['admin', 'super_admin']}><AdminDashboardPage /></RoleRoute>
      } />
      <Route path="/super-admin" element={
        <RoleRoute roles={['super_admin']}><SuperAdminDashboardPage /></RoleRoute>
      } />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
