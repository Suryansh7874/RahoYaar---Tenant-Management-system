import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import {
  tenantApi,
  type PaymentRequestStatus,
  type TenantPaymentItem,
} from "../lib/api";
import { Badge, Button, Card, Input, Select, Table } from "../components/ui";

const STATUS_BADGE: Record<
  PaymentRequestStatus,
  "warning" | "success" | "danger"
> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
};

type PaymentMode = "UPI" | "CASH" | "BANK_TRANSFER" | "OTHER";

export function TenantPaymentsPage() {
  const { token } = useAuth();
  const [payments, setPayments] = useState<TenantPaymentItem[]>([]);
  const [activeTenancyId, setActiveTenancyId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [amount, setAmount] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("UPI");
  const [utrNumber, setUtrNumber] = useState("");
  const [remarks, setRemarks] = useState("");

  const paymentInstructions =
    localStorage.getItem("rahoyaar_payment_instructions") ||
    "Pay via UPI/Bank Transfer and submit your UTR/reference number below for admin verification.";

  const fetchData = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const [paymentsRes, invoicesRes] = await Promise.all([
        tenantApi.getPayments(token),
        tenantApi.getInvoices(token),
      ]);
      setPayments(paymentsRes.data);
      const activeInv = invoicesRes.data.find(
        (inv) => inv.tenancy.status === "ACTIVE"
      );
      if (activeInv) {
        setActiveTenancyId(activeInv.tenancyId);
      } else if (paymentsRes.data[0]?.tenancyId) {
        setActiveTenancyId(paymentsRes.data[0].tenancyId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load payments.");
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || isSubmitting) return;
    setError(null);
    setSuccessMessage(null);

    if (!activeTenancyId) {
      setError("No active tenancy found for payment submission.");
      return;
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Amount must be a positive number.");
      return;
    }

    if (!paymentDate) {
      setError("Payment date is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await tenantApi.submitPayment(token, {
        tenancyId: activeTenancyId,
        amount: parsedAmount,
        paymentDate,
        paymentMode,
        utrNumber: utrNumber.trim() || undefined,
        remarks: remarks.trim() || undefined,
      });
      setSuccessMessage(res.message);
      setAmount("");
      setUtrNumber("");
      setRemarks("");
      await fetchData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit payment."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1739]">
          Submit Payment
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Submit your rent payment details and track approval status
        </p>
      </div>

      <Card className="border-blue-200 bg-blue-50/50 p-4 text-sm text-[#0B1739]">
        <p className="font-semibold">Payment Instructions</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-700">
          {paymentInstructions}
        </p>
      </Card>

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

      <Card className="p-6">
        <h2 className="text-base font-semibold text-[#0B1739] mb-4">
          New Payment Request
        </h2>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          noValidate
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Amount (₹) *
            </label>
            <Input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 6000"
              disabled={isSubmitting}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Payment Date *
            </label>
            <Input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Payment Mode *
            </label>
            <Select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
              disabled={isSubmitting}
            >
              <option value="UPI">UPI</option>
              <option value="CASH">CASH</option>
              <option value="BANK_TRANSFER">BANK_TRANSFER</option>
              <option value="OTHER">OTHER</option>
            </Select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              UTR / Reference Number
            </label>
            <Input
              type="text"
              value={utrNumber}
              onChange={(e) => setUtrNumber(e.target.value)}
              placeholder="Optional for cash"
              disabled={isSubmitting}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Remarks (optional)
            </label>
            <Input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Rent for March"
              disabled={isSubmitting}
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Submit Payment"}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-[#0B1739]">
            Payment Request History
          </h2>
        </div>

        {isLoading ? (
          <div className="p-6 text-sm text-slate-500">
            Loading payment requests...
          </div>
        ) : payments.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No payment requests submitted yet.
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-200 md:hidden">
              {payments.map((p) => (
                <div key={p.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#0B1739]">
                      ₹{p.amount} ({p.paymentMode})
                    </span>
                    <Badge tone={STATUS_BADGE[p.status]}>{p.status}</Badge>
                  </div>
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>{new Date(p.paymentDate).toLocaleDateString()}</span>
                    <span className="font-mono">{p.utrNumber || "—"}</span>
                  </div>
                  {p.rejectionReason && (
                    <p className="text-xs text-rose-700">
                      Reason: {p.rejectionReason}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="hidden md:block">
              <Table>
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3">Mode</th>
                    <th className="px-6 py-3">UTR</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Rejection Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-6 py-4 text-slate-700">
                        {new Date(p.paymentDate).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 font-semibold text-[#0B1739]">
                        ₹{p.amount}
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        {p.paymentMode}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-600">
                        {p.utrNumber || "—"}
                      </td>
                      <td className="px-6 py-4">
                        <Badge tone={STATUS_BADGE[p.status]}>{p.status}</Badge>
                      </td>
                      <td className="px-6 py-4 text-xs text-rose-700">
                        {p.rejectionReason || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
