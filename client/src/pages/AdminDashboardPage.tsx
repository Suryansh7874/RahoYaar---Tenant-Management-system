import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  adminApi,
  communityApi,
  type AdminDashboardStats,
  type AdminNoticeItem,
  type CommunitySubmissionItem,
  type PublicRoom,
  type RoomStatus,
} from "../lib/api";
import { Badge, Card } from "../components/ui";

const STATUS_BADGE: Record<
  RoomStatus,
  { label: string; tone: "success" | "warning" | "danger" }
> = {
  AVAILABLE: { label: "Available", tone: "success" },
  OCCUPIED: { label: "Occupied", tone: "warning" },
  MAINTENANCE: { label: "Maintenance", tone: "danger" },
};

export function AdminDashboardPage() {
  const { token, user } = useAuth();
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [submissions, setSubmissions] = useState<CommunitySubmissionItem[]>([]);
  const [notices, setNotices] = useState<AdminNoticeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    Promise.all([
      adminApi.getDashboard(token),
      adminApi.getRooms(token),
      communityApi.listSubmissions(token),
      communityApi.listNotices<AdminNoticeItem[]>(token),
    ])
      .then(([dashboardRes, roomsRes, subRes, noticesRes]) => {
        if (!cancelled) {
          setStats(dashboardRes.data);
          setRooms(roomsRes.data);
          setSubmissions(subRes.data);
          setNotices(noticesRes.data);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load dashboard data."
          );
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const statCards = stats
    ? [
        { label: "Total Rooms", value: stats.totalRooms, icon: "🏢" },
        { label: "Occupied Rooms", value: stats.occupiedRooms, icon: "🛏️" },
        { label: "Available Rooms", value: stats.availableRooms, icon: "✅" },
        {
          label: "Maintenance Rooms",
          value: stats.maintenanceRooms,
          icon: "🛠️",
        },
        { label: "Active Tenants", value: stats.activeTenants, icon: "👥" },
        { label: "Former Tenants", value: stats.formerTenants, icon: "📋" },
        {
          label: `Expected Rent (${stats.currentMonth})`,
          value: `₹${stats.expectedRentThisMonth}`,
          icon: "📅",
        },
        {
          label: `Collected (${stats.currentMonth})`,
          value: `₹${stats.collectedThisMonth}`,
          icon: "💰",
        },
        {
          label: "Total Outstanding",
          value: `₹${stats.totalOutstanding}`,
          icon: "⚠️",
        },
        {
          label: `Electricity (${stats.currentMonth})`,
          value: `₹${stats.electricityThisMonth}`,
          icon: "⚡",
        },
        {
          label: "Pending Payments",
          value: stats.pendingPaymentRequests,
          icon: "💳",
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0B1739] dark:text-white">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome back, {user?.name || "Admin"} — here is your property
            overview
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/tenants"
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
          >
            Add Tenant
          </Link>
          <Link
            to="/admin/rooms"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition-colors"
          >
            Rooms
          </Link>
          <Link
            to="/admin/payments"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-colors"
          >
            Payments
          </Link>
          <Link
            to="/admin/community"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-colors"
          >
            Community
          </Link>
          <Link
            to="/admin/help"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-colors"
          >
            Help Centre
          </Link>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Stats Grid */}
      {!isLoading && !error && stats && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {statCards.map((card) => (
              <Card key={card.label} className="p-5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">
                    {card.label}
                  </p>
                  <span
                    aria-hidden="true"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-base"
                  >
                    {card.icon}
                  </span>
                </div>
                <p className="mt-3 text-3xl font-bold text-[#0B1739] dark:text-white">
                  {card.value}
                </p>
              </Card>
            ))}
          </div>

          {stats.pendingPaymentRequests > 0 && (
            <Card className="border-blue-200 bg-blue-50/50 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-medium text-[#0B1739] dark:text-white">
                You have{" "}
                <span className="font-bold text-blue-700">
                  {stats.pendingPaymentRequests}
                </span>{" "}
                pending payment request
                {stats.pendingPaymentRequests > 1 ? "s" : ""} awaiting review.
              </p>
              <Link
                to="/admin/payments"
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 transition-colors"
              >
                Review Payments
              </Link>
            </Card>
          )}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <h2 className="text-base font-semibold text-[#0B1739] dark:text-white mb-4">
                Overdue Tenants ({stats.overdueTenants.length})
              </h2>
              {stats.overdueTenants.length === 0 ? (
                <p className="text-sm text-slate-500">No overdue tenants.</p>
              ) : (
                <div className="space-y-2.5">
                  {stats.overdueTenants.map((t) => (
                    <div
                      key={t.tenantId}
                      className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50/50 dark:border-rose-900 dark:bg-rose-950/30 px-3.5 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#0B1739] dark:text-white">
                          {t.tenantName}
                        </p>
                        <p className="text-xs text-slate-500">
                          Room {t.roomNumber}
                        </p>
                      </div>
                      <span className="font-bold text-rose-700 dark:text-rose-400">
                        ₹{t.outstandingAmount}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6">
              <h2 className="text-base font-semibold text-[#0B1739] dark:text-white mb-4">
                Recent Approved Payments
              </h2>
              {stats.recentApprovedPayments.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No approved payments yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {stats.recentApprovedPayments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40 px-3.5 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#0B1739] dark:text-white">
                          {p.tenantName} (Room {p.roomNumber})
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(p.paymentDate).toLocaleDateString()} •{" "}
                          {p.paymentMode}
                        </p>
                      </div>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        ₹{p.amount}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">
                  Recent Community Submissions ({submissions.length})
                </h2>
                <Link
                  to="/admin/community"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-500"
                >
                  Manage →
                </Link>
              </div>
              {submissions.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No community submissions yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {submissions.slice(0, 4).map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40 px-3.5 py-2.5 text-sm"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-semibold text-[#0B1739] dark:text-white truncate">
                          {s.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {s.user.name} • {s.type}
                        </p>
                      </div>
                      <Badge tone={s.type === "MAINTENANCE" ? "warning" : "info"}>
                        {s.type}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">
                  Notices Awaiting Acknowledgement
                </h2>
                <Link
                  to="/admin/community"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-500"
                >
                  View notices →
                </Link>
              </div>
              {notices.filter(
                (n) =>
                  n.isPublished &&
                  !n.isArchived &&
                  n.unacknowledgedTenants.length > 0
              ).length === 0 ? (
                <p className="text-sm text-slate-500">
                  All published notices are acknowledged.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {notices
                    .filter(
                      (n) =>
                        n.isPublished &&
                        !n.isArchived &&
                        n.unacknowledgedTenants.length > 0
                    )
                    .slice(0, 4)
                    .map((n) => (
                      <div
                        key={n.id}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40 px-3.5 py-2.5 text-sm"
                      >
                        <span className="font-medium text-[#0B1739] dark:text-white truncate pr-2">
                          {n.title}
                        </span>
                        <Badge tone="warning">
                          {n.unacknowledgedTenants.length} pending
                        </Badge>
                      </div>
                    ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}

      {/* Rooms Overview */}
      {!isLoading && !error && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">
              Room Occupancy Overview
            </h2>
            <Link
              to="/admin/rooms"
              className="text-xs font-semibold text-blue-600 hover:text-blue-500"
            >
              Manage rooms →
            </Link>
          </div>

          {rooms.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No rooms found.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
              {rooms.map((room) => {
                const badge = STATUS_BADGE[room.status];
                const pct =
                  room.maxOccupancy > 0
                    ? Math.min(
                        100,
                        Math.round(
                          (room.currentOccupancy / room.maxOccupancy) * 100
                        )
                      )
                    : 0;
                return (
                  <div
                    key={room.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#0B1739] dark:text-white">
                        Room {room.roomNumber}
                      </span>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-slate-600">
                        <span>Occupancy</span>
                        <span className="font-semibold text-[#0B1739] dark:text-white">
                          {room.currentOccupancy}/{room.maxOccupancy}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
