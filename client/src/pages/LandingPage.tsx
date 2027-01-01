import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { publicApi, type PublicRoom, type RoomStatus } from "../lib/api";
import { HOSTEL_LIVING_RULES } from "../data/hostelRules";
import { ThemeToggle } from "../context/ThemeContext";
import { InstallAppButton } from "../components/InstallAppButton";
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

const GOOGLE_MAPS_URL = "https://maps.app.goo.gl/WY6QziHSVzRt15oSA";

const SNOWFLAKES = Array.from({ length: 36 }, (_, i) => {
  const seed = (i * 37 + 13) % 97;
  const sizePx = 2 + (seed % 4);
  const driftPx = ((i % 2 === 0 ? 1 : -1) * (12 + (seed % 22))).toFixed(0);
  return {
    id: i,
    left: `${(seed * 1.03) % 99}%`,
    size: `${sizePx}px`,
    duration: `${8 + (seed % 9)}s`,
    delay: `${-((seed % 14) + i * 0.35).toFixed(2)}s`,
    opacity: (0.4 + (seed % 5) * 0.1).toFixed(2),
    drift: `${driftPx}px`,
  };
});

function useScrollReveal() {
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(el);
    const fallback = window.setTimeout(() => setVisible(true), 1000);
    return () => {
      observer.disconnect();
      window.clearTimeout(fallback);
    };
  }, []);

  return { ref, visible };
}

