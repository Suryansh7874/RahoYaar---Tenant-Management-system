import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import {
  communityApi,
  type AdminNoticeItem,
  type CommunitySubmissionItem,
  type TenantNoticeItem,
} from "../lib/api";
import { Badge, Button, Card, Input, Select } from "../components/ui";
import { playFeedbackSound } from "../lib/sound";

type CommunityTab = "SUGGESTIONS" | "MAINTENANCE" | "NOTICES";

interface CommunityPageProps {
  role: "ADMIN" | "TENANT";
}

export function CommunityPage({ role }: CommunityPageProps) {
  const { token } = useAuth();
  const [tab, setTab] = useState<CommunityTab>("SUGGESTIONS");
  const [submissions, setSubmissions] = useState<CommunitySubmissionItem[]>([]);
  const [adminNotices, setAdminNotices] = useState<AdminNoticeItem[]>([]);
  const [tenantNotices, setTenantNotices] = useState<TenantNoticeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Suggestion form
  const [sugTitle, setSugTitle] = useState("");
  const [sugDesc, setSugDesc] = useState("");
  const [isSubmittingSug, setIsSubmittingSug] = useState(false);

  // Maintenance form
  const [maintCategory, setMaintCategory] = useState("Plumbing");
  const [maintTitle, setMaintTitle] = useState("");
  const [maintDesc, setMaintDesc] = useState("");
  const [maintPhoto, setMaintPhoto] = useState<File | undefined>(undefined);
  const [isSubmittingMaint, setIsSubmittingMaint] = useState(false);

  // Admin Notice form
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeContent, setNoticeContent] = useState("");
  const [noticePinned, setNoticePinned] = useState(false);
  const [noticePublished, setNoticePublished] = useState(true);
  const [noticeExpiresAt, setNoticeExpiresAt] = useState("");
  const [isSavingNotice, setIsSavingNotice] = useState(false);

  const fetchAll = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const [subRes, noticesRes] = await Promise.all([
        communityApi.listSubmissions(token),
        communityApi.listNotices(token),
      ]);
      setSubmissions(subRes.data);
      if (role === "ADMIN") {
        setAdminNotices(noticesRes.data as AdminNoticeItem[]);
      } else {
        setTenantNotices(noticesRes.data as TenantNoticeItem[]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load community data."
      );
    } finally {
      setIsLoading(false);
    }
  }, [token, role]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleSuggestionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || isSubmittingSug) return;
    setError(null);
    setSuccessMessage(null);
    if (!sugTitle.trim() || !sugDesc.trim()) {
      setError("Title and description are required.");
      return;
    }
    setIsSubmittingSug(true);
    try {
      const res = await communityApi.createSubmission(token, {
        type: "SUGGESTION",
        title: sugTitle.trim(),
        description: sugDesc.trim(),
      });
      setSuccessMessage(res.message);
      playFeedbackSound("success");
      setSugTitle("");
      setSugDesc("");
      await fetchAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit suggestion."
      );
    } finally {
      setIsSubmittingSug(false);
    }
  };

  const handleMaintenanceSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || isSubmittingMaint) return;
    setError(null);
    setSuccessMessage(null);
    if (!maintTitle.trim() || !maintDesc.trim()) {
      setError("Title and description are required.");
      return;
    }
    if (maintPhoto && maintPhoto.size > 5 * 1024 * 1024) {
      setError("Photo must be 5 MB or less.");
      return;
    }
    setIsSubmittingMaint(true);
    try {
      const res = await communityApi.createSubmission(token, {
        type: "MAINTENANCE",
        title: maintTitle.trim(),
        description: maintDesc.trim(),
        category: maintCategory,
        photo: maintPhoto,
      });
      setSuccessMessage(res.message);
      playFeedbackSound("success");
      setMaintTitle("");
      setMaintDesc("");
      setMaintPhoto(undefined);
      await fetchAll();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to submit maintenance request."
      );
    } finally {
      setIsSubmittingMaint(false);
    }
  };

  const handleDeleteSubmission = async (id: string) => {
    if (!token || !window.confirm("Delete this submission?")) return;
    setError(null);
    setSuccessMessage(null);
    try {
      const res = await communityApi.deleteSubmission(token, id);
      setSuccessMessage(res.message);
      await fetchAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete submission."
      );
    }
  };

  const handleViewPhoto = async (id: string) => {
    if (!token) return;
    try {
      const res = await communityApi.getSubmissionPhotoUrl(token, id);
      window.open(res.data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to open photo.");
    }
  };

  const handleCreateNotice = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || isSavingNotice) return;
    setError(null);
    setSuccessMessage(null);
    if (!noticeTitle.trim() || !noticeContent.trim()) {
      setError("Notice title and content are required.");
      return;
    }
    setIsSavingNotice(true);
    try {
      const res = await communityApi.createNotice(token, {
        title: noticeTitle.trim(),
        content: noticeContent.trim(),
        isPublished: noticePublished,
        isPinned: noticePinned,
        expiresAt: noticeExpiresAt || undefined,
      });
      setSuccessMessage(res.message);
      if (noticePublished) playFeedbackSound("success");
      setNoticeTitle("");
      setNoticeContent("");
      setNoticePinned(false);
      setNoticeExpiresAt("");
      await fetchAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create notice.");
    } finally {
      setIsSavingNotice(false);
    }
  };

  const handleToggleNotice = async (
    id: string,
    patch: { isPublished?: boolean; isPinned?: boolean; isArchived?: boolean }
  ) => {
    if (!token) return;
    setError(null);
    setSuccessMessage(null);
    try {
      const res = await communityApi.updateNotice(token, id, patch);
      setSuccessMessage(res.message);
      await fetchAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update notice.");
    }
  };

  const handleAcknowledge = async (id: string) => {
    if (!token) return;
    setError(null);
    setSuccessMessage(null);
    try {
      const res = await communityApi.acknowledgeNotice(token, id);
      setSuccessMessage(res.message);
      playFeedbackSound("info");
      await fetchAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to acknowledge notice."
      );
    }
  };

  const suggestions = submissions.filter((s) => s.type === "SUGGESTION");
  const maintenance = submissions.filter((s) => s.type === "MAINTENANCE");

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1739] dark:text-white">
          Community
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Suggestions, maintenance requests, and public hostel notices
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant={tab === "SUGGESTIONS" ? "primary" : "secondary"}
          onClick={() => setTab("SUGGESTIONS")}
        >
          Suggestions ({suggestions.length})
        </Button>
        <Button
          type="button"
          size="sm"
          variant={tab === "MAINTENANCE" ? "primary" : "secondary"}
          onClick={() => setTab("MAINTENANCE")}
        >
          Maintenance Requests ({maintenance.length})
        </Button>
        <Button
          type="button"
          size="sm"
          variant={tab === "NOTICES" ? "primary" : "secondary"}
          onClick={() => setTab("NOTICES")}
        >
          Public Notices
        </Button>
      </div>

      {isLoading ? (
        <Card className="p-6 text-sm text-slate-500">Loading...</Card>
      ) : (
        <>
          {/* SUGGESTIONS TAB */}
          {tab === "SUGGESTIONS" && (
            <div className="space-y-6">
              {role === "TENANT" && (
                <Card className="p-6">
                  <h2 className="text-base font-semibold text-[#0B1739] dark:text-white mb-4">
                    Submit a Suggestion
                  </h2>
                  <form onSubmit={handleSuggestionSubmit} className="space-y-4">
                    <Input
                      type="text"
                      value={sugTitle}
                      onChange={(e) => setSugTitle(e.target.value)}
                      placeholder="Suggestion title"
                      required
                    />
                    <textarea
                      rows={3}
                      value={sugDesc}
                      onChange={(e) => setSugDesc(e.target.value)}
                      placeholder="Describe your suggestion..."
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3.5 py-2 text-sm"
                      required
                    />
                    <div className="flex justify-end">
                      <Button type="submit" disabled={isSubmittingSug}>
                        {isSubmittingSug ? "Submitting..." : "Submit Suggestion"}
                      </Button>
                    </div>
                  </form>
                </Card>
              )}

              <div className="space-y-3">
                {suggestions.length === 0 ? (
                  <Card className="p-8 text-center text-sm text-slate-500">
                    No suggestions submitted yet.
                  </Card>
                ) : (
                  suggestions.map((s) => (
                    <Card key={s.id} className="p-5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-[#0B1739] dark:text-white">
                            {s.title}
                          </h3>
                          <p className="text-xs text-slate-500">
                            By {s.user.name} •{" "}
                            {new Date(s.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        {role === "ADMIN" && (
                          <Button
                            type="button"
                            variant="danger"
                            size="sm"
                            onClick={() => handleDeleteSubmission(s.id)}
                          >
                            Delete
                          </Button>
                        )}
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300">
                        {s.description}
                      </p>
                    </Card>
                  ))
                )}
              </div>
            </div>
          )}

          {/* MAINTENANCE TAB */}
          {tab === "MAINTENANCE" && (
            <div className="space-y-6">
              {role === "TENANT" && (
                <Card className="p-6">
                  <h2 className="text-base font-semibold text-[#0B1739] dark:text-white mb-4">
                    Submit a Maintenance Request
                  </h2>
                  <form
                    onSubmit={handleMaintenanceSubmit}
                    className="space-y-4"
                  >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Select
                        value={maintCategory}
                        onChange={(e) => setMaintCategory(e.target.value)}
                      >
                        <option value="Plumbing">Plumbing</option>
                        <option value="Electrical">Electrical</option>
                        <option value="Furniture">Furniture</option>
                        <option value="Cleaning">Cleaning</option>
                        <option value="Other">Other</option>
                      </Select>
                      <Input
                        type="text"
                        value={maintTitle}
                        onChange={(e) => setMaintTitle(e.target.value)}
                        placeholder="Issue title"
                        required
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={maintDesc}
                      onChange={(e) => setMaintDesc(e.target.value)}
                      placeholder="Describe the maintenance issue..."
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3.5 py-2 text-sm"
                      required
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <input
                        type="file"
                        accept="image/jpeg,image/png"
                        onChange={(e) =>
                          setMaintPhoto(e.target.files?.[0] || undefined)
                        }
                        className="text-xs text-slate-600 dark:text-slate-400"
                      />
                      <Button type="submit" disabled={isSubmittingMaint}>
                        {isSubmittingMaint
                          ? "Submitting..."
                          : "Submit Request"}
                      </Button>
                    </div>
                  </form>
                </Card>
              )}

              <div className="space-y-3">
                {maintenance.length === 0 ? (
                  <Card className="p-8 text-center text-sm text-slate-500">
                    No maintenance requests submitted yet.
                  </Card>
                ) : (
                  maintenance.map((m) => (
                    <Card key={m.id} className="p-5 space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-bold text-[#0B1739] dark:text-white">
                              {m.title}
                            </h3>
                            {m.category && (
                              <Badge tone="info">{m.category}</Badge>
                            )}
                          </div>
                          <p className="text-xs text-slate-500">
                            By {m.user.name} •{" "}
                            {new Date(m.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          {m.photoFileKey && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => handleViewPhoto(m.id)}
                            >
                              View Photo
                            </Button>
                          )}
                          {role === "ADMIN" && (
                            <Button
                              type="button"
                              variant="danger"
                              size="sm"
                              onClick={() => handleDeleteSubmission(m.id)}
                            >
                              Delete
                            </Button>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300">
                        {m.description}
                      </p>
                    </Card>
                  ))
                )}
              </div>
            </div>
          )}

          {/* PUBLIC NOTICES TAB */}
          {tab === "NOTICES" && (
            <div className="space-y-6">
              {role === "ADMIN" && (
                <Card className="p-6">
                  <h2 className="text-base font-semibold text-[#0B1739] dark:text-white mb-4">
                    Create Public Notice
                  </h2>
                  <form onSubmit={handleCreateNotice} className="space-y-4">
                    <Input
                      type="text"
                      value={noticeTitle}
                      onChange={(e) => setNoticeTitle(e.target.value)}
                      placeholder="Notice title"
                      required
                    />
                    <textarea
                      rows={3}
                      value={noticeContent}
                      onChange={(e) => setNoticeContent(e.target.value)}
                      placeholder="Notice content..."
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 dark:bg-slate-800 px-3.5 py-2 text-sm"
                      required
                    />
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={noticePublished}
                          onChange={(e) => setNoticePublished(e.target.checked)}
                        />
                        Publish immediately
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={noticePinned}
                          onChange={(e) => setNoticePinned(e.target.checked)}
                        />
                        Pin notice
                      </label>
                      <Input
                        type="date"
                        value={noticeExpiresAt}
                        onChange={(e) => setNoticeExpiresAt(e.target.value)}
                        className="w-auto"
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button type="submit" disabled={isSavingNotice}>
                        {isSavingNotice ? "Saving..." : "Save Notice"}
                      </Button>
                    </div>
                  </form>
                </Card>
              )}

              {role === "ADMIN" ? (
                <div className="space-y-3">
                  {adminNotices.length === 0 ? (
                    <Card className="p-8 text-center text-sm text-slate-500">
                      No notices created yet.
                    </Card>
                  ) : (
                    adminNotices.map((n) => (
                      <Card key={n.id} className="p-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-bold text-[#0B1739] dark:text-white">
                                {n.title}
                              </h3>
                              {n.isPinned && <Badge tone="info">Pinned</Badge>}
                              <Badge
                                tone={
                                  n.isArchived
                                    ? "neutral"
                                    : n.isPublished
                                    ? "success"
                                    : "warning"
                                }
                              >
                                {n.isArchived
                                  ? "Archived"
                                  : n.isPublished
                                  ? "Published"
                                  : "Draft"}
                              </Badge>
                            </div>
                            <p className="text-xs text-slate-500">
                              {new Date(n.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                handleToggleNotice(n.id, {
                                  isPublished: !n.isPublished,
                                })
                              }
                            >
                              {n.isPublished ? "Unpublish" : "Publish"}
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                handleToggleNotice(n.id, {
                                  isPinned: !n.isPinned,
                                })
                              }
                            >
                              {n.isPinned ? "Unpin" : "Pin"}
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                handleToggleNotice(n.id, {
                                  isArchived: !n.isArchived,
                                })
                              }
                            >
                              {n.isArchived ? "Unarchive" : "Archive"}
                            </Button>
                          </div>
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300">
                          {n.content}
                        </p>
                        <div className="border-t border-slate-200 dark:border-slate-800 pt-2 text-xs text-slate-500 space-y-1">
                          <p>
                            Acknowledged ({n.acknowledgedTenants.length}):{" "}
                            {n.acknowledgedTenants.map((t) => t.name).join(", ") ||
                              "None"}
                          </p>
                          <p>
                            Unacknowledged ({n.unacknowledgedTenants.length}):{" "}
                            {n.unacknowledgedTenants
                              .map((t) => t.name)
                              .join(", ") || "None"}
                          </p>
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {tenantNotices.length === 0 ? (
                    <Card className="p-8 text-center text-sm text-slate-500">
                      No active public notices.
                    </Card>
                  ) : (
                    tenantNotices.map((n) => (
                      <Card key={n.id} className="p-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-sm font-bold text-[#0B1739] dark:text-white">
                                {n.title}
                              </h3>
                              {n.isPinned && <Badge tone="info">Pinned</Badge>}
                            </div>
                            <p className="text-xs text-slate-500">
                              {new Date(n.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                          {n.acknowledgedByMe ? (
                            <Badge tone="success">Acknowledged</Badge>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => handleAcknowledge(n.id)}
                            >
                              Acknowledge
                            </Button>
                          )}
                        </div>
                        <p className="text-sm text-slate-700 dark:text-slate-300">
                          {n.content}
                        </p>
                      </Card>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
