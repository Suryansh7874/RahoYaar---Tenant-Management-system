import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  tenantApi,
  type TenantLedgerEntry,
  type TenantPaymentItem,
} from "../lib/api";
import { Card, Table } from "../components/ui";

export function TenantLedgerPage() {
  const { token } = useAuth();
  const [entries, setEntries] = useState<TenantLedgerEntry[]>([]);
  const [payments, setPayments] = useState<TenantPaymentItem[]>([]);
  const [currentBalance, setCurrentBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    Promise.all([tenantApi.getLedger(token), tenantApi.getPayments(token)])
      .then(([ledgerRes, paymentsRes]) => {
        if (!cancelled) {
          setEntries(ledgerRes.data.entries);
          setCurrentBalance(ledgerRes.data.currentBalance);
          setPayments(paymentsRes.data.filter((p) => p.status === "APPROVED"));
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

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0B1739] dark:text-white">
            Rent &amp; Ledger
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            View your approved payment history and account ledger
          </p>
        </div>
        <Card className="px-4 py-2.5">
          <span className="text-xs text-slate-500">Current Balance: </span>
          <span className="text-base font-bold text-[#0B1739] dark:text-white">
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
          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">
                Approved Payment History
              </h2>
            </div>
            {payments.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No approved payments recorded yet.
              </div>
            ) : (
              <div className="hidden md:block">
                <Table>
                  <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Date</th>
                      <th className="px-6 py-3">Month</th>
                      <th className="px-6 py-3">Amount</th>
                      <th className="px-6 py-3">Mode</th>
                      <th className="px-6 py-3">UTR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                          {new Date(p.paymentDate).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                          {p.monthlyBill?.billingMonth || "—"}
                        </td>
                        <td className="px-6 py-4 font-semibold text-[#0B1739] dark:text-white">
                          ₹{p.amount}
                        </td>
                        <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                          {p.paymentMode}
                        </td>
                        <td className="px-6 py-4 font-mono text-xs text-slate-600 dark:text-slate-400">
                          {p.utrNumber || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="border-b border-slate-200 dark:border-slate-800 px-6 py-4">
              <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">
                Account Ledger
              </h2>
            </div>
            {entries.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No ledger entries yet.
              </div>
            ) : (
              <div className="hidden md:block">
                <Table>
                  <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-6 py-3">Date</th>
                      <th className="px-6 py-3">Description</th>
                      <th className="px-6 py-3">Debit</th>
                      <th className="px-6 py-3">Credit</th>
                      <th className="px-6 py-3">Running Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {entries.map((entry) => (
                      <tr key={entry.id}>
                        <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                          {new Date(entry.entryDate).toLocaleDateString()}
                        </td>
                        <td className="px-6 py-4 text-[#0B1739] dark:text-white">
                          {entry.description}
                        </td>
                        <td className="px-6 py-4 text-rose-700 dark:text-rose-400">
                          {entry.debit > 0 ? `₹${entry.debit}` : "—"}
                        </td>
                        <td className="px-6 py-4 text-emerald-700 dark:text-emerald-400">
                          {entry.credit > 0 ? `₹${entry.credit}` : "—"}
                        </td>
                        <td className="px-6 py-4 font-semibold text-[#0B1739] dark:text-white">
                          ₹{entry.runningBalance}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
