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
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1739]">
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
            <div className="divide-y divide-slate-200 md:hidden">
              {filteredRequests.map((reqItem) => (
                <div key={reqItem.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-[#0B1739]">
                        {reqItem.tenancy.tenant.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        Room {reqItem.tenancy.room.roomNumber} •{" "}
                        {new Date(reqItem.paymentDate).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge tone={STATUS_BADGE[reqItem.status]}>
                      {reqItem.status}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span className="font-bold text-sm text-[#0B1739]">
                      ₹{reqItem.amount} ({reqItem.paymentMode})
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
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table>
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
                      <td className="px-6 py-4 font-medium text-[#0B1739]">
                        {reqItem.tenancy.tenant.name}
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        Room {reqItem.tenancy.room.roomNumber}
                      </td>
                      <td className="px-6 py-4 font-semibold text-[#0B1739]">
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
                        <Badge tone={STATUS_BADGE[reqItem.status]}>
                          {reqItem.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedRequest(reqItem)}
                        >
                          View
                        </Button>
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
                  ))}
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
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-[#0B1739]">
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

            <div className="grid grid-cols-2 gap-3 text-sm">
              <p>
                Amount:{" "}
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
          </Card>
        </div>
      )}

      {/* Reject Modal */}
      {rejectingRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-md p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-[#0B1739]">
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
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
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
