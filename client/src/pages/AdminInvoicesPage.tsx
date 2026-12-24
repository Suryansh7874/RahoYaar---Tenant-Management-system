import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import {
  adminApi,
  type AdminInvoice,
  type AdminTenant,
  type InvoiceStatus,
} from "../lib/api";

type InvoiceFilter = "ALL" | InvoiceStatus;

const STATUS_BADGE: Record<InvoiceStatus, string> = {
  UNPAID: "border-rose-200 bg-rose-50 text-rose-700",
  PARTIALLY_PAID: "border-amber-200 bg-amber-50 text-amber-700",
  PAID: "border-emerald-200 bg-emerald-50 text-emerald-700",
  OVERDUE: "border-red-300 bg-red-100 text-red-800",
};

export function AdminInvoicesPage() {
  const { token } = useAuth();
  const [invoices, setInvoices] = useState<AdminInvoice[]>([]);
  const [activeTenants, setActiveTenants] = useState<AdminTenant[]>([]);
  const [filter, setFilter] = useState<InvoiceFilter>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Generate invoice form
  const [tenancyId, setTenancyId] = useState("");
  const [billingMonth, setBillingMonth] = useState(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [isGenerating, setIsGenerating] = useState(false);

  // Detail modal
  const [selectedInvoice, setSelectedInvoice] = useState<AdminInvoice | null>(
    null
  );

  const fetchData = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const [invoicesRes, tenantsRes] = await Promise.all([
        adminApi.getInvoices(token),
        adminApi.getTenants(token, "ACTIVE"),
      ]);
      setInvoices(invoicesRes.data);
      setActiveTenants(tenantsRes.data);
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

  const activeTenancyOptions = useMemo(() => {
    return activeTenants.flatMap((tenant) =>
      tenant.tenancies
        .filter((t) => t.status === "ACTIVE")
        .map((t) => ({
          tenancyId: t.id,
          label: `${tenant.name} — Room ${t.room.roomNumber} (₹${t.monthlyRent}/mo)`,
        }))
    );
  }, [activeTenants]);

  const filteredInvoices = useMemo(() => {
    if (filter === "ALL") return invoices;
    return invoices.filter((inv) => inv.status === filter);
  }, [invoices, filter]);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSuccessMessage(null);

    if (!tenancyId || !/^\d{4}-(0[1-9]|1[0-2])$/.test(billingMonth)) {
      setError("Select an active tenancy and enter a valid YYYY-MM month.");
      return;
    }

    setIsGenerating(true);
    try {
      const res = await adminApi.generateInvoice(token, {
        tenancyId,
        billingMonth,
      });
      setSuccessMessage(res.message);
      setTenancyId("");
      await fetchData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate invoice."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Rent &amp; Invoices
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Generate monthly rent invoices and track payment status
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

      {successMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {successMessage}
        </div>
      )}

      {/* Generate Invoice Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900 mb-4">
          Generate Invoice
        </h2>
        <form
          onSubmit={handleGenerate}
          className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end"
          noValidate
        >
          <div>
            <label
              htmlFor="tenancyId"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Active Tenancy
            </label>
            <select
              id="tenancyId"
              value={tenancyId}
              onChange={(e) => setTenancyId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900"
              disabled={isGenerating}
              required
            >
              <option value="">Select tenant &amp; room</option>
              {activeTenancyOptions.map((opt) => (
                <option key={opt.tenancyId} value={opt.tenancyId}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="billingMonth"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Billing Month (YYYY-MM)
            </label>
            <input
              id="billingMonth"
              type="month"
              value={billingMonth}
              onChange={(e) => setBillingMonth(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900"
              disabled={isGenerating}
              required
            />
          </div>

          <div>
            <button
              type="submit"
              disabled={isGenerating}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
            >
              {isGenerating ? "Generating..." : "Generate Invoice"}
            </button>
          </div>
        </form>
      </section>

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
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filter === tab.key
                ? "bg-indigo-600 text-white"
                : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Invoices Table */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-sm text-slate-500">Loading invoices...</div>
        ) : filteredInvoices.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No invoices found for the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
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
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {inv.tenancy.tenant.name}
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        Room {inv.tenancy.room.roomNumber}
                      </td>
                      <td className="px-6 py-4 text-slate-700">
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

      {/* Invoice Detail Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Invoice {selectedInvoice.billingMonth}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedInvoice.tenancy.tenant.name} • Room{" "}
                  {selectedInvoice.tenancy.room.roomNumber}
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

            <div className="border-t border-slate-200 pt-3">
              <h3 className="text-sm font-semibold text-slate-900 mb-2">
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
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          ₹{p.amount} ({p.paymentMode})
                        </p>
                        <p className="text-slate-500">
                          {new Date(p.paymentDate).toLocaleDateString()}
                          {p.referenceNumber ? ` • Ref: ${p.referenceNumber}` : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
