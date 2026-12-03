import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Check, CheckCheck } from 'lucide-react';
import { notificationApi } from '../api/notification';
import { formatDate } from '../utils/formatters';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);

  const loadNotifications = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await notificationApi.list({ page: 1, limit: 20 });
      setNotifications(Array.isArray(res.data) ? res.data : []);
    } catch {
      // Non-blocking: fail quietly in bell widget
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  async function handleMarkRead(id) {
    try {
      await notificationApi.markRead(id);
      setNotifications((prev) =>
        prev.map((item) =>
          (item._id || item.id) === id ? { ...item, isRead: true } : item
        )
      );
    } catch {
      // ignore
    }
  }

  async function handleMarkAllRead() {
    try {
      await notificationApi.markAllRead();
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    } catch {
      // ignore
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) loadNotifications();
        }}
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={open}
        aria-haspopup="true"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#292938] bg-[#0B0B10] text-[#C5C7D0] transition-colors duration-150 hover:bg-[#292938] hover:text-[#F4F4F8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-[#FF792F] px-1 font-mono text-[10px] font-semibold tabular-nums text-[#0B0B10]">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-4 top-16 z-40 rounded-lg border border-[#292938] bg-[#181821] shadow-lg shadow-black/40 sm:absolute sm:inset-x-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-80"
        >
          <div className="flex items-center justify-between border-b border-[#292938] px-4 py-3">
            <span className="text-sm font-semibold text-[#F4F4F8]">
              Notifications
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="inline-flex items-center gap-1 rounded text-xs font-medium text-[#8275FF] transition-colors duration-150 hover:text-[#9388FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
              >
                <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[min(20rem,calc(100vh-8rem))] divide-y divide-[#292938] overflow-y-auto">
            {isLoading && notifications.length === 0 ? (
              <div className="p-4 text-xs text-[#8E92A4]">Loading notifications…</div>
            ) : notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#8E92A4]">
                No notifications yet.
              </div>
            ) : (
              notifications.map((n) => {
                const id = n._id || n.id;
                return (
                  <div
                    key={id}
                    className={`flex items-start gap-3 px-4 py-3 text-xs ${
                      n.isRead ? 'bg-[#181821]' : 'bg-[#8275FF]/10'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[#F4F4F8]">
                        {n.title || 'Update'}
                      </p>
                      <p className="mt-0.5 text-[#C5C7D0]">{n.message}</p>
                      <p className="mt-1 font-mono text-[11px] tabular-nums text-[#8E92A4]">
                        {formatDate(n.createdAt)}
                      </p>
                    </div>
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(id)}
                        aria-label="Mark notification as read"
                        className="shrink-0 rounded p-1 text-[#8275FF] transition-colors duration-150 hover:bg-[#292938] hover:text-[#9388FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8275FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0B10]"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
