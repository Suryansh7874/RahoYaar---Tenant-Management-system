const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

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

export const publicApi = {
  getRoomAvailability: () =>
    request<{ success: boolean; message: string; data: PublicRoom[] }>(
      "/api/public/rooms/availability",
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
};
