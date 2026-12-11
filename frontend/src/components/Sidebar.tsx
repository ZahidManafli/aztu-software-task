import { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { LogoutIcon } from './icons';

export interface SidebarNavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

interface SidebarProps {
  subtitle: string;
  items: SidebarNavItem[];
}

export default function Sidebar({ subtitle, items }: SidebarProps) {
  const { user, logout } = useAuth();
  const initials = `${user?.firstName?.[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toUpperCase();

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-badge">KS</div>
        <div>
          <div className="sidebar-brand-title">Kitabxana İS</div>
          <div className="sidebar-brand-subtitle">{subtitle}</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => 'sidebar-link' + (isActive ? ' active' : '')}
          >
            {item.icon}
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">{initials}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">
              {user?.firstName} {user?.lastName}
            </div>
            <div className="sidebar-user-email">{user?.email}</div>
          </div>
        </div>
        <button type="button" className="sidebar-logout" onClick={logout}>
          <LogoutIcon size={16} />
          <span>Çıxış</span>
        </button>
      </div>
    </aside>
  );
}
