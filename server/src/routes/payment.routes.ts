import { Router } from "express";
import {
  getAdminPayments,
  approvePaymentRequest,
  rejectPaymentRequest,
} from "../controllers/payment.controller";
import { authenticate, requireAdmin } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate, requireAdmin);

router.get("/", getAdminPayments);
router.patch("/:id/approve", approvePaymentRequest);
router.patch("/:id/reject", rejectPaymentRequest);

export default router;
