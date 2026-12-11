import { Outlet } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { BookIcon, BookmarkIcon, InboxIcon, SwapIcon } from '../components/icons';

const NAV_ITEMS = [
  { to: '/reader/catalog', label: 'Kataloq', icon: <BookIcon size={18} />, end: true },
  { to: '/reader/requests', label: 'Sorğularım', icon: <InboxIcon size={18} /> },
  { to: '/reader/loans', label: 'Kitablarım', icon: <SwapIcon size={18} /> },
  { to: '/reader/reservations', label: 'Rezervlərim', icon: <BookmarkIcon size={18} /> },
];

export default function ReaderLayout() {
  return (
    <div className="app-shell">
      <Sidebar subtitle="Oxucu paneli" items={NAV_ITEMS} />
      <main className="content-area">
        <Outlet />
      </main>
    </div>
  );
}
