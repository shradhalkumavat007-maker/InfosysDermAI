import { useState, useEffect } from 'react';
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Info,
  Search,
  Check,
  Clock,
  Calendar,
  X
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MedicalDisclaimer } from '@/components/ui/MedicalDisclaimer';
import { useMockAuth } from '@/hooks/useMockAuth';
import {
  fetchNotifications,
  markNotificationAsRead
} from '@/services/api';
import type { Notification } from '@/types';

export function NotificationsPage() {
  const { user } = useMockAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const loadNotifs = async () => {
    try {
      const data = await fetchNotifications(user?.id, user?.role);
      setNotifications(data);
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifs();
  }, [user?.id, user?.role]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await markNotificationAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch {
      // Fallback local update
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    }
  };

  const handleMarkAllRead = async () => {
    notifications.forEach((n) => handleMarkAsRead(n.id));
  };

  const filtered = notifications.filter((n) => {
    const matchesSearch =
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.message.toLowerCase().includes(search.toLowerCase());
    const matchesRead = filter === 'all' || !n.read;
    return matchesSearch && matchesRead;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications & Clinical Alerts"
        description="Stay informed about upcoming consultations, doctor findings, and system updates."
        actions={
          unreadCount > 0 ? (
            <button
              onClick={handleMarkAllRead}
              className="btn-secondary text-xs flex items-center gap-1.5"
            >
              <Check className="h-3.5 w-3.5" /> Mark All as Read
            </button>
          ) : undefined
        }
      />

      {/* Search and Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cool-400" />
          <input
            type="text"
            placeholder="Search notifications..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9 text-xs"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setFilter('all')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${filter === 'all'
                ? 'bg-primary-600 text-white shadow-xs'
                : 'border border-cool-200 bg-white text-navy-800 hover:bg-cool-50'
              }`}
          >
            All ({notifications.length})
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${filter === 'unread'
                ? 'bg-primary-600 text-white shadow-xs'
                : 'border border-cool-200 bg-white text-navy-800 hover:bg-cool-50'
              }`}
          >
            Unread ({unreadCount})
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <Card>
        <div className="divide-y divide-cool-200">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-cool-400">
              <Bell className="mx-auto h-8 w-8 text-cool-300 mb-2" />
              No notifications to display.
            </div>
          ) : (
            filtered.map((n) => (
              <div
                key={n.id}
                className={`flex items-start justify-between gap-3 p-4 transition ${n.read ? 'bg-white' : 'bg-primary-50/30'
                  }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${n.type === 'success'
                        ? 'bg-emerald-100 text-emerald-700'
                        : n.type === 'warning'
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-primary-100 text-primary-700'
                      }`}
                  >
                    {n.type === 'success' ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : n.type === 'warning' ? (
                      <AlertTriangle className="h-4 w-4" />
                    ) : (
                      <Info className="h-4 w-4" />
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-navy-900">{n.title}</h4>
                      {!n.read && (
                        <span className="h-2 w-2 rounded-full bg-primary-600" />
                      )}
                    </div>
                    <p className="text-xs text-cool-700">{n.message}</p>
                    <p className="text-[10px] text-cool-400">{n.timestamp}</p>
                  </div>
                </div>

                {!n.read && (
                  <button
                    onClick={() => handleMarkAsRead(n.id)}
                    className="shrink-0 text-xs font-semibold text-primary-700 hover:text-primary-800"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </Card>

      <MedicalDisclaimer />
    </div>
  );
}
