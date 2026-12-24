import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { publicApi, type PublicRoom, type RoomStatus } from "../lib/api";
import { HOSTEL_LIVING_RULES } from "../data/hostelRules";
import { Badge, Card } from "../components/ui";

const STATUS_BADGE: Record<
  RoomStatus,
  { label: string; tone: "success" | "warning" | "danger" }
> = {
  AVAILABLE: { label: "Available", tone: "success" },
  OCCUPIED: { label: "Occupied", tone: "warning" },
  MAINTENANCE: { label: "Maintenance", tone: "danger" },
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
    <div className="min-h-screen bg-slate-50 text-slate-900 overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-[#0B1739]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link
            to="/"
            className="text-xl font-bold tracking-tight text-white"
          >
            Raho<span className="text-blue-400">Yaar</span>
          </Link>
          <nav className="flex items-center gap-4 sm:gap-6">
            <a
              href="#availability"
              className="hidden text-sm font-medium text-slate-300 hover:text-white transition-colors sm:inline"
            >
              Rooms
            </a>
            <a
              href="#rules"
              className="hidden text-sm font-medium text-slate-300 hover:text-white transition-colors sm:inline"
            >
              Living Rules
            </a>
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 transition-colors"
            >
              Login
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-[#0B1739] to-[#11224E] text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24 text-center">
          <span className="inline-flex items-center rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-semibold text-blue-200">
            Student &amp; Working Professional Hostel
          </span>
          <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
            Comfortable Living,{" "}
            <span className="text-blue-400">Simplified.</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-lg">
            Welcome to RahoYaar — well-maintained rooms, transparent rent
            management, and a peaceful community built for students and
            professionals.
          </p>
          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-4">
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 transition-colors"
            >
              Tenant &amp; Admin Login
            </Link>
            <a
              href="#availability"
              className="inline-flex items-center justify-center rounded-lg border border-slate-600 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10 transition-colors"
            >
              Check Room Availability
            </a>
          </div>
        </div>
      </section>

      {/* Live Room Availability */}
      <section id="availability" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Live Room Availability
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Real-time occupancy across our rooms
          </p>
        </div>

        {isLoading && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white p-6"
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
          <Card className="mx-auto max-w-lg p-8 text-center text-sm text-slate-600">
            No rooms are currently listed. Please check back soon.
          </Card>
        )}

        {!isLoading && !error && rooms.length > 0 && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {rooms.map((room) => {
              const badge = STATUS_BADGE[room.status];
              return (
                <Card
                  key={room.id}
                  className="p-6 transition-shadow hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-900">
                      Room {room.roomNumber}
                    </h3>
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </div>
                  <div className="mt-6 flex items-baseline justify-between border-t border-slate-100 pt-4">
                    <span className="text-sm text-slate-500">Occupancy</span>
                    <span className="text-lg font-bold text-slate-900">
                      {room.currentOccupancy}/{room.maxOccupancy}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Hostel Living Rules */}
      <section
        id="rules"
        className="border-t border-slate-200 bg-white py-14 sm:py-16"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Hostel Living Rules
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Simple guidelines to ensure a safe, clean, and respectful
              environment for everyone
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {HOSTEL_LIVING_RULES.map((rule) => (
              <div
                key={rule.id}
                className="flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5"
              >
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-xl shadow-sm"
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
      <footer className="border-t border-slate-800 bg-[#0B1739] py-8 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} RahoYaar. All rights reserved.
      </footer>
    </div>
  );
}
