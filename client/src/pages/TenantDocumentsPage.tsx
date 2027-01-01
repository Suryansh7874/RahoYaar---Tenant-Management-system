import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { tenantApi, type TenantDocumentItem } from "../lib/api";
import { Badge, Button, Card } from "../components/ui";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function TenantDocumentsPage() {
  const { token } = useAuth();
  const [documents, setDocuments] = useState<TenantDocumentItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uploadingType, setUploadingType] = useState<
    "PROFILE_PHOTO" | "AADHAAR" | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const fetchDocuments = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await tenantApi.getDocuments(token);
      setDocuments(res.data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load documents."
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleUpload = async (
    type: "PROFILE_PHOTO" | "AADHAAR",
    e: ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !token) return;

    setError(null);
    setSuccessMessage(null);

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError("File size must be 5 MB or less.");
      return;
    }

    const allowedTypes =
      type === "PROFILE_PHOTO"
        ? ["image/jpeg", "image/png"]
        : ["image/jpeg", "image/png", "application/pdf"];

    if (!allowedTypes.includes(file.type)) {
      setError(
        type === "PROFILE_PHOTO"
          ? "Profile photo must be a JPEG or PNG image."
          : "Aadhaar must be a JPEG, PNG, or PDF file."
      );
      return;
    }

    if (
      !window.confirm(
        `Upload "${file.name}" as your ${
          type === "PROFILE_PHOTO" ? "Profile Photo" : "Aadhaar Document"
        }?`
      )
    ) {
      return;
    }

    setUploadingType(type);
    try {
      const res = await tenantApi.uploadDocument(token, type, file);
      setSuccessMessage(res.message);
      await fetchDocuments();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upload document."
      );
    } finally {
      setUploadingType(null);
    }
  };

  const handleViewDocument = async (docId: string) => {
    if (!token) return;
    setError(null);
    try {
      const res = await tenantApi.getDocumentUrl(token, docId);
      window.open(res.data.signedUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to open document."
      );
    }
  };

  const handleDeleteDocument = async (doc: TenantDocumentItem) => {
    if (!token) return;
    if (!window.confirm(`Delete "${doc.fileName}"? This cannot be undone.`)) {
      return;
    }
    setError(null);
    setSuccessMessage(null);
    try {
      const res = await tenantApi.deleteDocument(token, doc.id);
      setSuccessMessage(res.message);
      await fetchDocuments();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete document."
      );
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0B1739]">
          Documents
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Upload and view your Profile Photo and Aadhaar document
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="p-6 space-y-3">
          <h2 className="text-base font-semibold text-[#0B1739]">
            Profile Photo
          </h2>
          <p className="text-xs text-slate-500">JPEG or PNG, maximum 5 MB.</p>
          <label className="inline-block cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors">
            {uploadingType === "PROFILE_PHOTO"
              ? "Uploading..."
              : "Upload Profile Photo"}
            <input
              type="file"
              accept="image/jpeg,image/png"
              className="hidden"
              disabled={uploadingType !== null}
              onChange={(e) => handleUpload("PROFILE_PHOTO", e)}
            />
          </label>
        </Card>

        <Card className="p-6 space-y-3">
          <h2 className="text-base font-semibold text-[#0B1739]">
            Aadhaar Document
          </h2>
          <p className="text-xs text-slate-500">
            JPEG, PNG, or PDF, maximum 5 MB.
          </p>
          <label className="inline-block cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors">
            {uploadingType === "AADHAAR" ? "Uploading..." : "Upload Aadhaar"}
            <input
              type="file"
              accept="image/jpeg,image/png,application/pdf"
              className="hidden"
              disabled={uploadingType !== null}
              onChange={(e) => handleUpload("AADHAAR", e)}
            />
          </label>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-[#0B1739]">
            Uploaded Documents
          </h2>
        </div>

        {isLoading ? (
          <div className="p-6 text-sm text-slate-500">Loading documents...</div>
        ) : documents.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No documents uploaded yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-4 px-6 py-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#0B1739] dark:text-white">
                      {doc.documentType === "PROFILE_PHOTO"
                        ? "Profile Photo"
                        : "Aadhaar"}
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
                  <p className="truncate text-xs text-slate-500">
                    {doc.fileName} • {(doc.fileSize / 1024).toFixed(1)} KB •{" "}
                    {new Date(doc.createdAt).toLocaleDateString()}
                  </p>
                  {doc.rejectionReason && (
                    <p className="text-xs text-rose-700 dark:text-rose-400">
                      Rejection reason: {doc.rejectionReason}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleViewDocument(doc.id)}
                  >
                    View
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => handleDeleteDocument(doc)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
