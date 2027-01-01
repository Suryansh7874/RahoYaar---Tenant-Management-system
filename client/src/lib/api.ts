const API_BASE_URL =
  import.meta.env.VITE_API_URL
    ?.trim()
    .replace(/\/+$/, "")
    .replace(/\/api$/i, "") || "http://localhost:5000";

export type UserRole = "ADMIN" | "TENANT";

export interface AuthUser {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: UserRole;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  token: string;
  user: AuthUser;
}

export interface ApiMessageResponse {
  success: boolean;
  message: string;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong");
  }

  return data as T;
}

export const authApi = {
  login: (phone: string, password: string) =>
    request<LoginResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ phone, password }),
    }),

  forgotPassword: (email: string) =>
    request<ApiMessageResponse>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),

  resetPassword: (token: string, newPassword: string) =>
    request<ApiMessageResponse>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, newPassword }),
    }),

  me: (token: string) =>
    request<{ success: boolean; user: { userId: string; role: UserRole } }>(
      "/api/auth/me",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    ),
};

export type RoomStatus = "AVAILABLE" | "OCCUPIED" | "MAINTENANCE";

export interface PublicRoom {
  id: string;
  roomNumber: string;
  maxOccupancy: number;
  currentOccupancy: number;
  status: RoomStatus;
}

