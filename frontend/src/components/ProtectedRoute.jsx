import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { user, isBootstrapping, loading } = useAuth();

  // Auth Bootstrap: while probing /api/auth/me with HttpOnly cookies, show loader
  if (isBootstrapping || loading) {
    return (
      <div className="full-loader">
        <div className="spinner" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return children;
}
