import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { canLeave } from '@/utils/unsaved';

/** Signs out and shows the portfolio right away, without waiting for the server or passing the login page. */
export default function useSignOut() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return useCallback(async () => {
    if (!(await canLeave())) return undefined;
    navigate('/', { replace: true });
    return logout();
  }, [logout, navigate]);
}
