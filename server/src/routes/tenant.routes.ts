import { Router } from "express";
import {
  createTenant,
  getTenants,
  updateTenant,
  endTenancy,
} from "../controllers/tenant.controller";
import {
  adminListTenantDocuments,
  adminGetTenantDocumentUrl,
  adminReviewDocument,
} from "../controllers/document.controller";
import { authenticate, requireAdmin } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate, requireAdmin);

router.post("/", createTenant);
router.get("/", getTenants);
router.patch("/:id", updateTenant);
router.patch("/tenancies/:tenancyId/end", endTenancy);

router.get("/:tenantUserId/documents", adminListTenantDocuments);
router.get("/:tenantUserId/documents/:id/url", adminGetTenantDocumentUrl);
router.patch("/:tenantUserId/documents/:id/review", adminReviewDocument);

export default router;