export interface HouseRuleItem {
  id: string;
  icon: string;
  title: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export const publicApi = {
  getRoomAvailability: () =>
    request<{ success: boolean; message: string; data: PublicRoom[] }>(
      "/api/public/rooms/availability",
      { method: "GET" }
    ),

  getHouseRules: () =>
    request<{ success: boolean; message: string; data: HouseRuleItem[] }>(
      "/api/public/house-rules",
      { method: "GET" }
    ),
};

export interface AdminDashboardStats {
  totalRooms: number;
  occupiedRooms: number;
  availableRooms: number;
  maintenanceRooms: number;
  activeTenants: number;
  formerTenants: number;
  pendingPaymentRequests: number;
  currentMonth: string;
  expectedRentThisMonth: number;
  electricityThisMonth: number;
  collectedThisMonth: number;
  totalOutstanding: number;
  overdueTenants: Array<{
    tenantId: string;
    tenantName: string;
    roomNumber: string;
    outstandingAmount: number;
  }>;
  recentApprovedPayments: Array<{
    id: string;
    tenantName: string;
    roomNumber: string;
    amount: number;
    paymentDate: string;
    paymentMode: string;
  }>;
}

export const adminApi = {
  getDashboard: (token: string) =>
    request<{
      success: boolean;
      message: string;
      data: AdminDashboardStats;
    }>("/api/admin/dashboard", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  getRooms: (token: string) =>
    request<{
      success: boolean;
      message: string;
      data: PublicRoom[];
    }>("/api/admin/rooms", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  createRoom: (
    token: string,
    payload: { roomNumber: string; maxOccupancy: number }
  ) =>
    request<{
      success: boolean;
      message: string;
      data: PublicRoom;
    }>("/api/admin/rooms", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }),

  updateRoom: (
    token: string,
    id: string,
    payload: { roomNumber?: string; maxOccupancy?: number; status?: RoomStatus }
  ) =>
    request<{
      success: boolean;
      message: string;
      data: PublicRoom;
    }>(`/api/admin/rooms/${id}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }),

  getTenants: (token: string, status?: "ACTIVE" | "COMPLETED" | "TERMINATED") =>
    request<{
      success: boolean;
      message: string;
      data: AdminTenant[];
    }>(`/api/admin/tenants${status ? `?status=${status}` : ""}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  createTenant: (
    token: string,
    payload: {
      name: string;
      phone: string;
      email?: string;
      roomId: string;
      joiningDate: string;
      occupancyCount: number;
      monthlyRent?: number;
      securityDeposit?: number;
    }
  ) =>
    request<{
      success: boolean;
      message: string;
      data: {
        tenant: AuthUser;
        temporaryCredentials: {
          phone: string;
          temporaryPassword: string;
        };
      };
    }>("/api/admin/tenants", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }),

  updateTenant: (
    token: string,
    id: string,
    payload: { name?: string; phone?: string; email?: string | null }
  ) =>
    request<{
      success: boolean;
      message: string;
      data: AuthUser;
    }>(`/api/admin/tenants/${id}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }),

  endTenancy: (
    token: string,
    tenancyId: string,
    payload?: { status?: "COMPLETED" | "TERMINATED"; leavingDate?: string }
  ) =>
    request<{
      success: boolean;
      message: string;
    }>(`/api/admin/tenants/tenancies/${tenancyId}/end`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload ?? {}),
    }),

  getTenantDocuments: (token: string, tenantUserId: string) =>
    request<{
      success: boolean;
      message: string;
      data: TenantDocumentItem[];
    }>(`/api/admin/tenants/${tenantUserId}/documents`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  getTenantDocumentUrl: (token: string, tenantUserId: string, docId: string) =>
    request<{
      success: boolean;
      message: string;
      data: { signedUrl: string; expiresIn: number };
    }>(`/api/admin/tenants/${tenantUserId}/documents/${docId}/url`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  reviewTenantDocument: (
    token: string,
    tenantUserId: string,
    docId: string,
    payload: { status: "APPROVED" | "REJECTED"; rejectionReason?: string }
  ) =>
    request<{
      success: boolean;
      message: string;
      data: TenantDocumentItem;
    }>(`/api/admin/tenants/${tenantUserId}/documents/${docId}/review`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }),

  getInvoices: (token: string) =>
    request<{
      success: boolean;
      message: string;
      data: AdminInvoice[];
    }>("/api/admin/invoices?limit=100", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  getPayments: (
    token: string,
    status?: "PENDING" | "APPROVED" | "REJECTED"
  ) =>
    request<{
      success: boolean;
      message: string;
      data: AdminPaymentRequest[];
    }>(`/api/admin/payments${status ? `?status=${status}` : ""}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  approvePayment: (token: string, id: string) =>
    request<{
      success: boolean;
      message: string;
    }>(`/api/admin/payments/${id}/approve`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  rejectPayment: (token: string, id: string, rejectionReason: string) =>
    request<{
      success: boolean;
      message: string;
    }>(`/api/admin/payments/${id}/reject`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ rejectionReason }),
    }),

  getNotifications: (token: string, unreadOnly = false) =>
    request<{
      success: boolean;
      message: string;
      data: {
        notifications: NotificationItem[];
        unreadCount: number;
      };
    }>(`/api/admin/notifications?limit=100${unreadOnly ? "&unreadOnly=true" : ""}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  markNotificationRead: (token: string, id: string) =>
    request<{
      success: boolean;
      message: string;
    }>(`/api/admin/notifications/${id}/read`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  markAllNotificationsRead: (token: string) =>
    request<{
      success: boolean;
      message: string;
    }>("/api/admin/notifications/read-all", {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  getSettings: (token: string) =>
    request<{
      success: boolean;
      message: string;
      data: AdminSettingsData;
    }>("/api/admin/settings", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  updateSettings: (
    token: string,
    payload: {
      payeeName?: string;
      upiId?: string;
      contactPhone?: string;
      contactEmail?: string;
      paymentInstructions?: string;
    }
  ) =>
    request<{
      success: boolean;
      message: string;
      data: AdminSettingsData;
    }>("/api/admin/settings", {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    }),

  uploadQr: async (token: string, file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch(`${API_BASE_URL}/api/admin/settings/qr`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to upload QR image");
    }
    return data as {
      success: boolean;
      message: string;
      data: AdminSettingsData;
    };
  },

  removeQr: (token: string) =>
    request<{
      success: boolean;
      message: string;
      data: AdminSettingsData;
    }>("/api/admin/settings/qr", {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }),

  getHouseRules: (token: string) =>
    request<{
      success: boolean;
      message: string;
      data: HouseRuleItem[];
    }>("/api/admin/house-rules", {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    }),

  createHouseRule: (
    token: string,
    payload: { title: string; description: string; icon?: string }
  ) =>
    request<{
      success: boolean;
      message: string;
      data: HouseRuleItem;
    }>("/api/admin/house-rules", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  updateHouseRule: (
    token: string,
    id: string,
    payload: { title?: string; description?: string; icon?: string; isActive?: boolean }
  ) =>
    request<{
      success: boolean;
      message: string;
      data: HouseRuleItem;
    }>(`/api/admin/house-rules/${id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  deleteHouseRule: (token: string, id: string) =>
    request<{
      success: boolean;
      message: string;
    }>(`/api/admin/house-rules/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }),
};

export interface AdminSettingsData {
  id: string;
  upiId: string | null;
  payeeName: string | null;
  upiQrFileKey: string | null;
  qrUrl?: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  paymentInstructions: string | null;
}

export interface TenantInvoiceItem {
  id: string;
  tenancyId: string;
  billingMonth: string;
  rentAmount: string;
  amountPaid: string;
  dueDate: string;
  status: InvoiceStatus;
  tenancy: {
    id: string;
    status: string;
    room: {
      id: string;
      roomNumber: string;
    };
  };
  payments?: Array<{
    id: string;
    amount: string;
    paymentDate: string;
    paymentMode: string;
    referenceNumber: string | null;
  }>;
}

export interface TenantLedgerEntry {
  id: string;
  tenancyId: string;
  paymentId: string | null;
  entryType: string;
  debit: number;
  credit: number;
  description: string;
  entryDate: string;
  createdAt: string;
  runningBalance: number;
}

export interface MonthlyBillItem {
  id: string;
  tenancyId: string;
  billingMonth: string;
  rentAmount: string;
  meterReading: string | null;
  electricityAmount: string;
  totalAmount: string;
  amountPaid: string;
  dueDate: string;
  status: InvoiceStatus;
}

export interface TenantPaymentItem {
  id: string;
  tenancyId: string;
  monthlyBillId?: string | null;
  amount: string;
  paymentDate: string;
  paymentMode: "UPI" | "CASH" | "BANK_TRANSFER" | "OTHER";
  utrNumber: string | null;
  remarks: string | null;
  status: PaymentRequestStatus;
  rejectionReason?: string | null;
  createdAt: string;
  tenancy: {
    id: string;
    room: {
      id: string;
      roomNumber: string;
    };
  };
  monthlyBill?: MonthlyBillItem | null;
}

export interface TenantProfileData {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  tenantProfile: {
    id: string;
    dateOfBirth: string | null;
    gender: string | null;
    currentAddress: string | null;
    permanentAddress: string | null;
    educationLevel: string | null;
    collegeName: string | null;
    course: string | null;
    branch: string | null;
    studyYear: string | null;
    graduationYear: number | null;
    examPreparation: string | null;
    coachingName: string | null;
    parentDetails: {
      fatherName: string | null;
      fatherPhone: string | null;
      motherName: string | null;
      motherPhone: string | null;
      guardianName: string | null;
      guardianPhone: string | null;
      permanentAddress: string | null;
    } | null;
  } | null;
}

export const tenantApi = {
  getProfile: (token: string) =>
    request<{
      success: boolean;
      message: string;
      data: TenantProfileData;
    }>("/api/tenant/profile", {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    }),

  updateProfile: (token: string, payload: Record<string, unknown>) =>
    request<{
      success: boolean;
      message: string;
    }>("/api/tenant/profile", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  getDocuments: (token: string) =>
    request<{
      success: boolean;
      message: string;
      data: TenantDocumentItem[];
    }>("/api/tenant/documents", {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    }),

  uploadDocument: async (
    token: string,
    type: "PROFILE_PHOTO" | "AADHAAR",
    file: File
  ) => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(
      `${API_BASE_URL}/api/tenant/documents/${type}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to upload document");
    }
    return data as {
      success: boolean;
      message: string;
      data: TenantDocumentItem;
    };
  },

  getDocumentUrl: (token: string, docId: string) =>
    request<{
      success: boolean;
      message: string;
      data: { signedUrl: string; expiresIn: number };
    }>(`/api/tenant/documents/${docId}/url`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    }),

  deleteDocument: (token: string, docId: string) =>
    request<{
      success: boolean;
      message: string;
    }>(`/api/tenant/documents/${docId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }),

  getLedger: (token: string) =>
    request<{
      success: boolean;
      message: string;
      data: {
        currentBalance: number;
        entries: TenantLedgerEntry[];
      };
    }>("/api/tenant/ledger?limit=50", {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    }),

  getPaymentSettings: (token: string) =>
    request<{
      success: boolean;
      message: string;
      data: {
        payeeName: string | null;
        upiId: string | null;
        paymentInstructions: string | null;
        qrUrl: string | null;
      };
    }>("/api/tenant/payment-settings", {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    }),

  getBillingSummary: (token: string) =>
    request<{
      success: boolean;
      message: string;
      data: {
        tenancy: {
          id: string;
          monthlyRent: string;
          rentDueDay: number;
          room: {
            id: string;
            roomNumber: string;
          };
        } | null;
        currentMonth: string;
        monthlyBill: MonthlyBillItem | null;
      };
    }>("/api/tenant/billing-summary", {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    }),

  getPayments: (token: string) =>
    request<{
      success: boolean;
      message: string;
      data: TenantPaymentItem[];
    }>("/api/tenant/payments", {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    }),

  submitPayment: (
    token: string,
    payload: {
      tenancyId: string;
      amount: number;
      paymentDate: string;
      paymentMode: "UPI" | "CASH" | "BANK_TRANSFER" | "OTHER";
      utrNumber?: string;
      remarks?: string;
      billingMonth?: string;
      meterReading?: number;
      electricityAmount?: number;
    }
  ) =>
    request<{
      success: boolean;
      message: string;
      data: TenantPaymentItem;
    }>("/api/tenant/payments", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  getNotifications: (token: string, unreadOnly = false) =>
    request<{
      success: boolean;
      message: string;
      data: {
        notifications: NotificationItem[];
        unreadCount: number;
      };
    }>(
      `/api/tenant/notifications?limit=50${unreadOnly ? "&unreadOnly=true" : ""}`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      }
    ),

  markNotificationRead: (token: string, id: string) =>
    request<{
      success: boolean;
      message: string;
    }>(`/api/tenant/notifications/${id}/read`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    }),

  markAllNotificationsRead: (token: string) =>
    request<{
      success: boolean;
      message: string;
    }>("/api/tenant/notifications/read-all", {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    }),
};

export interface NotificationItem {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export type PaymentRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface AdminPaymentRequest {
  id: string;
  tenancyId: string;
  amount: string;
  paymentDate: string;
  paymentMode: "UPI" | "CASH" | "BANK_TRANSFER" | "OTHER";
  utrNumber: string | null;
  remarks: string | null;
  status: PaymentRequestStatus;
  reviewedAt: string | null;
  reviewedBy: string | null;
  rejectionReason: string | null;
  createdAt: string;
  tenancy: {
    id: string;
    status: string;
    tenant: {
      id: string;
      name: string;
      phone: string;
      email: string | null;
    };
    room: {
      id: string;
      roomNumber: string;
    };
  };
  monthlyBill?: MonthlyBillItem | null;
}

export type InvoiceStatus = "UNPAID" | "PARTIALLY_PAID" | "PAID" | "OVERDUE";

export interface AdminInvoice {
  id: string;
  tenancyId: string;
  billingMonth: string;
  rentAmount: string;
  amountPaid: string;
  dueDate: string;
  status: InvoiceStatus;
  tenancy: {
    id: string;
    status: string;
    tenant: {
      id: string;
      name: string;
      phone: string;
      email: string | null;
    };
    room: {
      id: string;
      roomNumber: string;
    };
  };
  payments: Array<{
    id: string;
    amount: string;
    paymentDate: string;
    paymentMode: string;
    referenceNumber: string | null;
  }>;
}

export type DocumentStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface TenantDocumentItem {
  id: string;
  documentType: "PROFILE_PHOTO" | "AADHAAR";
  fileName: string;
  mimeType: string;
  fileSize: number;
  status: DocumentStatus;
  rejectionReason: string | null;
  createdAt: string;
}

export interface AdminTenant {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: UserRole;
  status: string;
  createdAt: string;
  tenantProfile: {
    id: string;
    dateOfBirth: string | null;
    gender: string | null;
    currentAddress: string | null;
    permanentAddress: string | null;
    educationLevel: string | null;
    collegeName: string | null;
    course: string | null;
    branch: string | null;
    studyYear: string | null;
    graduationYear: number | null;
    examPreparation: string | null;
    coachingName: string | null;
    parentDetails: {
      fatherName: string | null;
      fatherPhone: string | null;
      motherName: string | null;
      motherPhone: string | null;
      guardianName: string | null;
      guardianPhone: string | null;
      permanentAddress: string | null;
    } | null;
  } | null;
  tenancies: Array<{
    id: string;
    joiningDate: string;
    leavingDate: string | null;
    occupancyCount: number;
    monthlyRent: string;
    rentDueDay: number;
    status: "ACTIVE" | "COMPLETED" | "TERMINATED";
    room: PublicRoom;
    securityDeposit: {
      id: string;
      amount: string;
      amountPaid: string;
      amountRefunded: string;
      notes: string | null;
    } | null;
  }>;
}

export interface CommunitySubmissionItem {
  id: string;
  type: "SUGGESTION" | "MAINTENANCE";
  title: string;
  description: string;
  category: string | null;
  photoFileKey: string | null;
  createdAt: string;
  user: {
    id: string;
    name: string;
  };
}

export interface TenantNoticeItem {
  id: string;
  title: string;
  content: string;
  isPinned: boolean;
  expiresAt: string | null;
  createdAt: string;
  acknowledgedByMe: boolean;
  acknowledgedAt: string | null;
}

export interface AdminNoticeItem {
  id: string;
  title: string;
  content: string;
  isPublished: boolean;
  isPinned: boolean;
  isArchived: boolean;
  expiresAt: string | null;
  createdAt: string;
  acknowledgedTenants: Array<{
    id: string;
    name: string;
    acknowledgedAt: string;
  }>;
  unacknowledgedTenants: Array<{
    id: string;
    name: string;
  }>;
}

export const communityApi = {
  listSubmissions: (token: string, type?: "SUGGESTION" | "MAINTENANCE") =>
    request<{
      success: boolean;
      message: string;
      data: CommunitySubmissionItem[];
    }>(`/api/community/submissions${type ? `?type=${type}` : ""}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    }),

