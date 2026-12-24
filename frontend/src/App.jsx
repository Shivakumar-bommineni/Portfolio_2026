import { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { lazyPage } from './utils/chunkError';
import ErrorBoundary from './components/ErrorBoundary';
import SystemStatus from './components/SystemStatus';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { SocketProvider } from './context/SocketProvider';
import NotificationToast from './components/NotificationToast';
import ForceLogoutListener from './components/ForceLogoutListener';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';
import GuestRoute from './components/GuestRoute';
import Portfolio from './pages/portfolio_view';
const Login = lazyPage(() => import('./pages/Login'));
const Register = lazyPage(() => import('./pages/Register'));
const Dashboard = lazyPage(() => import('./pages/Dashboard'));
const Notes = lazyPage(() => import('./pages/Notes'));
const InterviewPrep = lazyPage(() => import('./pages/InterviewPrep'));
const ResumeBuilder = lazyPage(() => import('./pages/resume_builder'));
const PortfolioEditor = lazyPage(() => import('./pages/portfolio_editor'));
const AdminDashboard = lazyPage(() => import('./pages/AdminDashboard'));
const SuperAdminDashboard = lazyPage(() => import('./pages/SuperAdminDashboard'));
const LearningTracker = lazyPage(() => import('./pages/LearningTracker'));
const TodoBoard = lazyPage(() => import('./pages/TodoBoard'));
const BookmarkManager = lazyPage(() => import('./pages/BookmarkManager'));
const ProjectTracker = lazyPage(() => import('./pages/ProjectTracker'));
const NotificationsPage = lazyPage(() => import('./pages/NotificationsPage'));
const ActivityLog = lazyPage(() => import('./pages/ActivityLog'));
import PwaInstallPrompt from './components/PwaInstallPrompt';

/** A crash on one page stays on that page; going to another page clears it. */
function PageBoundary({ children }) {
  const { pathname } = useLocation();
  return <ErrorBoundary resetKey={pathname}>{children}</ErrorBoundary>;
}

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <SocketProvider>
          <BrowserRouter>
            <SystemStatus />
            <ForceLogoutListener />
            <ErrorBoundary fallback={null}>
              <NotificationToast />
              <PwaInstallPrompt />
            </ErrorBoundary>
            <PageBoundary>
            <Suspense fallback={<div className="full-loader"><div className="spinner" /></div>}>
            <Routes>
              {/* Public portfolio */}
              <Route path="/"               element={<Portfolio />} />
              <Route path="/advanced"       element={<Portfolio />} />
              <Route path="/login"          element={<GuestRoute><Login /></GuestRoute>} />
              <Route path="/register"       element={<Navigate to="/" replace />} />
              <Route path="/forgot-password" element={<Navigate to="/login" replace />} />

              {/* Private — any authenticated user */}
              <Route path="/dashboard" element={
                <ProtectedRoute><Dashboard /></ProtectedRoute>
              } />
              <Route path="/notifications" element={
                <ProtectedRoute><NotificationsPage /></ProtectedRoute>
              } />
              <Route path="/notes" element={
                <ProtectedRoute><Notes /></ProtectedRoute>
              } />
              <Route path="/interview" element={
                <ProtectedRoute><InterviewPrep /></ProtectedRoute>
              } />
              <Route path="/resume" element={
                <ProtectedRoute><ResumeBuilder /></ProtectedRoute>
              } />
              <Route path="/portfolio-editor" element={
                <ProtectedRoute><PortfolioEditor /></ProtectedRoute>
              } />
              <Route path="/learning" element={
                <ProtectedRoute><LearningTracker /></ProtectedRoute>
              } />
              <Route path="/todos" element={
                <ProtectedRoute><TodoBoard /></ProtectedRoute>
              } />
              <Route path="/bookmarks" element={
                <ProtectedRoute><BookmarkManager /></ProtectedRoute>
              } />
              <Route path="/projects" element={
                <ProtectedRoute><ProjectTracker /></ProtectedRoute>
              } />

              {/* Role-gated */}
              <Route path="/activity" element={
                <RoleRoute roles={['super_admin']}><ActivityLog /></RoleRoute>
              } />
              <Route path="/admin" element={
                <RoleRoute roles={['admin', 'super_admin']}><AdminDashboard /></RoleRoute>
              } />
              <Route path="/super-admin" element={
                <RoleRoute roles={['super_admin']}><SuperAdminDashboard /></RoleRoute>
              } />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
            </PageBoundary>
          </BrowserRouter>
        </SocketProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}
