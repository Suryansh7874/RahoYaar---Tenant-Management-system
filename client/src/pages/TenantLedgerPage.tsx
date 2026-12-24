import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  tenantApi,
  type InvoiceStatus,
  type TenantInvoiceItem,
  type TenantLedgerEntry,
} from "../lib/api";

const STATUS_BADGE: Record<InvoiceStatus, string> = {
  UNPAID: "border-rose-200 bg-rose-50 text-rose-700",
  PARTIALLY_PAID: "border-amber-200 bg-amber-50 text-amber-700",
  PAID: "border-emerald-200 bg-emerald-50 text-emerald-700",
  OVERDUE: "border-red-300 bg-red-100 text-red-800",
};

export function TenantLedgerPage() {
  const { token } = useAuth();
  const [invoices, setInvoices] = useState<TenantInvoiceItem[]>([]);
  const [entries, setEntries] = useState<TenantLedgerEntry[]>([]);
  const [currentBalance, setCurrentBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] =
    useState<TenantInvoiceItem | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    Promise.all([tenantApi.getInvoices(token), tenantApi.getLedger(token)])
      .then(([invRes, ledgerRes]) => {
        if (!cancelled) {
          setInvoices(invRes.data);
          setEntries(ledgerRes.data.entries);
          setCurrentBalance(ledgerRes.data.currentBalance);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load rent and ledger."
          );
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const allPayments = invoices.flatMap((inv) =>
    (inv.payments ?? []).map((p) => ({
      ...p,
      billingMonth: inv.billingMonth,
    }))
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Rent &amp; Ledger
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            View your rent invoices, payment history, and account ledger
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm">
          <span className="text-xs text-slate-500">Current Balance: </span>
          <span className="text-base font-bold text-slate-900">
            ₹{currentBalance}
          </span>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Loading rent and ledger...
        </div>
      ) : (
        <>
          {/* Rent Invoices */}
          <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Rent Invoices
              </h2>
            </div>
            {invoices.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No rent invoices found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Month</th>
                      <th className="px-6 py-3">Rent</th>
                      <th className="px-6 py-3">Paid</th>
                      <th className="px-6 py-3">Outstanding</th>
                      <th className="px-6 py-3">Due Date</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {invoices.map((inv) => {
                      const rent = Number(inv.rentAmount);
                      const paid = Number(inv.amountPaid);
                      const outstanding = Math.max(0, rent - paid);
                      return (
                        <tr key={inv.id} className="hover:bg-slate-50/70">
                          <td className="px-6 py-4 font-semibold text-slate-900">
                            {inv.billingMonth}
                          </td>
                          <td className="px-6 py-4 text-slate-700">₹{rent}</td>
                          <td className="px-6 py-4 text-slate-700">₹{paid}</td>
                          <td className="px-6 py-4 font-semibold text-slate-900">
                            ₹{outstanding}
                          </td>
                          <td className="px-6 py-4 text-slate-700">
                            {new Date(inv.dueDate).toLocaleDateString()}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                STATUS_BADGE[inv.status]
                              }`}
                            >
                              {inv.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              type="button"
                              onClick={() => setSelectedInvoice(inv)}
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Payment History */}
          <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Approved Payment History
              </h2>
            </div>
            {allPayments.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No approved payments recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Date</th>
                      <th className="px-6 py-3">Month</th>
                      <th className="px-6 py-3">Amount</th>
                      <th className="px-6 py-3">Mode</th>
                      <th className="px-6 py-3">Reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {allPayments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-6 py-4 text-slate-700">
                          {new Date(p.paymentDate).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-slate-700">
                          {p.billingMonth}
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-900">
                          ₹{p.amount}
                        </td>
                        <td className="px-6 py-4 text-slate-700">
                          {p.paymentMode}
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-slate-600">
                          {p.referenceNumber || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Ledger Entries */}
          <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">
                Account Ledger
              </h2>
            </div>
            {entries.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No ledger entries yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Date</th>
                      <th className="px-6 py-3">Description</th>
                      <th className="px-6 py-3">Debit</th>
                      <th className="px-6 py-3">Credit</th>
                      <th className="px-6 py-3">Running Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {entries.map((entry) => (
                      <tr key={entry.id}>
                        <td className="px-6 py-4 text-slate-700">
                          {new Date(entry.entryDate).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-slate-900">
                          {entry.description}
                        </td>
                        <td className="px-6 py-4 text-rose-700">
                          {entry.debit > 0 ? `₹${entry.debit}` : "—"}
                        </td>
                        <td className="px-6 py-4 text-emerald-700">
                          {entry.credit > 0 ? `₹${entry.credit}` : "—"}
                        </td>
                        <td className="px-6 py-4 font-semibold text-slate-900">
                          ₹{entry.runningBalance}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* Invoice Details Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Invoice {selectedInvoice.billingMonth}
                </h2>
                <p className="text-xs text-slate-500">
                  Room {selectedInvoice.tenancy.room.roomNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInvoice(null)}
                className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <p>
                Rent: <span className="font-semibold">₹{selectedInvoice.rentAmount}</span>
              </p>
              <p>
                Paid: <span className="font-semibold">₹{selectedInvoice.amountPaid}</span>
              </p>
              <p>
                Due Date:{" "}
                <span className="font-semibold">
                  {new Date(selectedInvoice.dueDate).toLocaleDateString()}
                </span>
              </p>
              <p>
                Status: <span className="font-semibold">{selectedInvoice.status}</span>
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
