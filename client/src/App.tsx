
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginPage } from "./pages/LoginPage";
import { ForgotPasswordPage } from "./pages/ForgotPasswordPage";
import { ResetPasswordPage } from "./pages/ResetPasswordPage";
import { LandingPage } from "./pages/LandingPage";
import { AdminLayout } from "./components/AdminLayout";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { AdminRoomsPage } from "./pages/AdminRoomsPage";
import { AdminTenantsPage } from "./pages/AdminTenantsPage";
import { AdminPaymentsPage } from "./pages/AdminPaymentsPage";
import { AdminNotificationsPage } from "./pages/AdminNotificationsPage";
import { AdminSettingsPage } from "./pages/AdminSettingsPage";
import { TenantLayout } from "./components/TenantLayout";
import { TenantDashboardPage } from "./pages/TenantDashboardPage";
import { TenantProfilePage } from "./pages/TenantProfilePage";
import { TenantDocumentsPage } from "./pages/TenantDocumentsPage";
import { TenantLedgerPage } from "./pages/TenantLedgerPage";
import { TenantPaymentsPage } from "./pages/TenantPaymentsPage";
import { TenantNotificationsPage } from "./pages/TenantNotificationsPage";
import { HelpCentrePage } from "./pages/HelpCentrePage";
import { CommunityPage } from "./pages/CommunityPage";
import { PrivacyPolicy } from "./pages/PrivacyPolicy";

export function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="rooms" element={<AdminRoomsPage />} />
                <Route path="tenants" element={<AdminTenantsPage />} />
                <Route path="payments" element={<AdminPaymentsPage />} />
                <Route
                  path="notifications"
                  element={<AdminNotificationsPage />}
                />
                <Route path="settings" element={<AdminSettingsPage />} />
                <Route path="help" element={<HelpCentrePage role="ADMIN" />} />
                <Route
                  path="community"
                  element={<CommunityPage role="ADMIN" />}
                />
              </Route>
            </Route>

            <Route element={<ProtectedRoute allowedRoles={["TENANT"]} />}>
              <Route path="/tenant" element={<TenantLayout />}>
                <Route index element={<TenantDashboardPage />} />
                <Route path="profile" element={<TenantProfilePage />} />
                <Route path="documents" element={<TenantDocumentsPage />} />
                <Route path="ledger" element={<TenantLedgerPage />} />
                <Route path="payments" element={<TenantPaymentsPage />} />
                <Route
                  path="notifications"
                  element={<TenantNotificationsPage />}
                />
                <Route path="help" element={<HelpCentrePage role="TENANT" />} />
                <Route
                  path="community"
                  element={<CommunityPage role="TENANT" />}
                />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