  createSubmission: async (
    token: string,
    payload: {
      type: "SUGGESTION" | "MAINTENANCE";
      title: string;
      description: string;
      category?: string;
      photo?: File;
    }
  ) => {
    const formData = new FormData();
    formData.append("type", payload.type);
    formData.append("title", payload.title);
    formData.append("description", payload.description);
    if (payload.category) formData.append("category", payload.category);
    if (payload.photo) formData.append("photo", payload.photo);

    const response = await fetch(`${API_BASE_URL}/api/community/submissions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || "Failed to create submission");
    }
    return data as {
      success: boolean;
      message: string;
      data: CommunitySubmissionItem;
    };
  },

  getSubmissionPhotoUrl: (token: string, id: string) =>
    request<{
      success: boolean;
      message: string;
      data: { signedUrl: string; expiresIn: number };
    }>(`/api/community/submissions/${id}/photo-url`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    }),

  deleteSubmission: (token: string, id: string) =>
    request<{
      success: boolean;
      message: string;
    }>(`/api/community/submissions/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    }),

  listNotices: <T = TenantNoticeItem[] | AdminNoticeItem[]>(token: string) =>
    request<{
      success: boolean;
      message: string;
      data: T;
    }>("/api/community/notices", {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    }),

  createNotice: (
    token: string,
    payload: {
      title: string;
      content: string;
      isPublished: boolean;
      isPinned: boolean;
      expiresAt?: string;
    }
  ) =>
    request<{
      success: boolean;
      message: string;
    }>("/api/community/notices", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  updateNotice: (
    token: string,
    id: string,
    payload: {
      title?: string;
      content?: string;
      isPublished?: boolean;
      isPinned?: boolean;
      isArchived?: boolean;
    }
  ) =>
    request<{
      success: boolean;
      message: string;
    }>(`/api/community/notices/${id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    }),

  acknowledgeNotice: (token: string, id: string) =>
    request<{
      success: boolean;
      message: string;
    }>(`/api/community/notices/${id}/acknowledge`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }),
};
