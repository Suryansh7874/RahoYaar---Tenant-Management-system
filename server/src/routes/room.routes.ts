import { Router } from "express";
import {
  getRooms,
  createRoom,
  updateRoom,
} from "../controllers/room.controller";
import { authenticate, requireAdmin } from "../middleware/auth.middleware";

const router = Router();

router.use(authenticate, requireAdmin);

router.get("/", getRooms);
router.post("/", createRoom);
router.patch("/:id", updateRoom);

export default router;
