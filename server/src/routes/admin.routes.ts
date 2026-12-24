import { Router } from "express";
import {
  getDashboardStats,
  getAdminSettings,
  updateAdminSettings,
} from "../controllers/admin.controller";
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
