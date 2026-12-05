import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, Menu, Search, ChevronDown, LogOut, Settings, User } from 'lucide-react';
import { useMockAuth } from '@/hooks/useMockAuth';
import { fetchNotifications } from '@/services/api';
import { ROLE_LABELS, ROLE_BADGE_CLASSES } from '@/types';

interface TopNavbarProps {
  onMenuClick: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/appointments': 'Doctor Appointments',
  '/disease-info': 'Disease Guide',
  '/cases': 'My Cases',
  '/cases/new': 'New Case',
  '/upload': 'AI Skin Analysis',
  '/history': 'Scan History & Evolution',
  '/reports': 'Clinical Reports',
  '/notifications': 'Notifications',
  '/settings': 'Profile & Settings',
  '/profile': 'Profile',
  '/clinician': 'Doctor Portal',
  '/research': 'Research',
  '/ml-dashboard': 'ML Dashboard',
  '/admin': 'Administration',
  '/about': 'Help & About',
};

export function TopNavbar({ onMenuClick }: TopNavbarProps) {
  const { user, logout } = useMockAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  const currentTitle =
    ROUTE_TITLES[location.pathname] ??
    (location.pathname.startsWith('/cases/') ? 'Case Detail' : location.pathname.startsWith('/reports/') ? 'Report Detail' : location.pathname.startsWith('/analysis/') ? 'Analysis Results' : 'DermAI');

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!user?.id) {
      setUnreadCount(0);
      return;
    }
    fetchNotifications(user.id, user.role)
      .then((items) => setUnreadCount(items.filter((n) => !n.read).length))
      .catch(() => setUnreadCount(0));
  }, [user?.id, user?.role, location.pathname]);

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login?logged_out=1', { replace: true, state: { loggedOut: true } });
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-cool-200 bg-white/95 px-4 backdrop-blur lg:px-6">
      <button
        onClick={onMenuClick}
        className="text-cool-500 hover:text-navy-800 lg:hidden"
        aria-label="Open sidebar"
      >
        <Menu className="h-5 w-5" />
      </button>

      <h2 className="text-lg font-semibold text-navy-900 truncate">
        {currentTitle}
      </h2>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        {/* Search (hidden on small) */}
        <div className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cool-400" />
          <input
            type="search"
            placeholder="Search cases, reports…"
            className="w-56 rounded-lg border border-cool-300 bg-cool-50 py-2 pl-9 pr-3 text-sm text-navy-800 placeholder:text-cool-400 focus:border-primary-500 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:outline-none lg:w-64"
            aria-label="Search"
          />
        </div>

        {/* Notifications */}
        <button
          onClick={() => navigate('/notifications')}
          className="relative flex h-9 w-9 items-center justify-center rounded-lg text-cool-500 hover:bg-cool-100 hover:text-navy-800 transition-colors"
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {/* Profile dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="flex items-center gap-2 rounded-lg p-1 pr-2 hover:bg-cool-100 transition-colors"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-700 text-xs font-semibold text-white">
              {user.avatarInitials}
            </div>
            <div className="hidden text-left leading-tight sm:block">
              <p className="text-sm font-semibold text-navy-900">{user.name}</p>
              <span
                className={`badge mt-0.5 ${ROLE_BADGE_CLASSES[user.role]}`}
              >
                {ROLE_LABELS[user.role]}
              </span>
            </div>
            <ChevronDown className="h-4 w-4 text-cool-400" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-2 w-60 rounded-xl border border-cool-200 bg-white py-1.5 shadow-soft-lg animate-fade-in-fast"
            >
              <div className="px-4 py-2 border-b border-cool-100">
                <p className="text-sm font-semibold text-navy-900">{user.name}</p>
                <p className="truncate text-xs text-cool-400">{user.email}</p>
              </div>
              <button
                onClick={() => { setMenuOpen(false); navigate('/settings'); }}
                role="menuitem"
                className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-navy-700 hover:bg-cool-50"
              >
                <User className="h-4 w-4 text-cool-400" /> Profile
              </button>
              <button
                onClick={() => { setMenuOpen(false); navigate('/settings'); }}
                role="menuitem"
                className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-navy-700 hover:bg-cool-50"
              >
                <Settings className="h-4 w-4 text-cool-400" /> Settings
              </button>
              <div className="my-1 border-t border-cool-100" />
              <button
                onClick={handleLogout}
                role="menuitem"
                className="flex w-full items-center gap-2.5 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
