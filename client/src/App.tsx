import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginPage } from "./pages/LoginPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { LandingPage } from "./pages/LandingPage";
import { AdminLayout } from "./components/AdminLayout";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { AdminRoomsPage } from "./pages/AdminRoomsPage";
import { AdminTenantsPage } from "./pages/AdminTenantsPage";
import { AdminInvoicesPage } from "./pages/AdminInvoicesPage";
import { AdminPaymentsPage } from "./pages/AdminPaymentsPage";
import { AdminNotificationsPage } from "./pages/AdminNotificationsPage";
import { AdminSettingsPage } from "./pages/AdminSettingsPage";

function RoleHomePlaceholder({ title }: { title: string }) {
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm border border-slate-200 text-center">
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
        <p className="mt-2 text-sm text-slate-600">
          Signed in as {user?.name} ({user?.role})
        </p>
        <button
          onClick={logout}
          className="mt-6 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="rooms" element={<AdminRoomsPage />} />
              <Route path="tenants" element={<AdminTenantsPage />} />
              <Route path="invoices" element={<AdminInvoicesPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route
                path="notifications"
                element={<AdminNotificationsPage />}
              />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["TENANT"]} />}>
            <Route
              path="/tenant"
              element={<RoleHomePlaceholder title="Tenant Portal" />}
            />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
