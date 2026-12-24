import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import {
  adminApi,
  type AdminPaymentRequest,
  type PaymentRequestStatus,
} from "../lib/api";

type PaymentFilter = "ALL" | PaymentRequestStatus;

const STATUS_BADGE: Record<PaymentRequestStatus, string> = {
  PENDING: "border-amber-200 bg-amber-50 text-amber-700",
  APPROVED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  REJECTED: "border-rose-200 bg-rose-50 text-rose-700",
};

export function AdminPaymentsPage() {
  const { token } = useAuth();
  const [requests, setRequests] = useState<AdminPaymentRequest[]>([]);
  const [filter, setFilter] = useState<PaymentFilter>("ALL");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);

  // Detail modal
  const [selectedRequest, setSelectedRequest] =
    useState<AdminPaymentRequest | null>(null);

  // Reject modal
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
    if (!token) return;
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
    if (!token || !rejectingRequest) return;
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
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Payment Management
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review, approve, or reject tenant payment submissions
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

      {/* Payments Table */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-sm text-slate-500">
            Loading payment requests...
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No payment requests found for the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Tenant</th>
                  <th className="px-6 py-3">Room</th>
                  <th className="px-6 py-3">Amount</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Mode</th>
                  <th className="px-6 py-3">UTR</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredRequests.map((reqItem) => (
                  <tr key={reqItem.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-medium text-slate-900">
                      {reqItem.tenancy.tenant.name}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      Room {reqItem.tenancy.room.roomNumber}
                    </td>
                    <td className="px-6 py-4 font-semibold text-slate-900">
                      ₹{reqItem.amount}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {new Date(reqItem.paymentDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-slate-700">
                      {reqItem.paymentMode}
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-600">
                      {reqItem.utrNumber || "—"}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          STATUS_BADGE[reqItem.status]
                        }`}
                      >
                        {reqItem.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => setSelectedRequest(reqItem)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        View
                      </button>
                      {reqItem.status === "PENDING" && (
                        <>
                          <button
                            type="button"
                            disabled={actionId === reqItem.id}
                            onClick={() => handleApprove(reqItem)}
                            className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:opacity-60"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={actionId === reqItem.id}
                            onClick={() => {
                              setRejectingRequest(reqItem);
                              setRejectionReason("");
                              setError(null);
                            }}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Detail Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Payment Request Details
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedRequest.tenancy.tenant.name} • Room{" "}
                  {selectedRequest.tenancy.room.roomNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRequest(null)}
                className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <p>
                Amount: <span className="font-semibold">₹{selectedRequest.amount}</span>
              </p>
              <p>
                Mode: <span className="font-semibold">{selectedRequest.paymentMode}</span>
              </p>
              <p>
                Date:{" "}
                <span className="font-semibold">
                  {new Date(selectedRequest.paymentDate).toLocaleDateString()}
                </span>
              </p>
              <p>
                Status: <span className="font-semibold">{selectedRequest.status}</span>
              </p>
              <p className="col-span-2">
                UTR / Reference:{" "}
                <span className="font-mono text-xs">
                  {selectedRequest.utrNumber || "—"}
                </span>
              </p>
              <p className="col-span-2">
                Remarks:{" "}
                <span className="text-slate-600">
                  {selectedRequest.remarks || "—"}
                </span>
              </p>
              {selectedRequest.rejectionReason && (
                <p className="col-span-2 text-rose-700">
                  Rejection Reason: {selectedRequest.rejectionReason}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectingRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Reject Payment Request
            </h2>
            <p className="text-sm text-slate-600">
              Provide a reason for rejecting ₹{rejectingRequest.amount} from{" "}
              {rejectingRequest.tenancy.tenant.name}.
            </p>
            <form onSubmit={handleRejectSubmit} className="space-y-4">
              <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Enter rejection reason..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                required
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectingRequest(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionId === rejectingRequest.id}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
                >
                  {actionId === rejectingRequest.id
                    ? "Rejecting..."
                    : "Confirm Rejection"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
