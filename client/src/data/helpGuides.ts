export interface HelpGuide {
  id: string;
  title: string;
  category: string;
  keywords: string[];
  steps: string[];
  note?: string;
}

export const TENANT_GUIDES: HelpGuide[] = [
  {
    id: "tenant-profile",
    title: "Updating Your Profile & Guardian Details",
    category: "Account & Profile",
    keywords: ["profile", "dob", "address", "education", "guardian", "parent"],
    steps: [
      "Open My Profile from the sidebar.",
      "Review your read-only account details (Name, Phone, Email).",
      "Fill in or update your Personal Details, Education & Exam Preparation, and Parent/Guardian Details.",
      "Click Save Profile to persist your changes.",
    ],
  },
  {
    id: "tenant-documents",
    title: "Uploading & Viewing Documents",
    category: "Documents",
    keywords: ["document", "aadhaar", "photo", "upload", "signed url"],
    steps: [
      "Go to Documents from the sidebar.",
      "Upload your Profile Photo (JPEG/PNG, max 5 MB) or Aadhaar (JPEG/PNG/PDF, max 5 MB).",
      "Click View next to any uploaded document to open a temporary 60-second signed link.",
    ],
  },
  {
    id: "tenant-monthly-bill",
    title: "Understanding Monthly Bills, Rent & Electricity",
    category: "Billing & Payments",
    keywords: ["monthly bill", "rent", "electricity", "meter reading", "payable"],
    steps: [
      "Open Submit Payment from the sidebar to view your current month's Billing Summary.",
      "Your Fixed Rent is automatically set from your active tenancy.",
      "On your first payment request for the month, enter your Meter Reading (optional) and Electricity Bill Amount.",
      "After your first request is submitted, the monthly bill snapshot is locked and reused for any remaining partial payments.",
    ],
  },
  {
    id: "tenant-submit-payment",
    title: "Submitting Payment Requests & Using UPI/UTR",
    category: "Billing & Payments",
    keywords: ["payment", "upi", "qr", "utr", "cash", "bank transfer", "partial"],
    steps: [
      "Check the Payment Instructions card on Submit Payment for the admin's Payee Name, UPI ID, and QR code.",
      "Complete your transfer using UPI, Bank Transfer, or Cash.",
      "Enter the payment amount (up to the outstanding balance), date, payment mode, and UTR/reference number.",
      "Click Submit Payment. Only one PENDING request is allowed per monthly bill at a time.",
    ],
  },
  {
    id: "tenant-payment-status",
    title: "Payment Approval, Rejection & Receipts",
    category: "Billing & Payments",
    keywords: ["approved", "rejected", "receipt", "pdf", "download"],
    steps: [
      "Track your requests in the Payment Request History table on Submit Payment.",
      "If rejected, review the Rejection Reason and submit a corrected request.",
      "Once approved, click Download Receipt to save your on-demand PDF payment receipt.",
    ],
  },
  {
    id: "tenant-ledger",
    title: "Understanding Your Ledger & Outstanding Balance",
    category: "Billing & Payments",
    keywords: ["ledger", "balance", "debit", "credit", "history"],
    steps: [
      "Open Rent & Ledger from the sidebar.",
      "View your Current Balance at the top right, Approved Payment History, and Account Ledger entries.",
      "Approved payments appear as credits that reduce your running balance.",
    ],
  },
  {
    id: "tenant-notifications",
    title: "Viewing Notifications & Rent Reminders",
    category: "Notifications",
    keywords: ["notification", "bell", "reminder", "unread", "overdue"],
    steps: [
      "Click the Notification Bell in the header or open Notifications from the sidebar.",
      "Filter by All or Unread, mark individual items as read, or click Mark All as Read.",
    ],
  },
  {
    id: "tenant-house-rules",
    title: "Reading Hostel Living Rules",
    category: "Community & Rules",
    keywords: ["rules", "house rules", "living rules", "landing page"],
    steps: [
      "All active Hostel Living Rules are published on the public RahoYaar landing page under Hostel Living Rules.",
    ],
  },
  {
    id: "tenant-community-upcoming",
    title: "Public Notices, Suggestions & Maintenance Requests",
    category: "Community & Rules",
    keywords: ["notices", "suggestions", "maintenance", "community", "acknowledge"],
    steps: [
      "Public Notices, Suggestions, and Maintenance Requests are planned for an upcoming Community module.",
    ],
    note: "This feature is not yet available in the current version.",
  },
];

export const ADMIN_GUIDES: HelpGuide[] = [
  {
    id: "admin-rooms",
    title: "Managing Rooms & Capacity",
    category: "Rooms & Tenants",
    keywords: ["room", "occupancy", "available", "maintenance", "capacity"],
    steps: [
      "Open Rooms from the sidebar.",
      "Use Add Room to create a room with a unique room number and maximum occupancy (1–3).",
      "Click Edit on any room to update its number, capacity, or status (rooms with active tenants cannot be marked AVAILABLE or MAINTENANCE).",
    ],
  },
  {
    id: "admin-tenants",
    title: "Adding, Editing & Ending Tenancies",
    category: "Rooms & Tenants",
    keywords: ["tenant", "add tenant", "end tenancy", "former", "credentials"],
    steps: [
      "Open Tenants from the sidebar and click Add Tenant.",
      "Fill in name, phone, room, joining date, occupancy count, monthly rent, and optional security deposit, then share the generated temporary credentials securely.",
      "Use View to inspect personal/education/guardian details and documents, Edit to update contact info, or End Tenancy to close an active stay while preserving history.",
    ],
  },
  {
    id: "admin-documents",
    title: "Viewing Tenant Documents",
    category: "Rooms & Tenants",
    keywords: ["documents", "aadhaar", "photo", "signed url"],
    steps: [
      "Open Tenants and click View on a tenant.",
      "Scroll to Documents and click View to open a 60-second signed download URL for their Profile Photo or Aadhaar.",
    ],
  },
  {
    id: "admin-payments",
    title: "Reviewing, Approving & Rejecting Payments",
    category: "Billing & Payments",
    keywords: ["approve", "reject", "payment", "partial", "receipt", "monthly bill"],
    steps: [
      "Open Payments from the sidebar and filter by Pending, Approved, or Rejected.",
      "Click View to inspect the MonthlyBill snapshot (rent, meter reading, electricity, total, paid, remaining) and UTR.",
      "Click Approve (with confirmation) to credit the MonthlyBill and ledger, or Reject with a required reason.",
      "Click Receipt on any approved payment to download its PDF receipt.",
    ],
  },
  {
    id: "admin-settings",
    title: "Configuring Payment QR, Instructions & House Rules",
    category: "Settings & Rules",
    keywords: ["settings", "upi", "qr", "instructions", "house rules"],
    steps: [
      "Open Settings from the sidebar.",
      "Update Hostel/Payee Name, Contact Phone/Email, UPI ID, and Payment Instructions, then click Save Settings.",
      "Upload, replace, or remove the UPI QR Code image (JPEG/PNG).",
      "Under Hostel Living Rules, add new rules, edit existing ones, or delete rules—changes immediately reflect on the public landing page.",
    ],
  },
  {
    id: "admin-community-upcoming",
    title: "Managing Suggestions, Maintenance & Public Notices",
    category: "Community",
    keywords: ["suggestions", "maintenance", "notices", "pin", "archive", "acknowledgement"],
    steps: [
      "Community management (Suggestions, Maintenance Requests, and Public Notices with acknowledgements) is planned for an upcoming release.",
    ],
    note: "This feature is not yet available in the current version.",
  },
];
