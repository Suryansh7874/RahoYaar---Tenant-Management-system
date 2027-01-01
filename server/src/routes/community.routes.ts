import { Router } from "express";
import {
  listSubmissions,
  createSubmission,
  getSubmissionPhotoUrl,
  deleteSubmission,
  listNotices,
  createNotice,
  updateNotice,
  acknowledgeNotice,
} from "../controllers/community.controller";
import { authenticate, requireAdmin } from "../middleware/auth.middleware";
import { uploadDocument } from "../middleware/upload.middleware";

const router = Router();

router.use(authenticate);

router.get("/submissions", listSubmissions);
router.post("/submissions", uploadDocument.single("photo"), createSubmission);
router.get("/submissions/:id/photo-url", getSubmissionPhotoUrl);
router.delete("/submissions/:id", requireAdmin, deleteSubmission);

router.get("/notices", listNotices);
router.post("/notices", requireAdmin, createNotice);
router.patch("/notices/:id", requireAdmin, updateNotice);
router.post("/notices/:id/acknowledge", acknowledgeNotice);

export default router;