export function LandingPage() {
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [rules, setRules] = useState<
    Array<{ id: string; icon: string; title: string; description: string }>
  >(HOSTEL_LIVING_RULES);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [snowDepth, setSnowDepth] = useState(15);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSnowDepth((prev) => (prev >= 120 ? 120 : prev + 2));
    }, 1500);
    return () => window.clearInterval(timer);
  }, []);

  const availReveal = useScrollReveal();
  const infoReveal = useScrollReveal();
  const rulesReveal = useScrollReveal();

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

  const availableRoomsCount = rooms.filter(
    (r) => r.status === "AVAILABLE"
  ).length;

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900 dark:bg-gradient-to-b dark:from-[#08122E] dark:via-[#0D1B3E] dark:to-[#071026] dark:text-[#E6EDF7] overflow-x-hidden">
      {/* Snowfall Overlay (Landing Page Only) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
      >
        {SNOWFLAKES.map((flake) => (
          <span
            key={flake.id}
            className="snowflake"
            style={
              {
                left: flake.left,
                width: flake.size,
                height: flake.size,
                animationDuration: flake.duration,
                animationDelay: flake.delay,
                "--flake-opacity": flake.opacity,
                "--flake-drift": flake.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      {/* Accumulating Snowbank (Landing Page Only, resets on refresh/remount) */}
      <div
        aria-hidden="true"
        className="snowbank pointer-events-none fixed inset-x-0 bottom-0 z-10 overflow-hidden transition-[height] duration-1000 ease-out"
        style={{ height: `${snowDepth}px` }}
      >
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="h-full w-full drop-shadow-[0_-4px_12px_rgba(186,230,253,0.45)]"
        >
          <defs>
            <linearGradient id="snowBack" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.92" />
            </linearGradient>
            <linearGradient id="snowFront" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#f0f9ff" stopOpacity="0.98" />
            </linearGradient>
          </defs>
          <path
            fill="url(#snowBack)"
            d="M0,58 C160,24 310,74 470,44 C640,14 780,68 950,38 C1120,10 1280,62 1440,34 L1440,120 L0,120 Z"
          />
          <path
            fill="url(#snowFront)"
            d="M0,74 C120,48 260,88 410,64 C560,40 700,82 860,56 C1020,30 1180,78 1330,52 C1385,42 1415,54 1440,48 L1440,120 L0,120 Z"
          />
        </svg>
      </div>
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#08122E]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link to="/" className="text-xl font-bold tracking-tight text-white">
            Raho<span className="text-blue-400">Yaar</span>
          </Link>
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-4 sm:gap-6"
          >
            <a
              href="#availability"
              className="hidden text-sm font-medium text-slate-300 hover:text-white transition-colors sm:inline"
            >
              Rooms
            </a>
            <a
              href="#location"
              className="hidden text-sm font-medium text-slate-300 hover:text-white transition-colors md:inline"
            >
              Location &amp; Contact
            </a>
            <a
              href="#rules"
              className="hidden text-sm font-medium text-slate-300 hover:text-white transition-colors sm:inline"
            >
              Living Rules
            </a>
            <InstallAppButton />
            <ThemeToggle />
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 hover:-translate-y-0.5 hover:shadow-md hover:shadow-blue-500/25 transition-all duration-200"
            >
              Login
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Asymmetric Split Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#08122E] via-[#1B3B82] to-[#0B1739] animate-gradient-shift text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-8 left-1/4 h-72 w-72 rounded-full bg-blue-500/30 blur-3xl animate-float-slow"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-8 right-1/4 h-72 w-72 rounded-full bg-sky-400/25 blur-3xl animate-float-medium"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-80 w-80 rounded-full bg-indigo-400/20 blur-3xl animate-float-slow"
          />

          <div className="relative z-20 mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <span className="inline-flex items-center rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-semibold tracking-wide text-blue-200">
                Aliganj, Lucknow • Student &amp; Professional Hostel
              </span>
              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl leading-tight">
                More Than a Room,{" "}
                <span className="bg-gradient-to-r from-blue-400 to-sky-300 bg-clip-text text-transparent">
                  A Place to Belong.
                </span>
              </h1>
              <p className="mx-auto max-w-xl text-base font-medium leading-relaxed text-slate-200 sm:text-xl lg:mx-0">
                Ghar se door, par apno ke beech.
              </p>
              <div className="mx-auto max-w-xl space-y-0.5 lg:mx-0">
                <p className="font-serif text-lg font-semibold tracking-wide text-amber-200/95 sm:text-xl">
                  वसुधैव कुटुम्बकम्
                </p>
                <p className="text-xs italic tracking-wide text-amber-100/75 sm:text-sm">
                  The world is one family.
                </p>
              </div>
              <div className="flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-500 hover:-translate-y-0.5 transition-all"
                >
                  Tenant &amp; Admin Login
                </Link>
                <a
                  href="#availability"
                  className="inline-flex items-center justify-center rounded-lg border border-slate-500/60 bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm hover:bg-white/10 transition-all"
                >
                  Explore Rooms
                </a>
              </div>
            </div>

            {/* Hero Live Summary Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-md shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-white/15 pb-3">
                  <span className="text-sm font-semibold text-white">
                    Live Hostel Snapshot
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                    Live
                  </span>
                </div>
                {isLoading ? (
                  <p className="text-xs text-slate-300">
                    Loading room availability...
                  </p>
                ) : error ? (
                  <p className="text-xs text-rose-300">{error}</p>
                ) : (
                  <div className="grid grid-cols-2 gap-3 text-center">
                    <div className="rounded-xl bg-white/10 p-4">
                      <p className="text-2xl font-extrabold text-white">
                        {rooms.length}
                      </p>
                      <p className="mt-1 text-xs text-slate-300">Total Rooms</p>
                    </div>
                    <div className="rounded-xl bg-white/10 p-4">
                      <p className="text-2xl font-extrabold text-emerald-300">
                        {availableRoomsCount}
                      </p>
                      <p className="mt-1 text-xs text-slate-300">Available</p>
                    </div>
                  </div>
                )}
                <a
                  href="#availability"
                  className="block w-full rounded-lg bg-white/15 py-2 text-center text-xs font-semibold text-white hover:bg-white/25 transition-colors"
                >
                  View Room Details ↓
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Live Room Availability */}
        <section
          id="availability"
          ref={availReveal.ref}
          className={`mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 reveal-section ${
            availReveal.visible ? "is-visible" : ""
          }`}
        >
          <div className="mb-10 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#0B1739] dark:text-white sm:text-3xl">
                Room Availability
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Real-time occupancy across all hostel rooms
              </p>
            </div>
          </div>

          {isLoading && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-36 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-indigo-400/20 dark:bg-[#132247]/75 p-6"
                />
              ))}
            </div>
          )}

          {!isLoading && error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/60 p-6 text-center text-sm text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          {!isLoading && !error && rooms.length === 0 && (
            <Card className="p-8 text-center text-sm text-slate-600 dark:text-slate-400">
              No rooms are currently listed. Please check back soon.
            </Card>
          )}

          {!isLoading && !error && rooms.length > 0 && (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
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
                  <Card
                    key={room.id}
                    className="p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold text-[#0B1739] dark:text-white">
                        Room {room.roomNumber}
                      </h3>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                    </div>
                    <div className="mt-5 space-y-2">
                      <div className="flex items-baseline justify-between text-xs text-slate-500 dark:text-slate-400">
                        <span>Occupancy</span>
                        <span className="text-sm font-bold text-[#0B1739] dark:text-white">
                          {room.currentOccupancy}/{room.maxOccupancy}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* Facilities & Limitations */}
        <section
          id="facilities"
          className="border-t border-slate-200 dark:border-slate-800 py-16 sm:py-20"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 text-center">
              <h2 className="text-2xl font-bold tracking-tight text-[#0B1739] dark:text-white sm:text-3xl">
                Facilities &amp; Limitations
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                What is included in your stay and key property guidelines
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <Card className="p-6 space-y-3">
                <h3 className="text-base font-bold text-[#0B1739] dark:text-white">
                  Room Facilities
                </h3>
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                  <li>One fan per room</li>
                  <li>Iron cupboard</li>
                  <li>1–2 table-chair sets</li>
                  <li>Two beds</li>
                  <li>One separate bathroom</li>
                </ul>
              </Card>

              <Card className="p-6 space-y-3">
                <h3 className="text-base font-bold text-[#0B1739] dark:text-white">
                  Access &amp; Utilities
                </h3>
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                  <li>Full balcony access</li>
                  <li>
                    <span className="font-semibold text-[#0B1739] dark:text-white">
                      Partial terrace access
                    </span>{" "}
                    (restricted; not unrestricted)
                  </li>
                  <li>Submersible pump operates once or twice daily</li>
                </ul>
              </Card>

              <Card className="p-6 space-y-3 border-amber-200/80 dark:border-amber-900/60">
                <h3 className="text-base font-bold text-[#0B1739] dark:text-white">
                  Limitations &amp; Restrictions
                </h3>
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
                  <li>No kitchen available</li>
                  <li>Strictly pure vegetarian: no non-veg or eggs</li>
                  <li>No entry after 10:30 PM</li>
                  <li>No smoking or misbehaviour</li>
                  <li>No fights with neighbours</li>
                  <li>Climbing above the terrace is strictly prohibited</li>
                </ul>
              </Card>
            </div>
          </div>
        </section>

        {/* Location & Emergency Contacts Split Band */}
        <section
          id="location"
          ref={infoReveal.ref}
          className={`border-t border-slate-200 bg-white dark:border-indigo-400/15 dark:bg-[#0F1E42]/60 dark:backdrop-blur-md py-16 sm:py-20 reveal-section ${
            infoReveal.visible ? "is-visible" : ""
          }`}
        >
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-2">
            {/* Property Location */}
            <Card className="p-6 sm:p-8 flex flex-col justify-between gap-6 transition-shadow hover:shadow-md">
              <div className="space-y-3">
                <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  Property Location
                </span>
                <h2 className="text-2xl font-bold text-[#0B1739] dark:text-white">
                  Visit RahoYaar Hostel
                </h2>
                <address className="not-italic text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
                  531/27 Bhindia Tola, Bada Chandganj,
                  <br />
                  Aliganj, Lucknow - 226024
                </address>
              </div>
              <div>
                <a
                  href={GOOGLE_MAPS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 transition-colors"
                >
                  Get Directions on Google Maps
                </a>
              </div>
            </Card>

            {/* Emergency Contacts */}
            <div id="contacts">
              <Card className="p-6 sm:p-8 space-y-5 transition-shadow hover:shadow-md h-full">
              <div>
                <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  Emergency Contacts
                </span>
                <h2 className="mt-3 text-2xl font-bold text-[#0B1739] dark:text-white">
                  24/7 Management Support
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                    Phone Numbers
                  </h3>
                  <ul className="space-y-2">
                    {EMERGENCY_PHONES.map((phone) => (
                      <li key={phone}>
                        <a
                          href={`tel:${phone}`}
                          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-500 dark:text-blue-400"
                        >
                          <span aria-hidden="true">📞</span>
                          <span>{phone}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-2">
                    Email Addresses
                  </h3>
                  <ul className="space-y-2">
                    {EMERGENCY_EMAILS.map((email) => (
                      <li key={email}>
                        <a
                          href={`mailto:${email}`}
                          className="inline-flex items-center gap-2 break-all text-xs sm:text-sm font-semibold text-blue-600 hover:text-blue-500 dark:text-blue-400"
                        >
                          <span aria-hidden="true">✉️</span>
                          <span>{email}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              </Card>
            </div>
          </div>
        </section>

        {/* Hostel Living Rules */}
        <section
          id="rules"
          ref={rulesReveal.ref}
          className={`border-t border-slate-200 dark:border-slate-800 py-16 sm:py-20 reveal-section ${
            rulesReveal.visible ? "is-visible" : ""
          }`}
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 text-center">
              <h2 className="text-2xl font-bold tracking-tight text-[#0B1739] dark:text-white sm:text-3xl">
                Hostel Living Rules
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Clear guidelines for a safe, clean, and respectful community
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {rules.map((rule, idx) => (
                <article
                  key={rule.id}
                  className="flex items-start gap-4 rounded-xl border border-slate-200 bg-white dark:border-indigo-400/20 dark:bg-[#132247]/75 dark:backdrop-blur-md dark:hover:border-cyan-400/35 p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 dark:border-indigo-400/25 dark:bg-[#1B2F5E]/80 text-lg font-bold text-[#0B1739] dark:text-cyan-200"
                  >
                    {rule.icon || idx + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-[#0B1739] dark:text-white">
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
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-[#08122E] py-10 text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 text-xs">
          <div>
            <span className="text-base font-bold text-white">
              Raho<span className="text-blue-400">Yaar</span>
            </span>
            <p className="mt-1">
              531/27 Bhindia Tola, Bada Chandganj, Aliganj, Lucknow - 226024
            </p>
          </div>
          <p>© {new Date().getFullYear()} RahoYaar. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
