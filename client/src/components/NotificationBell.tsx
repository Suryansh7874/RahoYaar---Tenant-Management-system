import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { adminApi, tenantApi, type NotificationItem } from "../lib/api";

interface NotificationBellProps {
  role: "ADMIN" | "TENANT";
}

export function NotificationBell({ role }: NotificationBellProps) {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res =
        role === "ADMIN"
          ? await adminApi.getNotifications(token, false)
          : await tenantApi.getNotifications(token, false);
      setNotifications(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load notifications."
      );
    } finally {
      setIsLoading(false);
    }
  }, [token, role]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const getTargetRoute = (type: string): string => {
    if (role === "ADMIN") {
      if (
        type === "PAYMENT_SUBMITTED" ||
        type === "PAYMENT_APPROVED" ||
        type === "PAYMENT_REJECTED"
      ) {
        return "/admin/payments";
      }
      if (type === "RENT_DUE") {
        return "/admin";
      }
      return "/admin/notifications";
    }
    if (
      type === "PAYMENT_APPROVED" ||
      type === "PAYMENT_REJECTED" ||
      type === "PAYMENT_SUBMITTED" ||
      type === "RENT_DUE"
    ) {
      return "/tenant/payments";
    }
    return "/tenant/notifications";
  };

  const handleMarkRead = async (id: string) => {
    if (!token) return;
    try {
      if (role === "ADMIN") {
        await adminApi.markNotificationRead(token, id);
      } else {
        await tenantApi.markNotificationRead(token, id);
      }
      await fetchNotifications();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to mark as read."
      );
    }
  };

  const handleMarkAllRead = async () => {
    if (!token) return;
    try {
      if (role === "ADMIN") {
        await adminApi.markAllNotificationsRead(token);
      } else {
        await tenantApi.markAllNotificationsRead(token);
      }
      await fetchNotifications();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to mark all as read."
      );
    }
  };

  const handleNotificationClick = async (item: NotificationItem) => {
    if (!item.isRead) {
      await handleMarkRead(item.id);
    }
    setIsOpen(false);
    navigate(getTargetRoute(item.type));
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !isOpen;
          setIsOpen(next);
          if (next) fetchNotifications();
        }}
        aria-label="Notifications"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/60 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4"
          aria-hidden="true"
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-blue-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed left-4 right-4 top-14 md:absolute md:left-0 md:right-auto md:top-auto md:mt-2 md:w-80 z-50 rounded-xl border border-slate-200 bg-white text-slate-900 shadow-xl dark:border-slate-700/80 dark:bg-[#1B2B45] dark:text-[#E6EDF7]">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-4 py-3">
            <span className="text-sm font-semibold">
              Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
            </span>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[65vh] md:max-h-80 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
            {isLoading ? (
              <div className="p-4 text-xs text-slate-500">Loading...</div>
            ) : error ? (
              <div className="p-4 text-xs text-rose-600">{error}</div>
            ) : notifications.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No notifications yet.
              </div>
            ) : (
              notifications.slice(0, 10).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNotificationClick(item)}
                  className={`w-full text-left p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                    item.isRead ? "" : "bg-blue-50/50 dark:bg-blue-950/30"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </span>
                    {!item.isRead && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                    {item.message}
                  </p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </button>
              ))
            )}
          </div>

          <div className="border-t border-slate-200 dark:border-slate-800 px-4 py-2.5 text-center">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate(
                  role === "ADMIN"
                    ? "/admin/notifications"
                    : "/tenant/notifications"
                );
              }}
              className="text-xs font-semibold text-blue-600 hover:text-blue-500 dark:text-blue-400"
            >
              View all notifications
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
