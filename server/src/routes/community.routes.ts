import { Router } from "express";
import {
  listSubmissions,
  createSubmission,
  deleteSubmission,
  listNotices,
  createNotice,
  updateNotice,
  acknowledgeNotice,
} from "../controllers/community.controller";
import { authenticate, requireAdmin } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate);

router.get("/submissions", listSubmissions);
router.post("/submissions", createSubmission);
router.delete("/submissions/:id", requireAdmin, deleteSubmission);

router.get("/notices", listNotices);
router.post("/notices", requireAdmin, createNotice);
router.patch("/notices/:id", requireAdmin, updateNotice);
router.post("/notices/:id/acknowledge", acknowledgeNotice);

export default router;
