import { Router } from "express";
import {
  generateInvoice,
  getAdminInvoices,
} from "../controllers/invoice.controller";
import { authenticate, requireAdmin } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate, requireAdmin);

router.post("/generate", generateInvoice);
router.get("/", getAdminInvoices);

export default router;
