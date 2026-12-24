import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  tenantApi,
  type TenantInvoiceItem,
  type TenantPaymentItem,
} from "../lib/api";

export function TenantDashboardPage() {
  const { token, user } = useAuth();
  const [tenantName, setTenantName] = useState(user?.name || "Tenant");
  const [invoices, setInvoices] = useState<TenantInvoiceItem[]>([]);
  const [currentBalance, setCurrentBalance] = useState<number>(0);
  const [payments, setPayments] = useState<TenantPaymentItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    Promise.all([
      tenantApi.getProfile(token),
      tenantApi.getInvoices(token),
      tenantApi.getLedger(token),
      tenantApi.getPayments(token),
      tenantApi.getNotifications(token),
    ])
      .then(([profileRes, invoicesRes, ledgerRes, paymentsRes, notifRes]) => {
        if (!cancelled) {
          setTenantName(profileRes.data.name || user?.name || "Tenant");
          setInvoices(invoicesRes.data);
          setCurrentBalance(ledgerRes.data.currentBalance);
          setPayments(paymentsRes.data);
          setUnreadCount(notifRes.data.unreadCount);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load tenant dashboard."
          );
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token, user?.name]);

  const latestInvoice = invoices[0] ?? null;
  const nextDueInvoice =
    invoices.find(
      (inv) =>
        inv.status === "UNPAID" ||
        inv.status === "PARTIALLY_PAID" ||
        inv.status === "OVERDUE"
    ) ?? latestInvoice;

  const assignedRoom =
    latestInvoice?.tenancy?.room?.roomNumber ??
    payments[0]?.tenancy?.room?.roomNumber ??
    null;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Welcome, {tenantName}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {assignedRoom
              ? `Assigned Room: Room ${assignedRoom}`
              : "Room assignment details will appear once an invoice or payment is recorded."}
          </p>
        </div>

        <Link
          to="/tenant/notifications"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Notifications
          <span className="inline-flex items-center rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-700">
            {unreadCount}
          </span>
        </Link>
      </div>

      {/* Quick Links */}
      <div className="flex flex-wrap gap-2.5">
        <Link
          to="/tenant/profile"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          My Profile
        </Link>
        <Link
          to="/tenant/documents"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Documents
        </Link>
        <Link
          to="/tenant/ledger"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Rent &amp; Ledger
        </Link>
        <Link
          to="/tenant/payments"
          className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500"
        >
          Submit Payment
        </Link>
        <Link
          to="/tenant/notifications"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Notifications ({unreadCount})
        </Link>
      </div>

      {isLoading && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      )}

      {!isLoading && error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {!isLoading && !error && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">Monthly Rent</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {nextDueInvoice ? `₹${nextDueInvoice.rentAmount}` : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Next Due Date
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {nextDueInvoice
                  ? new Date(nextDueInvoice.dueDate).toLocaleDateString()
                  : "—"}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Outstanding Balance
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                ₹{currentBalance}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-xs font-medium text-slate-500">
                Payment Status
              </p>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {currentBalance <= 0 ? "Up to Date" : "Due"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Latest Invoice */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Latest Invoice
                </h2>
                <Link
                  to="/tenant/ledger"
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-500"
                >
                  View all
                </Link>
              </div>
              {!latestInvoice ? (
                <p className="text-sm text-slate-500">
                  No invoices generated yet.
                </p>
              ) : (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Billing Month</span>
                    <span className="font-semibold text-slate-900">
                      {latestInvoice.billingMonth}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Rent Amount</span>
                    <span className="font-semibold text-slate-900">
                      ₹{latestInvoice.rentAmount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Paid</span>
                    <span className="font-semibold text-slate-900">
                      ₹{latestInvoice.amountPaid}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Status</span>
                    <span className="font-semibold text-slate-900">
                      {latestInvoice.status}
                    </span>
                  </div>
                </div>
              )}
            </section>

            {/* Recent Payment History */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-slate-900">
                  Recent Payment History
                </h2>
                <Link
                  to="/tenant/payments"
                  className="text-xs font-medium text-indigo-600 hover:text-indigo-500"
                >
                  Submit payment
                </Link>
              </div>
              {payments.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No payment requests submitted yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {payments.slice(0, 5).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          ₹{p.amount} ({p.paymentMode})
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(p.paymentDate).toLocaleDateString()}
                        </p>
                      </div>
                      <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {p.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
