import { Router } from "express";
import {
  getTenantProfile,
  updateTenantProfile,
} from "../controllers/tenantProfile.controller";
import {
  uploadTenantDocument,
  listOwnDocuments,
  getOwnDocumentUrl,
  deleteOwnDocument,
} from "../controllers/document.controller";
import { getTenantLedger } from "../controllers/invoice.controller";
import {
  submitPaymentRequest,
  getTenantPayments,
  getTenantBillingSummary,
} from "../controllers/payment.controller";
import { getTenantPaymentSettings } from "../controllers/admin.controller";
import {
  getTenantNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../controllers/notification.controller";
import { authenticate } from "../middleware/auth.middleware";
import { uploadDocument } from "../middleware/upload.middleware";

const router = Router();

router.use(authenticate);

router.get("/profile", getTenantProfile);
router.patch("/profile", updateTenantProfile);

router.post(
  "/documents/:type",
  uploadDocument.single("file"),
  uploadTenantDocument
);
router.get("/documents", listOwnDocuments);
router.get("/documents/:id/url", getOwnDocumentUrl);
router.delete("/documents/:id", deleteOwnDocument);

router.get("/ledger", getTenantLedger);

router.get("/billing-summary", getTenantBillingSummary);
router.get("/payment-settings", getTenantPaymentSettings);
router.post("/payments", submitPaymentRequest);
router.get("/payments", getTenantPayments);

router.get("/notifications", getTenantNotifications);
router.patch("/notifications/read-all", markAllNotificationsRead);
router.patch("/notifications/:id/read", markNotificationRead);

export default router;
