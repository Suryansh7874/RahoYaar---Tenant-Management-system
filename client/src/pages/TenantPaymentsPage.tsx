import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import {
  tenantApi,
  type PaymentRequestStatus,
  type TenantPaymentItem,
} from "../lib/api";

const STATUS_BADGE: Record<PaymentRequestStatus, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
  APPROVED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  REJECTED: "border-rose-200 bg-rose-50 text-rose-700",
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
      setError(
        err instanceof Error ? err.message : "Failed to load payments."
      );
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
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Submit Payment
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Submit your rent payment details and track approval status
        </p>
      </div>

      {/* Payment Instructions */}
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 text-sm text-indigo-900">
        <p className="font-semibold">Payment Instructions</p>
        <p className="mt-1 text-xs leading-relaxed">{paymentInstructions}</p>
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

      {/* Submission Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900 mb-4">
          New Payment Request
        </h2>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          noValidate
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Amount (₹) *
            </label>
            <input
              type="number"
              min="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 6000"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              disabled={isSubmitting}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Payment Date *
            </label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              disabled={isSubmitting}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Payment Mode *
            </label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              disabled={isSubmitting}
            >
              <option value="UPI">UPI</option>
              <option value="CASH">CASH</option>
              <option value="BANK_TRANSFER">BANK_TRANSFER</option>
              <option value="OTHER">OTHER</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              UTR / Reference Number
            </label>
            <input
              type="text"
              value={utrNumber}
              onChange={(e) => setUtrNumber(e.target.value)}
              placeholder="Optional for cash"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              disabled={isSubmitting}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Remarks (optional)
            </label>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Rent for March"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              disabled={isSubmitting}
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-60"
            >
              {isSubmitting ? "Submitting..." : "Submit Payment"}
            </button>
          </div>
        </form>
      </section>

      {/* Payment Request History */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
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
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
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
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      ₹{p.amount}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {p.paymentMode}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-600">
                      {p.utrNumber || "—"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          STATUS_BADGE[p.status]
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-rose-700">
                      {p.rejectionReason || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
