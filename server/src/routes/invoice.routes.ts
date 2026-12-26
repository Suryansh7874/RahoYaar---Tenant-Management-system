import { Router } from "express";
import { getAdminInvoices } from "../controllers/invoice.controller";
import { authenticate, requireAdmin } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate, requireAdmin);

router.get("/", getAdminInvoices);

export default router;
