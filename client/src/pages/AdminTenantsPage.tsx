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
  type AdminTenant,
  type PublicRoom,
  type TenantDocumentItem,
} from "../lib/api";
import { Badge, Button, Card, Input, Select, Table } from "../components/ui";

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

  const [editingTenant, setEditingTenant] = useState<AdminTenant | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  const [selectedTenant, setSelectedTenant] = useState<AdminTenant | null>(null);
  const [tenantDocs, setTenantDocs] = useState<TenantDocumentItem[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);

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
      setError(err instanceof Error ? err.message : "Failed to load tenants.");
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

  const handleReviewDocument = async (
    tenantUserId: string,
    docId: string,
    status: "APPROVED" | "REJECTED"
  ) => {
    if (!token) return;
    let rejectionReason: string | undefined;
    if (status === "REJECTED") {
      const reason = window.prompt("Enter rejection reason:");
      if (!reason || !reason.trim()) return;
      rejectionReason = reason.trim();
    }
    try {
      const res = await adminApi.reviewTenantDocument(
        token,
        tenantUserId,
        docId,
        { status, rejectionReason }
      );
      setTenantDocs((prev) =>
        prev.map((d) => (d.id === docId ? res.data : d))
      );
      setSuccessMessage(res.message);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to review document."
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
      setError(err instanceof Error ? err.message : "Failed to end tenancy.");
    } finally {
      setEndingTenancyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0B1739] dark:text-white">
            Tenant Management
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage active and former tenants, room assignments, and documents
          </p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setShowAddForm((prev) => !prev);
            setError(null);
          }}
        >
          {showAddForm ? "Close Form" : "Add Tenant"}
        </Button>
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
        <Card className="border-blue-200 bg-blue-50/70 p-4 text-sm text-[#0B1739] dark:text-white">
          <p className="font-semibold">
            Temporary Credentials (share securely with tenant):
          </p>
          <p className="mt-1">
            Phone:{" "}
            <span className="font-mono font-semibold">
              {createdCredentials.phone}
            </span>{" "}
            | Password:{" "}
            <span className="font-mono font-semibold">
              {createdCredentials.temporaryPassword}
            </span>
          </p>
        </Card>
      )}

      {/* Add Tenant Form */}
      {showAddForm && (
        <Card className="p-6">
          <h2 className="text-base font-semibold text-[#0B1739] dark:text-white mb-4">
            Add New Tenant
          </h2>
          <form
            onSubmit={handleCreateTenant}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            noValidate
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Full Name *
              </label>
              <Input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Phone *
              </label>
              <Input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Email (optional)
              </label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Room *
              </label>
              <Select
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                required
              >
                <option value="">Select a room</option>
                {availableRooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    Room {r.roomNumber} ({r.currentOccupancy}/{r.maxOccupancy})
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Joining Date *
              </label>
              <Input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Occupancy Count (1–3)
              </label>
              <Select
                value={occupancyCount}
                onChange={(e) => setOccupancyCount(Number(e.target.value))}
              >
                <option value={1}>1</option>
                <option value={2}>2</option>
                <option value={3}>3</option>
              </Select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Monthly Rent (₹)
              </label>
              <Input
                type="number"
                min="1"
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Security Deposit (₹, optional)
              </label>
              <Input
                type="number"
                min="0"
                value={securityDeposit}
                onChange={(e) => setSecurityDeposit(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
              <Button type="submit" disabled={isCreating}>
                {isCreating ? "Creating..." : "Create Tenant"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Edit Tenant Form */}
      {editingTenant && (
        <Card className="border-blue-200 bg-blue-50/40 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-[#0B1739] dark:text-white">
              Edit Tenant: {editingTenant.name}
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setEditingTenant(null)}
            >
              Cancel
            </Button>
          </div>
          <form
            onSubmit={handleUpdateTenant}
            className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Name
              </label>
              <Input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Phone
              </label>
              <Input
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Email
              </label>
              <Input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
              />
            </div>
            <div>
              <Button type="submit" disabled={isUpdating} className="w-full">
                {isUpdating ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(["ACTIVE", "FORMER", "ALL"] as TenantFilter[]).map((tab) => (
            <Button
              key={tab}
              type="button"
              size="sm"
              variant={filter === tab ? "primary" : "secondary"}
              onClick={() => setFilter(tab)}
            >
              {tab === "ACTIVE"
                ? "Active Tenants"
                : tab === "FORMER"
                ? "Former Tenants"
                : "All Tenants"}
            </Button>
          ))}
        </div>

        <Input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by name or phone..."
          className="sm:w-64"
        />
      </div>

      {/* Tenants List */}
      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-sm text-slate-500">Loading tenants...</div>
        ) : filteredTenants.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No tenants match the current filter.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="divide-y divide-slate-200 md:hidden">
              {filteredTenants.map((tenant) => {
                const activeTenancy = tenant.tenancies.find(
                  (t) => t.status === "ACTIVE"
                );
                const latestTenancy = activeTenancy ?? tenant.tenancies[0];
                return (
                  <div key={tenant.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#0B1739] dark:text-white">
                          {tenant.name}
                        </p>
                        <p className="text-xs text-slate-500">{tenant.phone}</p>
                      </div>
                      <Badge tone={activeTenancy ? "success" : "neutral"}>
                        {latestTenancy?.status ?? "NO TENANCY"}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600">
                      Room:{" "}
                      {latestTenancy
                        ? `Room ${latestTenancy.room.roomNumber}`
                        : "—"}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => openTenantDetail(tenant)}
                      >
                        View
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => openEditTenant(tenant)}
                      >
                        Edit
                      </Button>
                      {activeTenancy && (
                        <Button
                          type="button"
                          variant="danger"
                          size="sm"
                          disabled={endingTenancyId === activeTenancy.id}
                          onClick={() => handleEndTenancy(activeTenancy.id)}
                        >
                          {endingTenancyId === activeTenancy.id
                            ? "Ending..."
                            : "End Tenancy"}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block">
              <Table>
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
                          <p className="font-semibold text-[#0B1739] dark:text-white">
                            {tenant.name}
                          </p>
                          {tenant.email && (
                            <p className="text-xs text-slate-500">
                              {tenant.email}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                          {tenant.phone}
                        </td>
                        <td className="px-6 py-4 text-slate-700 dark:text-slate-300">
                          {latestTenancy
                            ? `Room ${latestTenancy.room.roomNumber}`
                            : "—"}
                        </td>
                        <td className="px-6 py-4">
                          <Badge tone={activeTenancy ? "success" : "neutral"}>
                            {latestTenancy?.status ?? "NO TENANCY"}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-right space-x-2">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => openTenantDetail(tenant)}
                          >
                            View
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => openEditTenant(tenant)}
                          >
                            Edit
                          </Button>
                          {activeTenancy && (
                            <Button
                              type="button"
                              variant="danger"
                              size="sm"
                              disabled={endingTenancyId === activeTenancy.id}
                              onClick={() => handleEndTenancy(activeTenancy.id)}
                            >
                              {endingTenancyId === activeTenancy.id
                                ? "Ending..."
                                : "End Tenancy"}
                            </Button>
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

      {/* Tenant Detail Modal */}
      {selectedTenant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="max-h-[90vh] w-full max-w-2xl overflow-y-auto p-6 shadow-xl space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-lg font-bold text-[#0B1739] dark:text-white">
                  {selectedTenant.name}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedTenant.phone}
                  {selectedTenant.email ? ` • ${selectedTenant.email}` : ""}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setSelectedTenant(null)}
              >
                Close
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              <div className="rounded-xl border border-slate-200 p-4 space-y-1">
                <h3 className="font-semibold text-[#0B1739] dark:text-white mb-2">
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
                <h3 className="font-semibold text-[#0B1739] dark:text-white mb-2">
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

            <div className="rounded-xl border border-slate-200 p-4 text-sm space-y-1">
              <h3 className="font-semibold text-[#0B1739] dark:text-white mb-2">
                Parent / Guardian Details
              </h3>
              <p>
                Father:{" "}
                <span className="text-slate-600">
                  {selectedTenant.tenantProfile?.parentDetails?.fatherName ||
                    "—"}{" "}
                  {selectedTenant.tenantProfile?.parentDetails?.fatherPhone
                    ? `(${selectedTenant.tenantProfile.parentDetails.fatherPhone})`
                    : ""}
                </span>
              </p>
              <p>
                Mother:{" "}
                <span className="text-slate-600">
                  {selectedTenant.tenantProfile?.parentDetails?.motherName ||
                    "—"}{" "}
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

            <div className="rounded-xl border border-slate-200 p-4 text-sm space-y-2">
              <h3 className="font-semibold text-[#0B1739] dark:text-white">Tenancy History</h3>
              {selectedTenant.tenancies.map((ten) => (
                <div
                  key={ten.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2"
                >
                  <div>
                    <p className="font-medium text-[#0B1739] dark:text-white">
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
                  <Badge tone={ten.status === "ACTIVE" ? "success" : "neutral"}>
                    {ten.status}
                  </Badge>
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 p-4 text-sm space-y-2">
              <h3 className="font-semibold text-[#0B1739] dark:text-white">Documents</h3>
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
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 px-3 py-2"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-[#0B1739] dark:text-white">
                            {doc.documentType}
                          </p>
                          <Badge
                            tone={
                              doc.status === "APPROVED"
                                ? "success"
                                : doc.status === "REJECTED"
                                ? "danger"
                                : "warning"
                            }
                          >
                            {doc.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-500">{doc.fileName}</p>
                        {doc.rejectionReason && (
                          <p className="text-xs text-rose-700 dark:text-rose-400">
                            Reason: {doc.rejectionReason}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            handleViewDocument(selectedTenant.id, doc.id)
                          }
                        >
                          View
                        </Button>
                        {doc.status !== "APPROVED" && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() =>
                              handleReviewDocument(
                                selectedTenant.id,
                                doc.id,
                                "APPROVED"
                              )
                            }
                          >
                            Approve
                          </Button>
                        )}
                        {doc.status !== "REJECTED" && (
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            onClick={() =>
                              handleReviewDocument(
                                selectedTenant.id,
                                doc.id,
                                "REJECTED"
                              )
                            }
                          >
                            Reject
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
