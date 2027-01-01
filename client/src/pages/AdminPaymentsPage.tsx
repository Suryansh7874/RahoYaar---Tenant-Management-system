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
  type AdminPaymentRequest,
  type PaymentRequestStatus,
} from "../lib/api";
import { Badge, Button, Card, Table } from "../components/ui";
import { downloadPaymentReceiptPdf } from "../lib/receiptPdf";
import { playFeedbackSound } from "../lib/sound";

type PaymentFilter = "ALL" | PaymentRequestStatus;

const STATUS_BADGE: Record<
  PaymentRequestStatus,
  "warning" | "success" | "danger"
> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
};

export function AdminPaymentsPage() {
  const { token } = useAuth();
  const [requests, setRequests] = useState<AdminPaymentRequest[]>([]);
  const [filter, setFilter] = useState<PaymentFilter>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);

  const [selectedRequest, setSelectedRequest] =
    useState<AdminPaymentRequest | null>(null);
  const [rejectingRequest, setRejectingRequest] =
    useState<AdminPaymentRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const fetchPayments = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await adminApi.getPayments(token);
      setRequests(res.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load payment requests."
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const filteredRequests = useMemo(() => {
    if (filter === "ALL") return requests;
    return requests.filter((r) => r.status === filter);
  }, [requests, filter]);

  const handleApprove = async (reqItem: AdminPaymentRequest) => {
    if (!token || actionId) return;
    const confirmed = window.confirm(
      `Approve payment of ₹${reqItem.amount} from ${reqItem.tenancy.tenant.name}?`
    );
    if (!confirmed) return;

    setError(null);
    setSuccessMessage(null);
    setActionId(reqItem.id);
    try {
      const res = await adminApi.approvePayment(token, reqItem.id);
      setSuccessMessage(res.message);
      playFeedbackSound("success");
      setSelectedRequest(null);
      await fetchPayments();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to approve payment."
      );
    } finally {
      setActionId(null);
    }
  };

  const handleRejectSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !rejectingRequest || actionId) return;
    setError(null);
    setSuccessMessage(null);

    if (!rejectionReason.trim()) {
      setError("Rejection reason is required.");
      return;
    }

    setActionId(rejectingRequest.id);
    try {
      const res = await adminApi.rejectPayment(
        token,
        rejectingRequest.id,
        rejectionReason.trim()
      );
      setSuccessMessage(res.message);
      playFeedbackSound("warning");
      setRejectingRequest(null);
      setRejectionReason("");
      setSelectedRequest(null);
      await fetchPayments();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to reject payment."
      );
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1739] dark:text-white">
          Payment Management
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Review, approve, or reject tenant payment submissions
        </p>
      </div>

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

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "ALL", label: "All" },
            { key: "PENDING", label: "Pending" },
            { key: "APPROVED", label: "Approved" },
            { key: "REJECTED", label: "Rejected" },
          ] as Array<{ key: PaymentFilter; label: string }>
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

      {/* Payments List */}
      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-sm text-slate-500">
            Loading payment requests...
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No payment requests found for the selected filter.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-slate-200 dark:divide-slate-800 md:hidden">
              {filteredRequests.map((reqItem) => {
                const bill = reqItem.monthlyBill;
                const remaining = bill
                  ? Math.max(
                      0,
                      Number(bill.totalAmount) - Number(bill.amountPaid)
                    )
                  : null;
                return (
                  <div key={reqItem.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#0B1739] dark:text-white">
                          {reqItem.tenancy.tenant.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          Room {reqItem.tenancy.room.roomNumber} •{" "}
                          {bill ? bill.billingMonth : "Legacy"} •{" "}
                          {new Date(reqItem.paymentDate).toLocaleDateString()}
                        </p>
                      </div>
                      <Badge tone={STATUS_BADGE[reqItem.status]}>
                        {reqItem.status}
                      </Badge>
                    </div>
                    {bill && (
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Total: ₹{bill.totalAmount} (Rent ₹{bill.rentAmount} +
                        Elec ₹{bill.electricityAmount}) • Paid: ₹
                        {bill.amountPaid} • Rem: ₹{remaining}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span className="font-bold text-sm text-[#0B1739] dark:text-white">
                        Req: ₹{reqItem.amount} ({reqItem.paymentMode})
                      </span>
                      <span className="font-mono">
                        {reqItem.utrNumber || "—"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedRequest(reqItem)}
                      >
                        View
                      </Button>
                      {reqItem.status === "APPROVED" && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            downloadPaymentReceiptPdf({
                              receiptNumber: reqItem.id
                                .slice(0, 8)
                                .toUpperCase(),
                              tenantName: reqItem.tenancy.tenant.name,
                              roomNumber: reqItem.tenancy.room.roomNumber,
                              billingMonth: reqItem.monthlyBill?.billingMonth,
                              paymentDate: reqItem.paymentDate,
                              monthlyRent: reqItem.monthlyBill?.rentAmount,
                              electricityAmount:
                                reqItem.monthlyBill?.electricityAmount,
                              meterReading: reqItem.monthlyBill?.meterReading,
                              totalBill: reqItem.monthlyBill?.totalAmount,
                              amountPaidTotal: reqItem.monthlyBill?.amountPaid,
                              currentPayment: reqItem.amount,
                              paymentMode: reqItem.paymentMode,
                              utrNumber: reqItem.utrNumber,
                              status: reqItem.status,
                            })
                          }
                        >
                          Receipt
                        </Button>
                      )}
                      {reqItem.status === "PENDING" && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            disabled={actionId === reqItem.id}
                            onClick={() => handleApprove(reqItem)}
                          >
                            Approve
                          </Button>
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            disabled={actionId === reqItem.id}
                            onClick={() => {
                              setRejectingRequest(reqItem);
                              setRejectionReason("");
                              setError(null);
                            }}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table>
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Tenant / Room</th>
                    <th className="px-4 py-3">Month / Bill</th>
                    <th className="px-4 py-3">Paid / Rem</th>
                    <th className="px-4 py-3">Request</th>
                    <th className="px-4 py-3">Mode / UTR</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {filteredRequests.map((reqItem) => {
                    const bill = reqItem.monthlyBill;
                    const remaining = bill
                      ? Math.max(
                          0,
                          Number(bill.totalAmount) - Number(bill.amountPaid)
                        )
                      : null;
                    return (
                      <tr
                        key={reqItem.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-4 py-4">
                          <p className="font-medium text-[#0B1739] dark:text-white">
                            {reqItem.tenancy.tenant.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            Room {reqItem.tenancy.room.roomNumber}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-xs">
                          {bill ? (
                            <div>
                              <p className="font-semibold text-[#0B1739] dark:text-white">
                                {bill.billingMonth} • ₹{bill.totalAmount}
                              </p>
                              <p className="text-slate-500">
                                Rent ₹{bill.rentAmount} + Elec ₹
                                {bill.electricityAmount}
                                {bill.meterReading
                                  ? ` (${bill.meterReading})`
                                  : ""}
                              </p>
                            </div>
                          ) : (
                            <span className="text-slate-500">Legacy</span>
                          )}
                        </td>
                        <td className="px-4 py-4 text-xs">
                          {bill ? (
                            <div>
                              <p className="text-emerald-700 dark:text-emerald-400">
                                Paid: ₹{bill.amountPaid}
                              </p>
                              <p className="font-semibold text-rose-700 dark:text-rose-400">
                                Rem: ₹{remaining}
                              </p>
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-semibold text-[#0B1739] dark:text-white">
                            ₹{reqItem.amount}
                          </p>
                          <p className="text-xs text-slate-500">
                            {new Date(reqItem.paymentDate).toLocaleDateString()}
                          </p>
                        </td>
                        <td className="px-4 py-4 text-xs">
                          <p className="text-slate-700 dark:text-slate-300">
                            {reqItem.paymentMode}
                          </p>
                          <p className="font-mono text-slate-500">
                            {reqItem.utrNumber || "—"}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <Badge tone={STATUS_BADGE[reqItem.status]}>
                            {reqItem.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-4 text-right space-x-2">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setSelectedRequest(reqItem)}
                          >
                            View
                          </Button>
                          {reqItem.status === "APPROVED" && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                downloadPaymentReceiptPdf({
                                  receiptNumber: reqItem.id
                                    .slice(0, 8)
                                    .toUpperCase(),
                                  tenantName: reqItem.tenancy.tenant.name,
                                  roomNumber: reqItem.tenancy.room.roomNumber,
                                  billingMonth:
                                    reqItem.monthlyBill?.billingMonth,
                                  paymentDate: reqItem.paymentDate,
                                  monthlyRent: reqItem.monthlyBill?.rentAmount,
                                  electricityAmount:
                                    reqItem.monthlyBill?.electricityAmount,
                                  meterReading:
                                    reqItem.monthlyBill?.meterReading,
                                  totalBill: reqItem.monthlyBill?.totalAmount,
                                  amountPaidTotal:
                                    reqItem.monthlyBill?.amountPaid,
                                  currentPayment: reqItem.amount,
                                  paymentMode: reqItem.paymentMode,
                                  utrNumber: reqItem.utrNumber,
                                  status: reqItem.status,
                                })
                              }
                            >
                              Receipt
                            </Button>
                          )}
                          {reqItem.status === "PENDING" && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                disabled={actionId === reqItem.id}
                                onClick={() => handleApprove(reqItem)}
                              >
                                Approve
                              </Button>
                              <Button
                                type="button"
                                variant="danger"
                                size="sm"
                                disabled={actionId === reqItem.id}
                                onClick={() => {
                                  setRejectingRequest(reqItem);
                                  setRejectionReason("");
                                  setError(null);
                                }}
                              >
                                Reject
                              </Button>
                            </>
                          )}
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

      {/* Detail Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#0B1739] dark:text-white">
                  Payment Request Details
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedRequest.tenancy.tenant.name} • Room{" "}
                  {selectedRequest.tenancy.room.roomNumber}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setSelectedRequest(null)}
              >
                Close
              </Button>
            </div>

            {selectedRequest.monthlyBill && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3.5 text-xs space-y-1.5">
                <p className="font-semibold text-[#0B1739] dark:text-white">
                  Billing Snapshot ({selectedRequest.monthlyBill.billingMonth})
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <p>Rent: ₹{selectedRequest.monthlyBill.rentAmount}</p>
                  <p>
                    Electricity: ₹{selectedRequest.monthlyBill.electricityAmount}
                  </p>
                  <p>
                    Meter Reading:{" "}
                    {selectedRequest.monthlyBill.meterReading || "—"}
                  </p>
                  <p>
                    Total Payable: ₹{selectedRequest.monthlyBill.totalAmount}
                  </p>
                  <p>Amount Paid: ₹{selectedRequest.monthlyBill.amountPaid}</p>
                  <p className="font-semibold">
                    Remaining: ₹
                    {Math.max(
                      0,
                      Number(selectedRequest.monthlyBill.totalAmount) -
                        Number(selectedRequest.monthlyBill.amountPaid)
                    )}
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-sm">
              <p>
                Request Amount:{" "}
                <span className="font-semibold">₹{selectedRequest.amount}</span>
              </p>
              <p>
                Mode:{" "}
                <span className="font-semibold">
                  {selectedRequest.paymentMode}
                </span>
              </p>
              <p>
                Date:{" "}
                <span className="font-semibold">
                  {new Date(selectedRequest.paymentDate).toLocaleDateString()}
                </span>
              </p>
              <p>
                Status:{" "}
                <span className="font-semibold">{selectedRequest.status}</span>
              </p>
              <p className="col-span-2">
                UTR / Reference:{" "}
                <span className="font-mono text-xs">
                  {selectedRequest.utrNumber || "—"}
                </span>
              </p>
              <p className="col-span-2">
                Remarks:{" "}
                <span className="text-slate-600 dark:text-slate-400">
                  {selectedRequest.remarks || "—"}
                </span>
              </p>
              {selectedRequest.rejectionReason && (
                <p className="col-span-2 text-rose-700 dark:text-rose-400">
                  Rejection Reason: {selectedRequest.rejectionReason}
                </p>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Reject Modal */}
      {rejectingRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-md p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-[#0B1739] dark:text-white">
              Reject Payment Request
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Provide a reason for rejecting ₹{rejectingRequest.amount} from{" "}
              {rejectingRequest.tenancy.tenant.name}.
            </p>
            <form onSubmit={handleRejectSubmit} className="space-y-4">
              <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Enter rejection reason..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                required
              />
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setRejectingRequest(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  size="sm"
                  disabled={actionId === rejectingRequest.id}
                >
                  {actionId === rejectingRequest.id
                    ? "Rejecting..."
                    : "Confirm Rejection"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
