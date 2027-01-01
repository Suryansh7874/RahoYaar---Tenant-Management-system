import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ThemeToggle } from "../context/ThemeContext";
import { NotificationBell } from "./NotificationBell";
import { isSoundMuted, setSoundMuted } from "../lib/sound";

const TENANT_NAV_ITEMS = [
  { label: "Dashboard", to: "/tenant", end: true },
  { label: "My Profile", to: "/tenant/profile", end: false },
  { label: "Documents", to: "/tenant/documents", end: false },
  { label: "Rent & Ledger", to: "/tenant/ledger", end: false },
  { label: "Submit Payment", to: "/tenant/payments", end: false },
  { label: "Community", to: "/tenant/community", end: false },
  { label: "Notifications", to: "/tenant/notifications", end: false },
  { label: "Help Centre", to: "/tenant/help", end: false },
];

export function TenantLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [muted, setMuted] = useState(() => isSoundMuted());

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#111D32] dark:text-[#E6EDF7] flex flex-col md:flex-row">
      {/* Mobile top bar */}
      <header className="flex items-center justify-between border-b border-slate-800 bg-[#0B1739] px-4 py-3 text-white md:hidden">
        <span className="text-lg font-bold tracking-tight text-white">
          Raho<span className="text-blue-400">Yaar</span>
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? "Unmute sound feedback" : "Mute sound feedback"}
            title={muted ? "Unmute sound" : "Mute sound"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/60 text-xs text-slate-200 hover:bg-slate-800"
          >
            {muted ? "🔇" : "🔊"}
          </button>
          <NotificationBell role="TENANT" />
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="rounded-lg border border-slate-700 bg-slate-800/60 px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            {sidebarOpen ? "Close" : "Menu"}
          </button>
        </div>
      </header>

      {/* Deep Navy Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "block" : "hidden"
        } md:flex md:w-64 md:shrink-0 md:flex-col md:justify-between bg-[#0B1739] text-slate-200 border-r border-slate-800`}
      >
        <div className="p-6">
          <div className="hidden md:flex md:items-center md:justify-between mb-8">
            <div>
              <span className="text-xl font-bold tracking-tight text-white">
                Raho<span className="text-blue-400">Yaar</span>
              </span>
              <p className="mt-1 text-xs font-medium text-blue-300/80">
                Tenant Portal
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? "Unmute sound feedback" : "Mute sound feedback"}
                title={muted ? "Unmute sound" : "Mute sound"}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/60 text-xs text-slate-200 hover:bg-slate-800"
              >
                {muted ? "🔇" : "🔊"}
              </button>
              <NotificationBell role="TENANT" />
              <ThemeToggle />
            </div>
          </div>

          <nav className="space-y-1">
            {TENANT_NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-blue-600/20 text-blue-200 border border-blue-500/30"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-t border-slate-800 p-4">
          <div className="mb-3 px-2">
            <p className="text-xs font-medium text-slate-400">Signed in as</p>
            <p className="truncate text-sm font-semibold text-white">
              {user?.name || "Tenant"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full rounded-lg border border-slate-700 bg-slate-800/60 px-3.5 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
          >
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
