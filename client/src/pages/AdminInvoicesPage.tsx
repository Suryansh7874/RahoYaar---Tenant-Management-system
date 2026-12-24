import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import { useAuth } from "../context/AuthContext";
import {
  adminApi,
  type AdminInvoice,
  type AdminTenant,
  type InvoiceStatus,
} from "../lib/api";
import { Badge, Button, Card, Input, Select, Table } from "../components/ui";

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
  const [activeTenants, setActiveTenants] = useState<AdminTenant[]>([]);
  const [filter, setFilter] = useState<InvoiceFilter>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [tenancyId, setTenancyId] = useState("");
  const [billingMonth, setBillingMonth] = useState(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [isGenerating, setIsGenerating] = useState(false);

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
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1739]">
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
      <Card className="p-6">
        <h2 className="text-base font-semibold text-[#0B1739] mb-4">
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
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Active Tenancy
            </label>
            <Select
              id="tenancyId"
              value={tenancyId}
              onChange={(e) => setTenancyId(e.target.value)}
              disabled={isGenerating}
              required
            >
              <option value="">Select tenant &amp; room</option>
              {activeTenancyOptions.map((opt) => (
                <option key={opt.tenancyId} value={opt.tenancyId}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label
              htmlFor="billingMonth"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Billing Month (YYYY-MM)
            </label>
            <Input
              id="billingMonth"
              type="month"
              value={billingMonth}
              onChange={(e) => setBillingMonth(e.target.value)}
              disabled={isGenerating}
              required
            />
          </div>

          <div>
            <Button type="submit" disabled={isGenerating} className="w-full">
              {isGenerating ? "Generating..." : "Generate Invoice"}
            </Button>
          </div>
        </form>
      </Card>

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
            {/* Mobile Cards */}
            <div className="divide-y divide-slate-200 md:hidden">
              {filteredInvoices.map((inv) => {
                const rent = Number(inv.rentAmount);
                const paid = Number(inv.amountPaid);
                const outstanding = Math.max(0, rent - paid);
                return (
                  <div key={inv.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#0B1739]">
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

            {/* Desktop Table */}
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
                        <td className="px-6 py-4 font-medium text-[#0B1739]">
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

      {/* Invoice Detail Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#0B1739]">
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
              <h3 className="text-sm font-semibold text-[#0B1739] mb-2">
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
                        <p className="font-semibold text-[#0B1739]">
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
