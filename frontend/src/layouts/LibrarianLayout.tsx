import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { BookIcon, BookmarkIcon, InboxIcon, ListCheckIcon, SwapIcon, UsersIcon } from '../components/icons';

const NAV_ITEMS = [
  { to: '/librarian/catalog', label: 'Kataloq', icon: <BookIcon size={18} />, end: true },
  { to: '/librarian/members', label: 'Oxucular', icon: <UsersIcon size={18} /> },
  { to: '/librarian/requests', label: 'Kitab sorğuları', icon: <InboxIcon size={18} /> },
  { to: '/librarian/loans', label: 'Verilmə / Qaytarma', icon: <SwapIcon size={18} /> },
  { to: '/librarian/active-loans', label: 'Aktiv verilmələr', icon: <ListCheckIcon size={18} /> },
  { to: '/librarian/reservations', label: 'Rezervlər', icon: <BookmarkIcon size={18} /> },
];

export default function LibrarianLayout() {
  return (
    <div className="app-shell">
      <Sidebar subtitle="Kitabxanaçı paneli" items={NAV_ITEMS} />
      <main className="content-area">
        <Outlet />
      </main>
    </div>
  );
}
