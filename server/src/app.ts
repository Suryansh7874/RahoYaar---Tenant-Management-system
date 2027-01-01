
import express from "express";
import cors from "cors";
import helmet from "helmet";
import authRoutes from "./routes/auth.routes";
import adminRoutes from "./routes/admin.routes";
import roomRoutes from "./routes/room.routes";
import tenantRoutes from "./routes/tenant.routes";
import tenantProfileRoutes from "./routes/tenantProfile.routes";
import paymentRoutes from "./routes/payment.routes";
import communityRoutes from "./routes/community.routes";
import { getPublicRoomAvailability } from "./controllers/room.controller";
import { getPublicHouseRules } from "./controllers/admin.controller";

const app = express();

// Trust Render's reverse proxy so express-rate-limit reads client IP accurately
app.set("trust proxy", 1);

// Security headers
app.use(helmet());


// Allow frontend requests
const allowedOrigins: string[] = [
  "http://localhost:5173",
  process.env.FRONTEND_URL
].filter((origin): origin is string => Boolean(origin));

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));


// Parse incoming JSON requests
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin/rooms", roomRoutes);
app.use("/api/admin/tenants", tenantRoutes);
app.use("/api/tenant", tenantProfileRoutes);
app.use("/api/admin/payments", paymentRoutes);
app.use("/api/community", communityRoutes);

app.get("/api/public/rooms/availability", getPublicRoomAvailability);
app.get("/api/public/house-rules", getPublicHouseRules);

// Health check API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "RahoYaar API is running"
  });
});

export default app;
