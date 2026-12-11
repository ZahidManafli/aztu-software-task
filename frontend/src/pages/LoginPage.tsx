import { FormEvent, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { extractErrorMessage, loginLibrarian, loginMember, Role } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import Alert from '../components/Alert';

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>('MEMBER');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'LIBRARIAN' ? '/librarian' : '/reader'} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = role === 'LIBRARIAN' ? await loginLibrarian(email, password) : await loginMember(email, password);
      login(result.token, result.user);
      navigate(role === 'LIBRARIAN' ? '/librarian' : '/reader', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Kitabxana İdarəetmə Sistemi</h1>
        <p className="login-subtitle">Hesabınıza daxil olun</p>

        <div className="role-tabs">
          <button
            type="button"
            className={role === 'MEMBER' ? 'role-tab active' : 'role-tab'}
            onClick={() => setRole('MEMBER')}
          >
            Oxucu girişi
          </button>
          <button
            type="button"
            className={role === 'LIBRARIAN' ? 'role-tab active' : 'role-tab'}
            onClick={() => setRole('LIBRARIAN')}
          >
            Kitabxanaçı girişi
          </button>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <input
            placeholder="E-poçt"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            placeholder="Parol"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" disabled={loading}>
            {loading ? 'Yoxlanılır...' : 'Daxil ol'}
          </button>
        </form>

        {error && <Alert kind="error" message={error} />}
      </div>
    </div>
  );
}
