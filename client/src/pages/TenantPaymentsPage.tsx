import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import {
  tenantApi,
  type MonthlyBillItem,
  type PaymentRequestStatus,
  type TenantPaymentItem,
} from "../lib/api";
import { Badge, Button, Card, Input, Select, Table } from "../components/ui";
import { downloadPaymentReceiptPdf } from "../lib/receiptPdf";
import { playFeedbackSound } from "../lib/sound";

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
  const { token, user } = useAuth();
  const [payments, setPayments] = useState<TenantPaymentItem[]>([]);
  const [activeTenancyId, setActiveTenancyId] = useState<string>("");
  const [fixedRent, setFixedRent] = useState<number>(0);
  const [currentMonth, setCurrentMonth] = useState<string>(() =>
    new Date().toISOString().slice(0, 7)
  );
  const [monthlyBill, setMonthlyBill] = useState<MonthlyBillItem | null>(null);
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
  const [meterReading, setMeterReading] = useState("");
  const [electricityAmount, setElectricityAmount] = useState("0");
  const [paymentSettings, setPaymentSettings] = useState<{
    payeeName: string | null;
    upiId: string | null;
    paymentInstructions: string | null;
    qrUrl: string | null;
  } | null>(null);

  const fetchData = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const [paymentsRes, billingRes, settingsRes] = await Promise.all([
        tenantApi.getPayments(token),
        tenantApi.getBillingSummary(token),
        tenantApi.getPaymentSettings(token),
      ]);
      setPayments(paymentsRes.data);
      setPaymentSettings(settingsRes.data);
      setCurrentMonth(billingRes.data.currentMonth);
      setMonthlyBill(billingRes.data.monthlyBill);

      if (billingRes.data.tenancy) {
        setActiveTenancyId(billingRes.data.tenancy.id);
        setFixedRent(Number(billingRes.data.tenancy.monthlyRent));
      } else {
        setActiveTenancyId("");
        setFixedRent(0);
      }

      if (billingRes.data.monthlyBill) {
        setMeterReading(billingRes.data.monthlyBill.meterReading ?? "");
        setElectricityAmount(billingRes.data.monthlyBill.electricityAmount);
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

  const isBillLocked = monthlyBill !== null;
  const parsedElec = isBillLocked
    ? Number(monthlyBill.electricityAmount)
    : Number(electricityAmount) || 0;
  const rentDisplay = isBillLocked ? Number(monthlyBill.rentAmount) : fixedRent;
  const totalPayable = isBillLocked
    ? Number(monthlyBill.totalAmount)
    : rentDisplay + Math.max(0, parsedElec);
  const amountPaid = isBillLocked ? Number(monthlyBill.amountPaid) : 0;
  const outstanding = Math.max(0, totalPayable - amountPaid);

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

    if (Math.round(parsedAmount * 100) > Math.round(outstanding * 100)) {
      setError(`Amount cannot exceed outstanding balance (₹${outstanding}).`);
      return;
    }

    if (!paymentDate) {
      setError("Payment date is required.");
      return;
    }

    if (!isBillLocked) {
      const elec = Number(electricityAmount);
      if (!Number.isFinite(elec) || elec < 0) {
        setError("Electricity amount must be a non-negative number.");
        return;
      }
      if (meterReading.trim()) {
        const mr = Number(meterReading);
        if (!Number.isFinite(mr) || mr < 0) {
          setError("Meter reading must be a non-negative number.");
          return;
        }
      }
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
        billingMonth: currentMonth,
        ...(isBillLocked
          ? {}
          : {
              electricityAmount: Number(electricityAmount) || 0,
              meterReading: meterReading.trim()
                ? Number(meterReading)
                : undefined,
            }),
      });
      setSuccessMessage(res.message);
      playFeedbackSound("success");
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
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1739] dark:text-white">
          Submit Payment
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Submit your rent payment details and track approval status
        </p>
      </div>

      {/* Monthly Billing Summary */}
      {!isLoading && activeTenancyId && (
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">
              Billing Summary ({currentMonth})
            </h2>
            <Badge tone={isBillLocked ? "info" : "neutral"}>
              {isBillLocked ? "Snapshot Locked" : "New Monthly Bill"}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6 text-sm">
            <div>
              <p className="text-xs text-slate-500">Fixed Rent</p>
              <p className="font-semibold text-[#0B1739] dark:text-white">
                ₹{rentDisplay}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Meter Reading</p>
              <p className="font-semibold text-[#0B1739] dark:text-white">
                {isBillLocked ? monthlyBill.meterReading || "—" : meterReading || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Electricity</p>
              <p className="font-semibold text-[#0B1739] dark:text-white">
                ₹{parsedElec}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Total Payable</p>
              <p className="font-semibold text-[#0B1739] dark:text-white">
                ₹{totalPayable}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Amount Paid</p>
              <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                ₹{amountPaid}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Outstanding</p>
              <p className="font-bold text-rose-700 dark:text-rose-400">
                ₹{outstanding}
              </p>
            </div>
          </div>
        </Card>
      )}

      <Card className="border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/30 p-4 text-sm text-[#0B1739] dark:text-slate-100 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="font-semibold">Payment Instructions</p>
          {paymentSettings?.payeeName && (
            <p className="text-xs">
              Payee: <span className="font-semibold">{paymentSettings.payeeName}</span>
            </p>
          )}
          {paymentSettings?.upiId && (
            <p className="text-xs">
              UPI ID: <span className="font-mono font-semibold">{paymentSettings.upiId}</span>
            </p>
          )}
          <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
            {paymentSettings?.paymentInstructions ||
              "Pay via UPI/Bank Transfer and submit your UTR/reference number below for admin verification."}
          </p>
        </div>
        {paymentSettings?.qrUrl && (
          <img
            src={paymentSettings.qrUrl}
            alt="Admin UPI QR Code"
            className="h-32 w-32 shrink-0 rounded-lg border border-slate-200 bg-white p-1.5 object-contain"
          />
        )}
      </Card>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/60 px-4 py-3 text-sm text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/60 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300"
        >
          {successMessage}
        </div>
      )}

      <Card className="p-6">
        <h2 className="text-base font-semibold text-[#0B1739] dark:text-white mb-4">
          New Payment Request
        </h2>
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
          noValidate
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Meter Reading {isBillLocked ? "(Locked)" : "(Optional)"}
            </label>
            <Input
              type="number"
              min="0"
              value={meterReading}
              onChange={(e) => setMeterReading(e.target.value)}
              placeholder="e.g. 1240"
              disabled={isSubmitting || isBillLocked}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Electricity Bill Amount (₹) {isBillLocked ? "(Locked)" : ""}
            </label>
            <Input
              type="number"
              min="0"
              value={electricityAmount}
              onChange={(e) => setElectricityAmount(e.target.value)}
              placeholder="e.g. 500"
              disabled={isSubmitting || isBillLocked}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Amount (₹) * (Max: ₹{outstanding})
            </label>
            <Input
              type="number"
              min="1"
              max={outstanding > 0 ? outstanding : undefined}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="e.g. 6000"
              disabled={isSubmitting || outstanding <= 0}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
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
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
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
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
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
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Remarks (optional)
            </label>
            <Input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Partial payment"
              disabled={isSubmitting}
            />
          </div>

          <div className="sm:col-span-2 flex justify-end">
            <Button
              type="submit"
              disabled={isSubmitting || outstanding <= 0}
            >
              {isSubmitting ? "Submitting..." : "Submit Payment"}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">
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
            <div className="divide-y divide-slate-200 dark:divide-slate-800 md:hidden">
              {payments.map((p) => (
                <div key={p.id} className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#0B1739] dark:text-white">
                      ₹{p.amount} ({p.paymentMode})
                    </span>
                    <Badge tone={STATUS_BADGE[p.status]}>{p.status}</Badge>
                  </div>
                  {p.monthlyBill && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Month: {p.monthlyBill.billingMonth} • Rent: ₹
                      {p.monthlyBill.rentAmount} • Elec: ₹
                      {p.monthlyBill.electricityAmount}
                      {p.monthlyBill.meterReading
                        ? ` • Meter: ${p.monthlyBill.meterReading}`
                        : ""}
                    </p>
                  )}
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>{new Date(p.paymentDate).toLocaleDateString()}</span>
                    <span className="font-mono">{p.utrNumber || "—"}</span>
                  </div>
                  {p.rejectionReason && (
                    <p className="text-xs text-rose-700 dark:text-rose-400">
                      Reason: {p.rejectionReason}
                    </p>
                  )}
                  {p.status === "APPROVED" && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        downloadPaymentReceiptPdf({
                          receiptNumber: p.id.slice(0, 8).toUpperCase(),
                          tenantName: user?.name || "Tenant",
                          roomNumber: p.tenancy.room.roomNumber,
                          billingMonth: p.monthlyBill?.billingMonth,
                          paymentDate: p.paymentDate,
                          monthlyRent: p.monthlyBill?.rentAmount,
                          electricityAmount: p.monthlyBill?.electricityAmount,
                          meterReading: p.monthlyBill?.meterReading,
                          totalBill: p.monthlyBill?.totalAmount,
                          amountPaidTotal: p.monthlyBill?.amountPaid,
                          currentPayment: p.amount,
                          paymentMode: p.paymentMode,
                          utrNumber: p.utrNumber,
                          status: p.status,
                        })
                      }
                    >
                      Download Receipt
                    </Button>
                  )}
                </div>
              ))}
            </div>

            <div className="hidden md:block">
              <Table>
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Month</th>
                    <th className="px-6 py-3">Rent / Elec</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Mode</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Rejection Reason</th>
                    <th className="px-6 py-3 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                        {p.monthlyBill?.billingMonth || "—"}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600 dark:text-slate-400">
                        {p.monthlyBill
                          ? `₹${p.monthlyBill.rentAmount} / ₹${p.monthlyBill.electricityAmount}`
                          : "—"}
                      </td>
                      <td className="px-6 py-4 font-semibold text-[#0B1739] dark:text-white">
                        ₹{p.amount}
                      </td>
                      <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                        {new Date(p.paymentDate).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                        {p.paymentMode}
                      </td>
                      <td className="px-6 py-4">
                        <Badge tone={STATUS_BADGE[p.status]}>{p.status}</Badge>
                      </td>
                      <td className="px-6 py-4 text-xs text-rose-700 dark:text-rose-400">
                        {p.rejectionReason || "—"}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {p.status === "APPROVED" ? (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              downloadPaymentReceiptPdf({
                                receiptNumber: p.id.slice(0, 8).toUpperCase(),
                                tenantName: user?.name || "Tenant",
                                roomNumber: p.tenancy.room.roomNumber,
                                billingMonth: p.monthlyBill?.billingMonth,
                                paymentDate: p.paymentDate,
                                monthlyRent: p.monthlyBill?.rentAmount,
                                electricityAmount:
                                  p.monthlyBill?.electricityAmount,
                                meterReading: p.monthlyBill?.meterReading,
                                totalBill: p.monthlyBill?.totalAmount,
                                amountPaidTotal: p.monthlyBill?.amountPaid,
                                currentPayment: p.amount,
                                paymentMode: p.paymentMode,
                                utrNumber: p.utrNumber,
                                status: p.status,
                              })
                            }
                          >
                            Download Receipt
                          </Button>
                        ) : (
                          "—"
                        )}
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
