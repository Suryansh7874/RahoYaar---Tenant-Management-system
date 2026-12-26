import { Router } from "express";
import {
  getDashboardStats,
  getAdminSettings,
  updateAdminSettings,
  uploadAdminQr,
  removeAdminQr,
  getAdminHouseRules,
  createHouseRule,
  updateHouseRule,
  deleteHouseRule,
} from "../controllers/admin.controller";
import { uploadDocument } from "../middleware/upload.middleware";
import {
  getAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from "../controllers/notification.controller";
import { authenticate, requireAdmin } from "../middleware/auth.middleware";

const router = Router();

router.get("/dashboard", authenticate, requireAdmin, getDashboardStats);
router.get("/settings", authenticate, requireAdmin, getAdminSettings);
router.patch("/settings", authenticate, requireAdmin, updateAdminSettings);
router.post(
  "/settings/qr",
  authenticate,
  requireAdmin,
  uploadDocument.single("file"),
  uploadAdminQr
);
router.delete("/settings/qr", authenticate, requireAdmin, removeAdminQr);

router.get("/house-rules", authenticate, requireAdmin, getAdminHouseRules);
router.post("/house-rules", authenticate, requireAdmin, createHouseRule);
router.patch("/house-rules/:id", authenticate, requireAdmin, updateHouseRule);
router.delete("/house-rules/:id", authenticate, requireAdmin, deleteHouseRule);

router.get("/notifications", authenticate, requireAdmin, getAdminNotifications);
router.patch(
  "/notifications/read-all",
  authenticate,
  requireAdmin,
  markAllAdminNotificationsRead
);
router.patch(
  "/notifications/:id/read",
  authenticate,
  requireAdmin,
  markAdminNotificationRead
);

export default router;
