import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import {
  adminApi,
  type AdminTenant,
  type PublicRoom,
  type TenantDocumentItem,
} from "../lib/api";

type TenantFilter = "ACTIVE" | "FORMER" | "ALL";

export function AdminTenantsPage() {
  const { token } = useAuth();
  const [tenants, setTenants] = useState<AdminTenant[]>([]);
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [filter, setFilter] = useState<TenantFilter>("ACTIVE");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Add Tenant form
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [roomId, setRoomId] = useState("");
  const [joiningDate, setJoiningDate] = useState(
    () => new Date().toISOString().split("T")[0]
  );
  const [occupancyCount, setOccupancyCount] = useState(1);
  const [monthlyRent, setMonthlyRent] = useState("6000");
  const [securityDeposit, setSecurityDeposit] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    phone: string;
    temporaryPassword: string;
  } | null>(null);

  // Edit Tenant form
  const [editingTenant, setEditingTenant] = useState<AdminTenant | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  // Detail modal
  const [selectedTenant, setSelectedTenant] = useState<AdminTenant | null>(null);
  const [tenantDocs, setTenantDocs] = useState<TenantDocumentItem[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);

  // End tenancy
  const [endingTenancyId, setEndingTenancyId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const [tenantsRes, roomsRes] = await Promise.all([
        adminApi.getTenants(token),
        adminApi.getRooms(token),
      ]);
      setTenants(tenantsRes.data);
      setRooms(roomsRes.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load tenants."
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const availableRooms = useMemo(
    () =>
      rooms.filter(
        (r) => r.status !== "MAINTENANCE" && r.currentOccupancy < r.maxOccupancy
      ),
    [rooms]
  );

  const filteredTenants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tenants.filter((t) => {
      const hasActive = t.tenancies.some((ten) => ten.status === "ACTIVE");
      const hasFormer = t.tenancies.some(
        (ten) => ten.status === "COMPLETED" || ten.status === "TERMINATED"
      );

      if (filter === "ACTIVE" && !hasActive) return false;
      if (filter === "FORMER" && (hasActive || !hasFormer)) return false;

      if (q) {
        const matchesName = t.name.toLowerCase().includes(q);
        const matchesPhone = t.phone.toLowerCase().includes(q);
        if (!matchesName && !matchesPhone) return false;
      }

      return true;
    });
  }, [tenants, filter, searchQuery]);

  const handleCreateTenant = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setSuccessMessage(null);
    setCreatedCredentials(null);

    if (!name.trim() || !phone.trim() || !roomId || !joiningDate) {
      setError("Name, phone, room, and joining date are required.");
      return;
    }

    const parsedRent = Number(monthlyRent);
    if (!Number.isFinite(parsedRent) || parsedRent <= 0) {
      setError("Monthly rent must be a positive number.");
      return;
    }

    const parsedDeposit = securityDeposit.trim()
      ? Number(securityDeposit)
      : undefined;
    if (
      parsedDeposit !== undefined &&
      (!Number.isFinite(parsedDeposit) || parsedDeposit < 0)
    ) {
      setError("Security deposit cannot be negative.");
      return;
    }

    setIsCreating(true);
    try {
      const res = await adminApi.createTenant(token, {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        roomId,
        joiningDate,
        occupancyCount,
        monthlyRent: parsedRent,
        securityDeposit: parsedDeposit,
      });
      setSuccessMessage(res.message);
      setCreatedCredentials(res.data.temporaryCredentials);
      setName("");
      setPhone("");
      setEmail("");
      setRoomId("");
      setMonthlyRent("6000");
      setSecurityDeposit("");
      setOccupancyCount(1);
      setShowAddForm(false);
      await fetchData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create tenant."
      );
    } finally {
      setIsCreating(false);
    }
  };

  const openEditTenant = (tenant: AdminTenant) => {
    setError(null);
    setSuccessMessage(null);
    setEditingTenant(tenant);
    setEditName(tenant.name);
    setEditPhone(tenant.phone);
    setEditEmail(tenant.email ?? "");
  };

  const handleUpdateTenant = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !editingTenant) return;
    setError(null);
    setSuccessMessage(null);

    if (!editName.trim() || !editPhone.trim()) {
      setError("Name and phone are required.");
      return;
    }

    setIsUpdating(true);
    try {
      const res = await adminApi.updateTenant(token, editingTenant.id, {
        name: editName.trim(),
        phone: editPhone.trim(),
        email: editEmail.trim() || null,
      });
      setSuccessMessage(res.message);
      setEditingTenant(null);
      await fetchData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update tenant."
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const openTenantDetail = async (tenant: AdminTenant) => {
    setSelectedTenant(tenant);
    setTenantDocs([]);
    if (!token) return;
    setDocsLoading(true);
    try {
      const res = await adminApi.getTenantDocuments(token, tenant.id);
      setTenantDocs(res.data);
    } catch {
      setTenantDocs([]);
    } finally {
      setDocsLoading(false);
    }
  };

  const handleViewDocument = async (tenantUserId: string, docId: string) => {
    if (!token) return;
    try {
      const res = await adminApi.getTenantDocumentUrl(
        token,
        tenantUserId,
        docId
      );
      window.open(res.data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to open document."
      );
    }
  };

  const handleEndTenancy = async (tenancyId: string) => {
    if (!token) return;
    const confirmed = window.confirm(
      "Are you sure you want to end this tenancy? All payment, invoice, and ledger history will be preserved."
    );
    if (!confirmed) return;

    setError(null);
    setSuccessMessage(null);
    setEndingTenancyId(tenancyId);
    try {
      const res = await adminApi.endTenancy(token, tenancyId, {
        status: "COMPLETED",
      });
      setSuccessMessage(res.message);
      setSelectedTenant(null);
      await fetchData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to end tenancy."
      );
    } finally {
      setEndingTenancyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Tenant Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage active and former tenants, room assignments, and documents
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setError(null);
          }}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors"
        >
          {showAddForm ? "Close Form" : "Add Tenant"}
        </button>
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

      {createdCredentials && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900">
          <p className="font-semibold">
            Temporary Credentials (share securely with tenant):
          </p>
          <p className="mt-1">
            Phone: <span className="font-mono font-semibold">{createdCredentials.phone}</span>{" "}
            | Password:{" "}
            <span className="font-mono font-semibold">
              {createdCredentials.temporaryPassword}
            </span>
          </p>
        </div>
      )}

      {/* Add Tenant Form */}
      {showAddForm && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-4">
            Add New Tenant
          </h2>
          <form
            onSubmit={handleCreateTenant}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            noValidate
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Phone *
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email (optional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Room *
              </label>
              <select
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                required
              >
                <option value="">Select a room</option>
                {availableRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Room {r.roomNumber} ({r.currentOccupancy}/{r.maxOccupancy})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Joining Date *
              </label>
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Occupancy Count (1–3)
              </label>
              <select
                value={occupancyCount}
                onChange={(e) => setOccupancyCount(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Monthly Rent (₹)
              </label>
              <input
                type="number"
                min="1"
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Security Deposit (₹, optional)
              </label>
              <input
                type="number"
                min="0"
                value={securityDeposit}
                onChange={(e) => setSecurityDeposit(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
              <button
                type="submit"
                disabled={isCreating}
                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
              >
                {isCreating ? "Creating..." : "Create Tenant"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Edit Tenant Form */}
      {editingTenant && (
        <section className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Edit Tenant: {editingTenant.name}
            </h2>
            <button
              type="button"
              onClick={() => setEditingTenant(null)}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>
          <form
            onSubmit={handleUpdateTenant}
            className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Name
              </label>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Phone
              </label>
              <input
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email
              </label>
              <input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <button
                type="submit"
                disabled={isUpdating}
                className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
              >
                {isUpdating ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          {(["ACTIVE", "FORMER", "ALL"] as TenantFilter[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filter === tab
                  ? "bg-indigo-600 text-white"
                  : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {tab === "ACTIVE"
                ? "Active Tenants"
                : tab === "FORMER"
                ? "Former Tenants"
                : "All Tenants"}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name or phone..."
          className="w-full sm:w-64 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none"
        />
      </div>

      {/* Tenants Table */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-sm text-slate-500">Loading tenants...</div>
        ) : filteredTenants.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No tenants match the current filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Tenant</th>
                  <th className="px-6 py-3">Phone</th>
                  <th className="px-6 py-3">Room</th>
                  <th className="px-6 py-3">Tenancy Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredTenants.map((tenant) => {
                  const activeTenancy = tenant.tenancies.find(
                    (t) => t.status === "ACTIVE"
                  );
                  const latestTenancy = activeTenancy ?? tenant.tenancies[0];
                  return (
                    <tr key={tenant.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-slate-900">
                          {tenant.name}
                        </p>
                        {tenant.email && (
                          <p className="text-xs text-slate-500">
                            {tenant.email}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        {tenant.phone}
                      </td>
                      <td className="px-6 py-4 text-slate-700">
                        {latestTenancy
                          ? `Room ${latestTenancy.room.roomNumber}`
                          : "—"}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            activeTenancy
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-slate-200 bg-slate-100 text-slate-600"
                          }`}
                        >
                          {latestTenancy?.status ?? "NO TENANCY"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openTenantDetail(tenant)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditTenant(tenant)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        {activeTenancy && (
                          <button
                            type="button"
                            disabled={endingTenancyId === activeTenancy.id}
                            onClick={() => handleEndTenancy(activeTenancy.id)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                          >
                            {endingTenancyId === activeTenancy.id
                              ? "Ending..."
                              : "End Tenancy"}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Tenant Detail Modal */}
      {selectedTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {selectedTenant.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedTenant.phone}
                  {selectedTenant.email ? ` • ${selectedTenant.email}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTenant(null)}
                className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            {/* Personal & Education */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              <div className="rounded-xl border border-slate-200 p-4 space-y-1">
                <h3 className="font-semibold text-slate-900 mb-2">
                  Personal Information
                </h3>
                <p>
                  Gender:{" "}
                  <span className="text-slate-600">
                    {selectedTenant.tenantProfile?.gender || "—"}
                  </span>
                </p>
                <p>
                  DOB:{" "}
                  <span className="text-slate-600">
                    {selectedTenant.tenantProfile?.dateOfBirth
                      ? new Date(
                          selectedTenant.tenantProfile.dateOfBirth
                        ).toLocaleDateString()
                      : "—"}
                  </span>
                </p>
                <p>
                  Current Address:{" "}
                  <span className="text-slate-600">
                    {selectedTenant.tenantProfile?.currentAddress || "—"}
                  </span>
                </p>
                <p>
                  Permanent Address:{" "}
                  <span className="text-slate-600">
                    {selectedTenant.tenantProfile?.permanentAddress || "—"}
                  </span>
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 space-y-1">
                <h3 className="font-semibold text-slate-900 mb-2">
                  Education &amp; Exam Prep
                </h3>
                <p>
                  Level:{" "}
                  <span className="text-slate-600">
                    {selectedTenant.tenantProfile?.educationLevel || "—"}
                  </span>
                </p>
                <p>
                  College:{" "}
                  <span className="text-slate-600">
                    {selectedTenant.tenantProfile?.collegeName || "—"}
                  </span>
                </p>
                <p>
                  Course/Branch:{" "}
                  <span className="text-slate-600">
                    {selectedTenant.tenantProfile?.course || "—"}
                    {selectedTenant.tenantProfile?.branch
                      ? ` (${selectedTenant.tenantProfile.branch})`
                      : ""}
                  </span>
                </p>
                <p>
                  Exam/Coaching:{" "}
                  <span className="text-slate-600">
                    {selectedTenant.tenantProfile?.examPreparation || "—"}
                    {selectedTenant.tenantProfile?.coachingName
                      ? ` • ${selectedTenant.tenantProfile.coachingName}`
                      : ""}
                  </span>
                </p>
              </div>
            </div>

            {/* Parent / Guardian */}
            <div className="rounded-xl border border-slate-200 p-4 text-sm space-y-1">
              <h3 className="font-semibold text-slate-900 mb-2">
                Parent / Guardian Details
              </h3>
              <p>
                Father:{" "}
                <span className="text-slate-600">
                  {selectedTenant.tenantProfile?.parentDetails?.fatherName || "—"}{" "}
                  {selectedTenant.tenantProfile?.parentDetails?.fatherPhone
                    ? `(${selectedTenant.tenantProfile.parentDetails.fatherPhone})`
                    : ""}
                </span>
              </p>
              <p>
                Mother:{" "}
                <span className="text-slate-600">
                  {selectedTenant.tenantProfile?.parentDetails?.motherName || "—"}{" "}
                  {selectedTenant.tenantProfile?.parentDetails?.motherPhone
                    ? `(${selectedTenant.tenantProfile.parentDetails.motherPhone})`
                    : ""}
                </span>
              </p>
              <p>
                Guardian:{" "}
                <span className="text-slate-600">
                  {selectedTenant.tenantProfile?.parentDetails?.guardianName ||
                    "—"}{" "}
                  {selectedTenant.tenantProfile?.parentDetails?.guardianPhone
                    ? `(${selectedTenant.tenantProfile.parentDetails.guardianPhone})`
                    : ""}
                </span>
              </p>
            </div>

            {/* Tenancy History */}
            <div className="rounded-xl border border-slate-200 p-4 text-sm space-y-2">
              <h3 className="font-semibold text-slate-900">Tenancy History</h3>
              {selectedTenant.tenancies.map((ten) => (
                <div
                  key={ten.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2"
                >
                  <div>
                    <p className="font-medium text-slate-900">
                      Room {ten.room.roomNumber} • ₹{ten.monthlyRent}/mo
                    </p>
                    <p className="text-xs text-slate-500">
                      Joined: {new Date(ten.joiningDate).toLocaleDateString()}
                      {ten.leavingDate
                        ? ` • Left: ${new Date(
                            ten.leavingDate
                          ).toLocaleDateString()}`
                        : ""}
                    </p>
                  </div>
                  <span className="rounded-full border border-slate-200 px-2.5 py-0.5 text-xs font-medium">
                    {ten.status}
                  </span>
                </div>
              ))}
            </div>

            {/* Documents */}
            <div className="rounded-xl border border-slate-200 p-4 text-sm space-y-2">
              <h3 className="font-semibold text-slate-900">Documents</h3>
              {docsLoading ? (
                <p className="text-xs text-slate-500">Loading documents...</p>
              ) : tenantDocs.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No documents uploaded yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {tenantDocs.map((doc) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2"
                    >
                      <div>
                        <p className="font-medium text-slate-900">
                          {doc.documentType}
                        </p>
                        <p className="text-xs text-slate-500">{doc.fileName}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleViewDocument(selectedTenant.id, doc.id)
                        }
                        className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                      >
                        View
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
