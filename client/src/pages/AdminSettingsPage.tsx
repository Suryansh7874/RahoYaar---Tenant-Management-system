import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { adminApi, type HouseRuleItem } from "../lib/api";
import { Button, Card, Input } from "../components/ui";

const DEFAULT_RENT_KEY = "rahoyaar_default_monthly_rent";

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
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [isUploadingQr, setIsUploadingQr] = useState(false);
  const [defaultRent, setDefaultRent] = useState(
    () => localStorage.getItem(DEFAULT_RENT_KEY) || "6000"
  );
  const [paymentInstructions, setPaymentInstructions] = useState("");

  const [rules, setRules] = useState<HouseRuleItem[]>([]);
  const [newRuleTitle, setNewRuleTitle] = useState("");
  const [newRuleDesc, setNewRuleDesc] = useState("");
  const [isRuleBusy, setIsRuleBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    Promise.all([adminApi.getSettings(token), adminApi.getHouseRules(token)])
      .then(([res, rulesRes]) => {
        if (!cancelled) {
          setPayeeName(res.data.payeeName || "RahoYaar Hostel");
          setContactPhone(res.data.contactPhone || "");
          setContactEmail(res.data.contactEmail || "");
          setUpiId(res.data.upiId || "");
          setPaymentInstructions(res.data.paymentInstructions || "");
          setQrUrl(res.data.qrUrl ?? null);
          setRules(rulesRes.data);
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
        paymentInstructions: paymentInstructions.trim(),
      });
      localStorage.setItem(DEFAULT_RENT_KEY, String(parsedRent));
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

  const handleSaveRule = async (rule: HouseRuleItem) => {
    if (!token) return;
    setError(null);
    setSuccessMessage(null);
    setIsRuleBusy(true);
    try {
      const res = await adminApi.updateHouseRule(token, rule.id, {
        title: rule.title,
        description: rule.description,
      });
      setRules((prev) => prev.map((r) => (r.id === rule.id ? res.data : r)));
      setSuccessMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update rule.");
    } finally {
      setIsRuleBusy(false);
    }
  };

  const handleAddRule = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !newRuleTitle.trim() || !newRuleDesc.trim()) return;
    setError(null);
    setSuccessMessage(null);
    setIsRuleBusy(true);
    try {
      const res = await adminApi.createHouseRule(token, {
        title: newRuleTitle.trim(),
        description: newRuleDesc.trim(),
      });
      setRules((prev) => [...prev, res.data]);
      setNewRuleTitle("");
      setNewRuleDesc("");
      setSuccessMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add rule.");
    } finally {
      setIsRuleBusy(false);
    }
  };

  const handleDeleteRule = async (id: string) => {
    if (!token) return;
    setError(null);
    setSuccessMessage(null);
    setIsRuleBusy(true);
    try {
      const res = await adminApi.deleteHouseRule(token, id);
      setRules((prev) => prev.filter((r) => r.id !== id));
      setSuccessMessage(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete rule.");
    } finally {
      setIsRuleBusy(false);
    }
  };

  const handleQrUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !token) return;
    setError(null);
    setSuccessMessage(null);
    if (file.size > 5 * 1024 * 1024) {
      setError("QR image must be 5 MB or less.");
      return;
    }
    if (!["image/jpeg", "image/png"].includes(file.type)) {
      setError("QR image must be JPEG or PNG.");
      return;
    }
    setIsUploadingQr(true);
    try {
      const res = await adminApi.uploadQr(token, file);
      setQrUrl(res.data.qrUrl ?? null);
      setSuccessMessage(res.message);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upload QR image."
      );
    } finally {
      setIsUploadingQr(false);
    }
  };

  const handleRemoveQr = async () => {
    if (!token) return;
    setError(null);
    setSuccessMessage(null);
    setIsUploadingQr(true);
    try {
      const res = await adminApi.removeQr(token);
      setQrUrl(null);
      setSuccessMessage(res.message);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to remove QR image."
      );
    } finally {
      setIsUploadingQr(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1739] dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure hostel details, default rent, UPI payment info, and living
          rules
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
        <Card className="p-6 text-sm text-slate-500">Loading settings...</Card>
      ) : (
        <>
          <Card className="p-6">
            <h2 className="text-base font-semibold text-[#0B1739] dark:text-white mb-4">
              Hostel &amp; Payment Configuration
            </h2>
            <form onSubmit={handleSaveSettings} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Hostel / Payee Name
                  </label>
                  <Input
                    type="text"
                    value={payeeName}
                    onChange={(e) => setPayeeName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Default Monthly Rent (₹)
                  </label>
                  <Input
                    type="number"
                    min="1"
                    value={defaultRent}
                    onChange={(e) => setDefaultRent(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Contact Phone
                  </label>
                  <Input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Contact Email
                  </label>
                  <Input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    UPI ID
                  </label>
                  <Input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. rahoyaar@upi"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Payment Instructions for Tenants
                  </label>
                  <textarea
                    rows={3}
                    value={paymentInstructions}
                    onChange={(e) => setPaymentInstructions(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? "Saving..." : "Save Settings"}
                </Button>
              </div>
            </form>

            <div className="mt-6 border-t border-slate-200 dark:border-slate-800 pt-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#0B1739] dark:text-white">
                UPI QR Code
              </h3>
              {qrUrl && (
                <img
                  src={qrUrl}
                  alt="UPI QR Code"
                  className="h-40 w-40 rounded-lg border border-slate-200 object-contain bg-white p-2"
                />
              )}
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-block cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700">
                  {isUploadingQr
                    ? "Processing..."
                    : qrUrl
                    ? "Replace QR Image"
                    : "Upload QR Image"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png"
                    className="hidden"
                    disabled={isUploadingQr}
                    onChange={handleQrUpload}
                  />
                </label>
                {qrUrl && (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    disabled={isUploadingQr}
                    onClick={handleRemoveQr}
                  >
                    Remove QR
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">
              Hostel Living Rules
            </h2>
            <form
              onSubmit={handleAddRule}
              className="grid grid-cols-1 gap-2 rounded-xl border border-blue-200 bg-blue-50/40 dark:border-blue-900 dark:bg-blue-950/20 p-3 sm:grid-cols-4"
            >
              <Input
                type="text"
                value={newRuleTitle}
                onChange={(e) => setNewRuleTitle(e.target.value)}
                placeholder="New rule title"
                disabled={isRuleBusy}
                required
              />
              <Input
                type="text"
                value={newRuleDesc}
                onChange={(e) => setNewRuleDesc(e.target.value)}
                placeholder="New rule description"
                className="sm:col-span-2"
                disabled={isRuleBusy}
                required
              />
              <Button type="submit" size="sm" disabled={isRuleBusy}>
                Add Rule
              </Button>
            </form>
            <div className="space-y-3">
              {rules.map((rule, index) => (
                <div
                  key={rule.id}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900 p-3 sm:grid-cols-4"
                >
                  <Input
                    type="text"
                    value={rule.title}
                    onChange={(e) =>
                      handleRuleChange(index, "title", e.target.value)
                    }
                    className="font-medium"
                  />
                  <Input
                    type="text"
                    value={rule.description}
                    onChange={(e) =>
                      handleRuleChange(index, "description", e.target.value)
                    }
                    className="sm:col-span-2"
                  />
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isRuleBusy}
                      onClick={() => handleSaveRule(rule)}
                    >
                      Save
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      disabled={isRuleBusy}
                      onClick={() => handleDeleteRule(rule.id)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
