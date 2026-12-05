import { NavLink, useNavigate } from 'react-router-dom';
import { LogOut, X, Activity, ChevronRight } from 'lucide-react';
import * as Icons from 'lucide-react';
import { useMockAuth } from '@/hooks/useMockAuth';
import { navLinksForRole } from '@/config/navigation';
import { ROLE_LABELS } from '@/types';

interface AppSidebarProps {
  open: boolean;
  onClose: () => void;
}

export function AppSidebar({ open, onClose }: AppSidebarProps) {
  const { user, logout } = useMockAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const links = navLinksForRole(user.role);

  const handleLogout = () => {
    logout();
    onClose();
    navigate('/login?logged_out=1', { replace: true, state: { loggedOut: true } });
  };

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-navy-900/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-cool-200 bg-white transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Primary navigation"
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between gap-2 border-b border-cool-200 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-700 text-white shadow-sm">
              <Activity className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <p className="text-base font-bold text-navy-900">DermAI</p>
              <p className="text-[11px] text-cool-400">Smarter Skin Insights</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-cool-400 hover:text-navy-700 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-cool-400">
            Menu
          </p>
          <ul className="space-y-0.5">
            {links.map((link) => {
              const Icon = (Icons[link.icon as keyof typeof Icons] ??
                Icons.Circle) as Icons.LucideIcon;
              return (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-primary-50 text-primary-800'
                          : 'text-cool-600 hover:bg-cool-100 hover:text-navy-800'
                      }`
                    }
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" />
                    <span className="flex-1">{link.label}</span>
                    <ChevronRight className="h-3.5 w-3.5 text-cool-300 opacity-0 transition-opacity group-hover:opacity-100" />
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* User + logout */}
        <div className="border-t border-cool-200 p-3">
          <div className="flex items-center gap-3 rounded-lg px-3 py-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-700 text-sm font-semibold text-white">
              {user.avatarInitials}
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-semibold text-navy-900">
                {user.name}
              </p>
              <p className="truncate text-xs text-cool-400">
                {ROLE_LABELS[user.role]}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-cool-600 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <LogOut className="h-[18px] w-[18px]" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
