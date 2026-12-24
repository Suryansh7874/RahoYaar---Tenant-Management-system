import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { tenantApi, type TenantDocumentItem } from "../lib/api";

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

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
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

      {/* Upload Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Profile Photo
          </h2>
          <p className="text-xs text-slate-500">
            JPEG or PNG, maximum 5 MB.
          </p>
          <label className="inline-block cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500">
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
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
          <h2 className="text-base font-semibold text-slate-900">
            Aadhaar Document
          </h2>
          <p className="text-xs text-slate-500">
            JPEG, PNG, or PDF, maximum 5 MB.
          </p>
          <label className="inline-block cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500">
            {uploadingType === "AADHAAR"
              ? "Uploading..."
              : "Upload Aadhaar"}
            <input
              type="file"
              accept="image/jpeg,image/png,application/pdf"
              className="hidden"
              disabled={uploadingType !== null}
              onChange={(e) => handleUpload("AADHAAR", e)}
            />
          </label>
        </div>
      </div>

      {/* Uploaded Documents List */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Uploaded Documents
          </h2>
        </div>

        {isLoading ? (
          <div className="p-6 text-sm text-slate-500">
            Loading documents...
          </div>
        ) : documents.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No documents uploaded yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between px-6 py-4"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {doc.documentType === "PROFILE_PHOTO"
                      ? "Profile Photo"
                      : "Aadhaar"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {doc.fileName} • {(doc.fileSize / 1024).toFixed(1)} KB •{" "}
                    {new Date(doc.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleViewDocument(doc.id)}
                  className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
                >
                  View
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
