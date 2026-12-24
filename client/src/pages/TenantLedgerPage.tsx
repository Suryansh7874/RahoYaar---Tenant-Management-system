import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  tenantApi,
  type InvoiceStatus,
  type TenantInvoiceItem,
  type TenantLedgerEntry,
} from "../lib/api";
import { Badge, Button, Card, Table } from "../components/ui";

const STATUS_BADGE: Record<InvoiceStatus, "danger" | "warning" | "success"> =
  {
    UNPAID: "danger",
    PARTIALLY_PAID: "warning",
    PAID: "success",
    OVERDUE: "danger",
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
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0B1739]">
            Rent &amp; Ledger
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            View your rent invoices, payment history, and account ledger
          </p>
        </div>
        <Card className="px-4 py-2.5">
          <span className="text-xs text-slate-500">Current Balance: </span>
          <span className="text-base font-bold text-[#0B1739]">
            ₹{currentBalance}
          </span>
        </Card>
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
        <Card className="p-6 text-sm text-slate-500">
          Loading rent and ledger...
        </Card>
      ) : (
        <>
          {/* Rent Invoices */}
          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-[#0B1739]">
                Rent Invoices
              </h2>
            </div>
            {invoices.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No rent invoices found.
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-200 md:hidden">
                  {invoices.map((inv) => {
                    const rent = Number(inv.rentAmount);
                    const paid = Number(inv.amountPaid);
                    const outstanding = Math.max(0, rent - paid);
                    return (
                      <div key={inv.id} className="p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#0B1739]">
                            {inv.billingMonth}
                          </span>
                          <Badge tone={STATUS_BADGE[inv.status]}>
                            {inv.status}
                          </Badge>
                        </div>
                        <div className="flex justify-between text-xs text-slate-600">
                          <span>
                            Rent: ₹{rent} • Paid: ₹{paid}
                          </span>
                          <span className="font-bold text-[#0B1739]">
                            Due: ₹{outstanding}
                          </span>
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-xs text-slate-500">
                            Due {new Date(inv.dueDate).toLocaleDateString()}
                          </span>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setSelectedInvoice(inv)}
                          >
                            View
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="hidden md:block">
                  <Table>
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
                            <td className="px-6 py-4 font-semibold text-[#0B1739]">
                              {inv.billingMonth}
                            </td>
                            <td className="px-6 py-4 text-slate-700">
                              ₹{rent}
                            </td>
                            <td className="px-6 py-4 text-slate-700">
                              ₹{paid}
                            </td>
                            <td className="px-6 py-4 font-semibold text-[#0B1739]">
                              ₹{outstanding}
                            </td>
                            <td className="px-6 py-4 text-slate-700">
                              {new Date(inv.dueDate).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4">
                              <Badge tone={STATUS_BADGE[inv.status]}>
                                {inv.status}
                              </Badge>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => setSelectedInvoice(inv)}
                              >
                                View
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </div>
              </>
            )}
          </Card>

          {/* Payment History */}
          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-[#0B1739]">
                Approved Payment History
              </h2>
            </div>
            {allPayments.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No approved payments recorded yet.
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-200 md:hidden">
                  {allPayments.map((p) => (
                    <div key={p.id} className="p-4 flex justify-between text-xs">
                      <div>
                        <p className="font-semibold text-[#0B1739] text-sm">
                          ₹{p.amount} ({p.paymentMode})
                        </p>
                        <p className="text-slate-500">
                          {new Date(p.paymentDate).toLocaleDateString()} •{" "}
                          {p.billingMonth}
                        </p>
                      </div>
                      <span className="font-mono text-slate-500">
                        {p.referenceNumber || "—"}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="hidden md:block">
                  <Table>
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
                          <td className="px-6 py-4 font-semibold text-[#0B1739]">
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
                  </Table>
                </div>
              </>
            )}
          </Card>

          {/* Ledger Entries */}
          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-[#0B1739]">
                Account Ledger
              </h2>
            </div>
            {entries.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No ledger entries yet.
              </div>
            ) : (
              <>
                <div className="divide-y divide-slate-200 md:hidden">
                  {entries.map((entry) => (
                    <div key={entry.id} className="p-4 space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="font-semibold text-[#0B1739] text-sm">
                          {entry.description}
                        </span>
                        <span className="font-bold text-[#0B1739]">
                          Bal: ₹{entry.runningBalance}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>
                          {new Date(entry.entryDate).toLocaleDateString()}
                        </span>
                        <span>
                          {entry.debit > 0 ? `+₹${entry.debit}` : ""}
                          {entry.credit > 0 ? `-₹${entry.credit}` : ""}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden md:block">
                  <Table>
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
                          <td className="px-6 py-4 text-[#0B1739]">
                            {entry.description}
                          </td>
                          <td className="px-6 py-4 text-rose-700">
                            {entry.debit > 0 ? `₹${entry.debit}` : "—"}
                          </td>
                          <td className="px-6 py-4 text-emerald-700">
                            {entry.credit > 0 ? `₹${entry.credit}` : "—"}
                          </td>
                          <td className="px-6 py-4 font-semibold text-[#0B1739]">
                            ₹{entry.runningBalance}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </div>
              </>
            )}
          </Card>
        </>
      )}

      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#0B1739]">
                  Invoice {selectedInvoice.billingMonth}
                </h2>
                <p className="text-xs text-slate-500">
                  Room {selectedInvoice.tenancy.room.roomNumber}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setSelectedInvoice(null)}
              >
                Close
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <p>
                Rent:{" "}
                <span className="font-semibold">
                  ₹{selectedInvoice.rentAmount}
                </span>
              </p>
              <p>
                Paid:{" "}
                <span className="font-semibold">
                  ₹{selectedInvoice.amountPaid}
                </span>
              </p>
              <p>
                Due Date:{" "}
                <span className="font-semibold">
                  {new Date(selectedInvoice.dueDate).toLocaleDateString()}
                </span>
              </p>
              <p>
                Status:{" "}
                <span className="font-semibold">{selectedInvoice.status}</span>
              </p>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
