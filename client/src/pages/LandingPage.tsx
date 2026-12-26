import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  publicApi,
  type PublicRoom,
  type RoomStatus,
} from "../lib/api";
import { HOSTEL_LIVING_RULES } from "../data/hostelRules";
import { ThemeToggle } from "../context/ThemeContext";
import { Badge, Card } from "../components/ui";

const STATUS_BADGE: Record<
  RoomStatus,
  { label: string; tone: "success" | "warning" | "danger" }
> = {
  AVAILABLE: { label: "Available", tone: "success" },
  OCCUPIED: { label: "Occupied", tone: "warning" },
  MAINTENANCE: { label: "Maintenance", tone: "danger" },
};

const EMERGENCY_PHONES = ["8881000922", "9792366822", "9598221000"] as const;
const EMERGENCY_EMAILS = [
  "suryanshtiwari9b@gmail.com",
  "ajayswarn@gmail.com",
] as const;

const GOOGLE_MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=531%2F27%20Bhindia%20Tola%2C%20Bada%20Chandganj%2C%20Aliganj%2C%20Lucknow%20226024";

export function LandingPage() {
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [rules, setRules] = useState<Array<{ id: string; icon: string; title: string; description: string }>>(HOSTEL_LIVING_RULES);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([publicApi.getRoomAvailability(), publicApi.getHouseRules()])
      .then(([roomsRes, rulesRes]) => {
        if (!cancelled) {
          setRooms(roomsRes.data);
          if (rulesRes.data.length > 0) {
            setRules(rulesRes.data);
          }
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
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 overflow-x-hidden">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-[#0B1739]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="text-xl font-bold tracking-tight text-white">
            Raho<span className="text-blue-400">Yaar</span>
          </Link>
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-3 sm:gap-6"
          >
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
            <a
              href="#location"
              className="hidden text-sm font-medium text-slate-300 hover:text-white transition-colors md:inline"
            >
              Location
            </a>
            <a
              href="#contacts"
              className="hidden text-sm font-medium text-slate-300 hover:text-white transition-colors md:inline"
            >
              Contacts
            </a>
            <ThemeToggle />
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 transition-colors"
            >
              Login
            </Link>
          </nav>
        </div>
      </header>

      <main>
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
              professionals in Aliganj, Lucknow.
            </p>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-4">
              <Link
                to="/login"
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 transition-colors"
              >
                Get Started / Login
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
        <section
          id="availability"
          className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16"
        >
          <div className="mb-8 text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Live Room Availability
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Real-time occupancy across our rooms
            </p>
          </div>

          {isLoading && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6"
                />
              ))}
            </div>
          )}

          {!isLoading && error && (
            <div
              role="alert"
              className="mx-auto max-w-lg rounded-xl border border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/60 p-6 text-center text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {!isLoading && !error && rooms.length === 0 && (
            <Card className="mx-auto max-w-lg p-8 text-center text-sm text-slate-600 dark:text-slate-400">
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
                      <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                        Room {room.roomNumber}
                      </h3>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                    </div>
                    <div className="mt-6 flex items-baseline justify-between border-t border-slate-100 dark:border-slate-800 pt-4">
                      <span className="text-sm text-slate-500 dark:text-slate-400">
                        Occupancy
                      </span>
                      <span className="text-lg font-bold text-slate-900 dark:text-white">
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
          className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60 py-14 sm:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 text-center">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Hostel Living Rules
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Simple guidelines to ensure a safe, clean, and respectful
                environment for everyone
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rules.map((rule) => (
                <article
                  key={rule.id}
                  className="flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900 p-5"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 text-xl shadow-sm"
                  >
                    {rule.icon}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {rule.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {rule.description}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Property Location */}
        <section
          id="location"
          className="border-t border-slate-200 dark:border-slate-800 py-14 sm:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-8 text-center">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Property Location
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Conveniently located in Aliganj, Lucknow
              </p>
            </div>

            <Card className="mx-auto max-w-3xl p-6 sm:p-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  RahoYaar Hostel
                </span>
                <address className="not-italic text-sm sm:text-base font-medium leading-relaxed text-slate-800 dark:text-slate-200">
                  531/27 Bhindia Tola, Bada Chandganj,
                  <br />
                  Aliganj, Lucknow - 226024
                </address>
              </div>

              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 transition-colors"
              >
                Get Directions
              </a>
            </Card>
          </div>
        </section>

        {/* Emergency Contacts */}
        <section
          id="contacts"
          className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60 py-14 sm:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-8 text-center">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                Emergency Contacts
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Reach out to hostel management anytime for urgent assistance
              </p>
            </div>

            <div className="mx-auto grid max-w-4xl grid-cols-1 gap-5 md:grid-cols-2">
              <Card className="p-6 space-y-3">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Phone Numbers
                </h3>
                <ul className="space-y-2.5">
                  {EMERGENCY_PHONES.map((phone) => (
                    <li key={phone}>
                      <a
                        href={`tel:${phone}`}
                        className="inline-flex items-center gap-2 text-base font-semibold text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        <span aria-hidden="true">📞</span>
                        <span>{phone}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="p-6 space-y-3">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Email Addresses
                </h3>
                <ul className="space-y-2.5">
                  {EMERGENCY_EMAILS.map((email) => (
                    <li key={email}>
                      <a
                        href={`mailto:${email}`}
                        className="inline-flex items-center gap-2 break-all text-sm sm:text-base font-semibold text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
                      >
                        <span aria-hidden="true">✉️</span>
                        <span>{email}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-[#0B1739] py-8 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} RahoYaar. All rights reserved.
      </footer>
    </div>
  );
}
