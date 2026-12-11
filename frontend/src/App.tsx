import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth/AuthContext';
import ProtectedRoute from './auth/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import LibrarianLayout from './layouts/LibrarianLayout';
import ReaderLayout from './layouts/ReaderLayout';
import CatalogPage from './pages/librarian/CatalogPage';
import BookDetailPage from './pages/librarian/BookDetailPage';
import MembersPage from './pages/librarian/MembersPage';
import LoansPage from './pages/librarian/LoansPage';
import ActiveLoansPage from './pages/librarian/ActiveLoansPage';
import ReservationsPage from './pages/librarian/ReservationsPage';
import BookRequestsPage from './pages/librarian/BookRequestsPage';
import ReaderCatalogPage from './pages/reader/ReaderCatalogPage';
import ReaderBookDetailPage from './pages/reader/ReaderBookDetailPage';
import ReaderLoansPage from './pages/reader/ReaderLoansPage';
import ReaderReservationsPage from './pages/reader/ReaderReservationsPage';
import ReaderRequestsPage from './pages/reader/ReaderRequestsPage';

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'LIBRARIAN' ? '/librarian' : '/reader'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute role="LIBRARIAN" />}>
        <Route path="/librarian" element={<LibrarianLayout />}>
          <Route index element={<Navigate to="catalog" replace />} />
          <Route path="catalog" element={<CatalogPage />} />
          <Route path="catalog/:id" element={<BookDetailPage />} />
          <Route path="members" element={<MembersPage />} />
          <Route path="loans" element={<LoansPage />} />
          <Route path="active-loans" element={<ActiveLoansPage />} />
          <Route path="reservations" element={<ReservationsPage />} />
          <Route path="requests" element={<BookRequestsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute role="MEMBER" />}>
        <Route path="/reader" element={<ReaderLayout />}>
          <Route index element={<Navigate to="catalog" replace />} />
          <Route path="catalog" element={<ReaderCatalogPage />} />
          <Route path="catalog/:id" element={<ReaderBookDetailPage />} />
          <Route path="loans" element={<ReaderLoansPage />} />
          <Route path="reservations" element={<ReaderReservationsPage />} />
          <Route path="requests" element={<ReaderRequestsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
