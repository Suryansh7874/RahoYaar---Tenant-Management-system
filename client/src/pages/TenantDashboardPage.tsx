import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  communityApi,
  tenantApi,
  type MonthlyBillItem,
  type NotificationItem,
  type TenantNoticeItem,
  type TenantPaymentItem,
} from "../lib/api";
import { Badge, Card } from "../components/ui";

export function TenantDashboardPage() {
  const { token, user } = useAuth();
  const [tenantName, setTenantName] = useState(user?.name || "Tenant");
  const [monthlyBill, setMonthlyBill] = useState<MonthlyBillItem | null>(null);
  const [assignedRoom, setAssignedRoom] = useState<string | null>(null);
  const [fixedRent, setFixedRent] = useState<number | null>(null);
  const [currentBalance, setCurrentBalance] = useState<number>(0);
  const [payments, setPayments] = useState<TenantPaymentItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [notices, setNotices] = useState<TenantNoticeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    Promise.all([
      tenantApi.getProfile(token),
      tenantApi.getBillingSummary(token),
      tenantApi.getLedger(token),
      tenantApi.getPayments(token),
      tenantApi.getNotifications(token),
      communityApi.listNotices<TenantNoticeItem[]>(token),
    ])
      .then(
        ([
          profileRes,
          billingRes,
          ledgerRes,
          paymentsRes,
          notifRes,
          noticesRes,
        ]) => {
          if (!cancelled) {
            setTenantName(profileRes.data.name || user?.name || "Tenant");
            setMonthlyBill(billingRes.data.monthlyBill);
            setAssignedRoom(
              billingRes.data.tenancy?.room.roomNumber ??
                paymentsRes.data[0]?.tenancy?.room?.roomNumber ??
                null
            );
            setFixedRent(
              billingRes.data.tenancy
                ? Number(billingRes.data.tenancy.monthlyRent)
                : null
            );
            setCurrentBalance(ledgerRes.data.currentBalance);
            setPayments(paymentsRes.data);
            setUnreadCount(notifRes.data.unreadCount);
            setNotifications(notifRes.data.notifications);
            setNotices(noticesRes.data);
            setIsLoading(false);
          }
        }
      )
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

  const outstanding = monthlyBill
    ? Math.max(
        0,
        Number(monthlyBill.totalAmount) - Number(monthlyBill.amountPaid)
      )
    : currentBalance;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0B1739] dark:text-white">
            Welcome, {tenantName}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {assignedRoom
              ? `Assigned Room: Room ${assignedRoom}`
              : "Room assignment details will appear once an active tenancy is assigned."}
          </p>
        </div>

        <Link
          to="/tenant/notifications"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          Notifications
          <Badge tone="info">{unreadCount}</Badge>
        </Link>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <Link
          to="/tenant/profile"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          My Profile
        </Link>
        <Link
          to="/tenant/documents"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          Documents
        </Link>
        <Link
          to="/tenant/ledger"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
        >
          Rent &amp; Ledger
        </Link>
        <Link
          to="/tenant/payments"
          className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
        >
          Submit Payment
        </Link>
        <Link
          to="/tenant/community"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-colors"
        >
          Community
        </Link>
        <Link
          to="/tenant/help"
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-colors"
        >
          Help Centre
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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">
                  Monthly Rent
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-sm">
                  🏠
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0B1739] dark:text-white">
                {fixedRent !== null ? `₹${fixedRent}` : "—"}
              </p>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">
                  Next Due Date
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-sm">
                  📅
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0B1739] dark:text-white">
                {monthlyBill
                  ? new Date(monthlyBill.dueDate).toLocaleDateString()
                  : "—"}
              </p>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">
                  Outstanding Balance
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-sm">
                  💳
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0B1739] dark:text-white">
                ₹{outstanding}
              </p>
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-500">
                  Payment Status
                </p>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-sm">
                  ✅
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#0B1739] dark:text-white">
                {outstanding <= 0 ? "Up to Date" : "Due"}
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">
                  Current Monthly Bill
                </h2>
                <Link
                  to="/tenant/payments"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-500"
                >
                  Pay now →
                </Link>
              </div>
              {!monthlyBill ? (
                <p className="text-sm text-slate-500">
                  No monthly bill submitted for this month yet.
                </p>
              ) : (
                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Billing Month</span>
                    <span className="font-semibold text-[#0B1739] dark:text-white">
                      {monthlyBill.billingMonth}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total Payable</span>
                    <span className="font-semibold text-[#0B1739] dark:text-white">
                      ₹{monthlyBill.totalAmount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Paid</span>
                    <span className="font-semibold text-[#0B1739] dark:text-white">
                      ₹{monthlyBill.amountPaid}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">Status</span>
                    <Badge
                      tone={
                        monthlyBill.status === "PAID"
                          ? "success"
                          : monthlyBill.status === "PARTIALLY_PAID"
                          ? "warning"
                          : "danger"
                      }
                    >
                      {monthlyBill.status}
                    </Badge>
                  </div>
                </div>
              )}
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">
                  Recent Payment History
                </h2>
                <Link
                  to="/tenant/payments"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-500"
                >
                  Submit payment →
                </Link>
              </div>
              {payments.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No payment requests submitted yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {payments.slice(0, 5).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40 px-3.5 py-2.5 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[#0B1739] dark:text-white">
                          ₹{p.amount} ({p.paymentMode})
                        </p>
                        <p className="text-xs text-slate-500">
                          {new Date(p.paymentDate).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge
                        tone={
                          p.status === "APPROVED"
                            ? "success"
                            : p.status === "REJECTED"
                            ? "danger"
                            : "warning"
                        }
                      >
                        {p.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">
                  Public Notices (
                  {notices.filter((n) => !n.acknowledgedByMe).length}{" "}
                  unacknowledged)
                </h2>
                <Link
                  to="/tenant/community"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-500"
                >
                  Open Community →
                </Link>
              </div>
              {notices.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No active public notices.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {notices.slice(0, 3).map((n) => (
                    <div
                      key={n.id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40 px-3.5 py-2.5 text-sm"
                    >
                      <span className="font-medium text-[#0B1739] dark:text-white truncate pr-2">
                        {n.title}
                      </span>
                      <Badge tone={n.acknowledgedByMe ? "success" : "warning"}>
                        {n.acknowledgedByMe ? "Acknowledged" : "Action Needed"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">
                  Recent Notifications
                </h2>
                <Link
                  to="/tenant/notifications"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-500"
                >
                  View all →
                </Link>
              </div>
              {notifications.length === 0 ? (
                <p className="text-sm text-slate-500">No notifications yet.</p>
              ) : (
                <div className="space-y-2.5">
                  {notifications.slice(0, 3).map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/40 px-3.5 py-2.5 text-sm"
                    >
                      <p className="font-semibold text-[#0B1739] dark:text-white">
                        {n.title}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {n.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
