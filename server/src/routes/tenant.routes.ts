import { Router } from "express";
import { createTenant, getTenants } from "../controllers/tenant.controller";
import {
  adminListTenantDocuments,
  adminGetTenantDocumentUrl,
} from "../controllers/document.controller";
import { authenticate, requireAdmin } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate, requireAdmin);

router.post("/", createTenant);
router.get("/", getTenants);

router.get("/:tenantUserId/documents", adminListTenantDocuments);
router.get("/:tenantUserId/documents/:id/url", adminGetTenantDocumentUrl);

export default router;
