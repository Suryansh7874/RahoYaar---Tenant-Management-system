import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { tenantApi, type NotificationItem } from "../lib/api";
import { Badge, Button, Card } from "../components/ui";

export function TenantNotificationsPage() {
  const { token } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchNotifications = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await tenantApi.getNotifications(token, unreadOnly);
      setNotifications(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load notifications."
      );
    } finally {
      setIsLoading(false);
    }
  }, [token, unreadOnly]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleMarkRead = async (id: string) => {
    if (!token) return;
    setError(null);
    setSuccessMessage(null);
    try {
      const res = await tenantApi.markNotificationRead(token, id);
      setSuccessMessage(res.message);
      await fetchNotifications();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to mark notification as read."
      );
    }
  };

  const handleMarkAllRead = async () => {
    if (!token) return;
    setError(null);
    setSuccessMessage(null);
    try {
      const res = await tenantApi.markAllNotificationsRead(token);
      setSuccessMessage(res.message);
      await fetchNotifications();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to mark all notifications as read."
      );
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-[#0B1739]">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <Badge tone="info">{unreadCount} unread</Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Rent invoices and payment updates
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleMarkAllRead}
          >
            Mark All as Read
          </Button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {successMessage}
        </div>
      )}

      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant={!unreadOnly ? "primary" : "secondary"}
          onClick={() => setUnreadOnly(false)}
        >
          All
        </Button>
        <Button
          type="button"
          size="sm"
          variant={unreadOnly ? "primary" : "secondary"}
          onClick={() => setUnreadOnly(true)}
        >
          Unread
        </Button>
      </div>

      <Card className="overflow-hidden divide-y divide-slate-200">
        {isLoading ? (
          <div className="p-6 text-sm text-slate-500">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            {unreadOnly ? "No unread notifications." : "No notifications yet."}
          </div>
        ) : (
          notifications.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between ${
                item.isRead ? "bg-white" : "bg-blue-50/40"
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold text-[#0B1739]">
                    {item.title}
                  </h2>
                  <Badge tone="neutral">{item.type}</Badge>
                  <Badge tone={item.isRead ? "neutral" : "info"}>
                    {item.isRead ? "Read" : "Unread"}
                  </Badge>
                </div>
                <p className="text-sm text-slate-600">{item.message}</p>
                <p className="text-xs text-slate-400">
                  {new Date(item.createdAt).toLocaleString()}
                </p>
              </div>

              {!item.isRead && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleMarkRead(item.id)}
                  className="shrink-0"
                >
                  Mark as read
                </Button>
              )}
            </div>
          ))
        )}
      </Card>
    </div>
  );
}
