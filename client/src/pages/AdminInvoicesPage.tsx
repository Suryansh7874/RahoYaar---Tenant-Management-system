import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  adminApi,
  type AdminInvoice,
  type InvoiceStatus,
} from "../lib/api";
import { Badge, Button, Card, Table } from "../components/ui";

type InvoiceFilter = "ALL" | InvoiceStatus;

const STATUS_BADGE: Record<
  InvoiceStatus,
  "danger" | "warning" | "success"
> = {
  UNPAID: "danger",
  PARTIALLY_PAID: "warning",
  PAID: "success",
  OVERDUE: "danger",
};

export function AdminInvoicesPage() {
  const { token } = useAuth();
  const [invoices, setInvoices] = useState<AdminInvoice[]>([]);
  const [filter, setFilter] = useState<InvoiceFilter>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<AdminInvoice | null>(
    null
  );

  const fetchData = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const invoicesRes = await adminApi.getInvoices(token);
      setInvoices(invoicesRes.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load invoices."
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredInvoices = useMemo(() => {
    if (filter === "ALL") return invoices;
    return invoices.filter((inv) => inv.status === filter);
  }, [invoices, filter]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1739] dark:text-white">
          Rent &amp; Invoices
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Historical rent invoices and payment records (new monthly billing is
          managed through Monthly Bills)
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "ALL", label: "All" },
            { key: "UNPAID", label: "Unpaid" },
            { key: "PARTIALLY_PAID", label: "Partially Paid" },
            { key: "PAID", label: "Paid" },
            { key: "OVERDUE", label: "Overdue" },
          ] as Array<{ key: InvoiceFilter; label: string }>
        ).map((tab) => (
          <Button
            key={tab.key}
            type="button"
            size="sm"
            variant={filter === tab.key ? "primary" : "secondary"}
            onClick={() => setFilter(tab.key)}
          >
            {tab.label}
          </Button>
        ))}
      </div>

      {/* Invoices List */}
      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-sm text-slate-500">Loading invoices...</div>
        ) : filteredInvoices.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No invoices found for the selected filter.
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-200 md:hidden">
              {filteredInvoices.map((inv) => {
                const rent = Number(inv.rentAmount);
                const paid = Number(inv.amountPaid);
                const outstanding = Math.max(0, rent - paid);
                return (
                  <div key={inv.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#0B1739] dark:text-white">
                          {inv.tenancy.tenant.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          Room {inv.tenancy.room.roomNumber} • {inv.billingMonth}
                        </p>
                      </div>
                      <Badge tone={STATUS_BADGE[inv.status]}>{inv.status}</Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span>
                        Rent: ₹{rent} • Paid: ₹{paid}
                      </span>
                      <span className="font-bold text-[#0B1739] dark:text-white">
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
                    <th className="px-6 py-3">Tenant</th>
                    <th className="px-6 py-3">Room</th>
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
                  {filteredInvoices.map((inv) => {
                    const rent = Number(inv.rentAmount);
                    const paid = Number(inv.amountPaid);
                    const outstanding = Math.max(0, rent - paid);
                    return (
                      <tr key={inv.id} className="hover:bg-slate-50/70">
                        <td className="px-6 py-4 font-medium text-[#0B1739] dark:text-white">
                          {inv.tenancy.tenant.name}
                        </td>
                        <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                          Room {inv.tenancy.room.roomNumber}
                        </td>
                        <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                          {inv.billingMonth}
                        </td>
                        <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                          ₹{rent}
                        </td>
                        <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                          ₹{paid}
                        </td>
                        <td className="px-6 py-4 font-semibold text-[#0B1739] dark:text-white">
                          ₹{outstanding}
                        </td>
                        <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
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

      {/* Invoice Detail Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#0B1739] dark:text-white">
                  Invoice {selectedInvoice.billingMonth}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedInvoice.tenancy.tenant.name} • Room{" "}
                  {selectedInvoice.tenancy.room.roomNumber}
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

            <div className="border-t border-slate-200 pt-3">
              <h3 className="text-sm font-semibold text-[#0B1739] dark:text-white mb-2">
                Associated Payments ({selectedInvoice.payments.length})
              </h3>
              {selectedInvoice.payments.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No payments recorded for this invoice yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {selectedInvoice.payments.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/40 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#0B1739] dark:text-white">
                          ₹{p.amount} ({p.paymentMode})
                        </p>
                        <p className="text-slate-500">
                          {new Date(p.paymentDate).toLocaleDateString()}
                          {p.referenceNumber
                            ? ` • Ref: ${p.referenceNumber}`
                            : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
