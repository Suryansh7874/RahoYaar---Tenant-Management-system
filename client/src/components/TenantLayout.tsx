import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const TENANT_NAV_ITEMS = [
  { label: "Dashboard", to: "/tenant", end: true },
  { label: "My Profile", to: "/tenant/profile", end: false },
  { label: "Documents", to: "/tenant/documents", end: false },
  { label: "Rent & Ledger", to: "/tenant/ledger", end: false },
  { label: "Submit Payment", to: "/tenant/payments", end: false },
  { label: "Notifications", to: "/tenant/notifications", end: false },
];

export function TenantLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        <span className="text-lg font-bold text-indigo-600">RahoYaar</span>
        <button
          type="button"
          onClick={() => setSidebarOpen((prev) => !prev)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {sidebarOpen ? "Close" : "Menu"}
        </button>
      </header>

      <aside
        className={`${
          sidebarOpen ? "block" : "hidden"
        } md:flex md:w-64 md:flex-col md:justify-between border-r border-slate-200 bg-white`}
      >
        <div className="p-6">
          <div className="hidden md:block mb-8">
            <span className="text-xl font-bold tracking-tight text-indigo-600">
              RahoYaar
            </span>
            <p className="mt-1 text-xs font-medium text-slate-500">
              Tenant Portal
            </p>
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
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="border-t border-slate-200 p-4">
          <div className="mb-3 px-2">
            <p className="text-xs font-medium text-slate-500">Signed in as</p>
            <p className="truncate text-sm font-semibold text-slate-900">
              {user?.name || "Tenant"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Logout
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>
    </div>
  );
}
