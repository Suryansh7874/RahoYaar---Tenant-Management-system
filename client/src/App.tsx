import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginPage } from "./pages/LoginPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { LandingPage } from "./pages/LandingPage";
import { AdminLayout } from "./components/AdminLayout";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";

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

function AdminSectionPlaceholder({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-600">
        This section will be implemented in a future update.
      </p>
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
              <Route
                path="rooms"
                element={<AdminSectionPlaceholder title="Rooms Management" />}
              />
              <Route
                path="tenants"
                element={<AdminSectionPlaceholder title="Tenants Management" />}
              />
              <Route
                path="invoices"
                element={<AdminSectionPlaceholder title="Rent & Invoices" />}
              />
              <Route
                path="payments"
                element={<AdminSectionPlaceholder title="Payments" />}
              />
              <Route
                path="notifications"
                element={<AdminSectionPlaceholder title="Notifications" />}
              />
              <Route
                path="settings"
                element={<AdminSectionPlaceholder title="Settings" />}
              />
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
