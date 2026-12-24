import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  adminApi,
  type AdminDashboardStats,
  type PublicRoom,
  type RoomStatus,
} from "../lib/api";

const STATUS_BADGE: Record<RoomStatus, { label: string; className: string }> = {
  AVAILABLE: {
    label: "Available",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  OCCUPIED: {
    label: "Occupied",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  MAINTENANCE: {
    label: "Maintenance",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
};

export function AdminDashboardPage() {
  const { token, user } = useAuth();
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    Promise.all([adminApi.getDashboard(token), adminApi.getRooms(token)])
      .then(([dashboardRes, roomsRes]) => {
        if (!cancelled) {
          setStats(dashboardRes.data);
          setRooms(roomsRes.data);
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
        { label: "Total Rooms", value: stats.totalRooms },
        { label: "Occupied Rooms", value: stats.occupiedRooms },
        { label: "Available Rooms", value: stats.availableRooms },
        { label: "Active Tenants", value: stats.activeTenants },
        { label: "Former Tenants", value: stats.formerTenants },
        {
          label: "Pending Payment Requests",
          value: stats.pendingPaymentRequests,
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Welcome back, {user?.name || "Admin"}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/tenants"
            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors"
          >
            Add Tenant
          </Link>
          <Link
            to="/admin/rooms"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Add Room
          </Link>
          <Link
            to="/admin/tenants"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            View Tenants
          </Link>
          <Link
            to="/admin/payments"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Manage Payments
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <p className="text-sm font-medium text-slate-500">{card.label}</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {card.value}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Rooms Overview */}
      {!isLoading && !error && (
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Rooms Overview
            </h2>
            <Link
              to="/admin/rooms"
              className="text-xs font-medium text-indigo-600 hover:text-indigo-500"
            >
              Manage rooms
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
                return (
                  <div
                    key={room.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">
                        Room {room.roomNumber}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>
                    <p className="mt-3 text-sm text-slate-600">
                      Occupancy:{" "}
                      <span className="font-semibold text-slate-900">
                        {room.currentOccupancy}/{room.maxOccupancy}
                      </span>
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
