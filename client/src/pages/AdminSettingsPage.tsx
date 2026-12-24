import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { adminApi } from "../lib/api";
import { HOSTEL_LIVING_RULES, type HostelRule } from "../data/hostelRules";

const DEFAULT_RENT_KEY = "rahoyaar_default_monthly_rent";
const PAYMENT_INSTRUCTIONS_KEY = "rahoyaar_payment_instructions";
const RULES_STORAGE_KEY = "rahoyaar_hostel_rules";

export function AdminSettingsPage() {
  const { token } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [payeeName, setPayeeName] = useState("RahoYaar Hostel");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [upiId, setUpiId] = useState("");
  const [defaultRent, setDefaultRent] = useState(
    () => localStorage.getItem(DEFAULT_RENT_KEY) || "6000"
  );
  const [paymentInstructions, setPaymentInstructions] = useState(
    () =>
      localStorage.getItem(PAYMENT_INSTRUCTIONS_KEY) ||
      "Pay via UPI using the ID above and submit your UTR number in the Payments tab."
  );

  const [rules, setRules] = useState<HostelRule[]>(() => {
    const saved = localStorage.getItem(RULES_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved) as HostelRule[];
      } catch {
        return HOSTEL_LIVING_RULES;
      }
    }
    return HOSTEL_LIVING_RULES;
  });

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    adminApi
      .getSettings(token)
      .then((res) => {
        if (!cancelled) {
          setPayeeName(res.data.payeeName || "RahoYaar Hostel");
          setContactPhone(res.data.contactPhone || "");
          setContactEmail(res.data.contactEmail || "");
          setUpiId(res.data.upiId || "");
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load settings."
          );
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSuccessMessage(null);

    const parsedRent = Number(defaultRent);
    if (!Number.isFinite(parsedRent) || parsedRent <= 0) {
      setError("Default monthly rent must be a positive number.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await adminApi.updateSettings(token, {
        payeeName: payeeName.trim(),
        contactPhone: contactPhone.trim(),
        contactEmail: contactEmail.trim(),
        upiId: upiId.trim(),
      });
      localStorage.setItem(DEFAULT_RENT_KEY, String(parsedRent));
      localStorage.setItem(PAYMENT_INSTRUCTIONS_KEY, paymentInstructions.trim());
      setSuccessMessage(res.message);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save settings."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleRuleChange = (
    index: number,
    field: "title" | "description",
    value: string
  ) => {
    setRules((prev) =>
      prev.map((rule, i) => (i === index ? { ...rule, [field]: value } : rule))
    );
  };

  const handleSaveRules = () => {
    localStorage.setItem(RULES_STORAGE_KEY, JSON.stringify(rules));
    setSuccessMessage("Hostel Living Rules updated.");
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure hostel details, default rent, UPI payment info, and living rules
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

      {isLoading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
          Loading settings...
        </div>
      ) : (
        <>
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900 mb-4">
              Hostel &amp; Payment Configuration
            </h2>
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Hostel / Payee Name
                  </label>
                  <input
                    type="text"
                    value={payeeName}
                    onChange={(e) => setPayeeName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Default Monthly Rent (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={defaultRent}
                    onChange={(e) => setDefaultRent(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Contact Phone
                  </label>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Contact Email
                  </label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    UPI ID
                  </label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. rahoyaar@upi"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Payment Instructions for Tenants
                  </label>
                  <textarea
                    rows={3}
                    value={paymentInstructions}
                    onChange={(e) => setPaymentInstructions(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                >
                  {isSaving ? "Saving..." : "Save Settings"}
                </button>
              </div>
            </form>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Hostel Living Rules
              </h2>
              <button
                type="button"
                onClick={handleSaveRules}
                className="rounded-lg border border-slate-300 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Save Rules
              </button>
            </div>
            <div className="space-y-3">
              {rules.map((rule, index) => (
                <div
                  key={rule.id}
                  className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-slate-50/50 p-3 sm:grid-cols-3"
                >
                  <input
                    type="text"
                    value={rule.title}
                    onChange={(e) =>
                      handleRuleChange(index, "title", e.target.value)
                    }
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium"
                  />
                  <input
                    type="text"
                    value={rule.description}
                    onChange={(e) =>
                      handleRuleChange(index, "description", e.target.value)
                    }
                    className="sm:col-span-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
