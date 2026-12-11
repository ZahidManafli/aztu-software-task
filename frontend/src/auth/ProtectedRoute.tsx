import { Navigate, Outlet } from 'react-router-dom';
import { Role } from '../api/client';
import { useAuth } from './AuthContext';

export default function ProtectedRoute({ role }: { role: Role }) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== role) {
    return <Navigate to={user.role === 'LIBRARIAN' ? '/librarian' : '/reader'} replace />;
  }
  return <Outlet />;
}
