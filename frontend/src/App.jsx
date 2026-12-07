import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { SocketProvider } from './context/SocketProvider';
import NotificationToast from './components/NotificationToast';
import ForceLogoutListener from './components/ForceLogoutListener';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';
import GuestRoute from './components/GuestRoute';
import Portfolio from './pages/portfolio_view';
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Notes = lazy(() => import('./pages/Notes'));
const InterviewPrep = lazy(() => import('./pages/InterviewPrep'));
const ResumeBuilder = lazy(() => import('./pages/resume_builder'));
const PortfolioEditor = lazy(() => import('./pages/portfolio_editor'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const SuperAdminDashboard = lazy(() => import('./pages/SuperAdminDashboard'));
const LearningTracker = lazy(() => import('./pages/LearningTracker'));
const TodoBoard = lazy(() => import('./pages/TodoBoard'));
const BookmarkManager = lazy(() => import('./pages/BookmarkManager'));
const ProjectTracker = lazy(() => import('./pages/ProjectTracker'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
import PwaInstallPrompt from './components/PwaInstallPrompt';

export default function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <SocketProvider>
          <BrowserRouter>
            <ForceLogoutListener />
            <NotificationToast />
            <PwaInstallPrompt />
            <Suspense fallback={<div className="full-loader"><div className="spinner" /></div>}>
            <Routes>
              {/* Public portfolio */}
              <Route path="/"               element={<Portfolio />} />
              <Route path="/advanced"       element={<Portfolio />} />
              <Route path="/login"          element={<GuestRoute><Login /></GuestRoute>} />
              <Route path="/register"       element={<Navigate to="/" replace />} />
              <Route path="/forgot-password" element={<GuestRoute><ForgotPassword /></GuestRoute>} />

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
              <Route path="/admin" element={
                <RoleRoute roles={['admin', 'super_admin']}><AdminDashboard /></RoleRoute>
              } />
              <Route path="/super-admin" element={
                <RoleRoute roles={['super_admin']}><SuperAdminDashboard /></RoleRoute>
              } />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
          </BrowserRouter>
        </SocketProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}
