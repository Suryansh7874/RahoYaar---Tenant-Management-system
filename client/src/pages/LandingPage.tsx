import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { publicApi, type PublicRoom, type RoomStatus } from "../lib/api";
import { HOSTEL_LIVING_RULES } from "../data/hostelRules";

const STATUS_BADGE: Record<
  RoomStatus,
  { label: string; className: string }
> = {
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

export function LandingPage() {
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    publicApi
      .getRoomAvailability()
      .then((res) => {
        if (!cancelled) {
          setRooms(res.data);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load room availability."
          );
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="text-xl font-bold tracking-tight text-indigo-600">
            RahoYaar
          </Link>
          <nav className="flex items-center gap-6">
            <a
              href="#availability"
              className="hidden text-sm font-medium text-slate-600 hover:text-slate-900 sm:inline"
            >
              Rooms
            </a>
            <a
              href="#rules"
              className="hidden text-sm font-medium text-slate-600 hover:text-slate-900 sm:inline"
            >
              Living Rules
            </a>
            <Link
              to="/login"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors"
            >
              Login
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 text-center">
          <span className="inline-flex items-center rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 border border-indigo-100">
            Student &amp; Working Professional Hostel
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Comfortable Living, <span className="text-indigo-600">Simplified.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
            Welcome to RahoYaar — clean rooms, transparent rent management, and a
            peaceful community built for students and professionals.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/login"
              className="rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors"
            >
              Tenant &amp; Admin Login
            </Link>
            <a
              href="#availability"
              className="rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Check Room Availability
            </a>
          </div>
        </div>
      </section>

      {/* Live Room Availability */}
      <section id="availability" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Live Room Availability
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Real-time occupancy across our rooms
          </p>
        </div>

        {isLoading && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white p-6"
              />
            ))}
          </div>
        )}

        {!isLoading && error && (
          <div
            role="alert"
            className="mx-auto max-w-lg rounded-xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {!isLoading && !error && rooms.length === 0 && (
          <div className="mx-auto max-w-lg rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            No rooms are currently listed. Please check back soon.
          </div>
        )}

        {!isLoading && !error && rooms.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {rooms.map((room) => {
              const badge = STATUS_BADGE[room.status];
              return (
                <div
                  key={room.id}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-900">
                      Room {room.roomNumber}
                    </h3>
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <div className="mt-6 flex items-baseline justify-between border-t border-slate-100 pt-4">
                    <span className="text-sm text-slate-500">Occupancy</span>
                    <span className="text-lg font-semibold text-slate-900">
                      {room.currentOccupancy}/{room.maxOccupancy}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Hostel Living Rules */}
      <section
        id="rules"
        className="border-t border-slate-200 bg-white py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Hostel Living Rules
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Simple guidelines to ensure a safe, clean, and respectful environment for everyone
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {HOSTEL_LIVING_RULES.map((rule) => (
              <div
                key={rule.id}
                className="flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50/60 p-5"
              >
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-xl shadow-sm border border-slate-200"
                >
                  {rule.icon}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {rule.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {rule.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} RahoYaar. All rights reserved.
      </footer>
    </div>
  );
}
