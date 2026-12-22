
import express from "express";
import cors from "cors";
import helmet from "helmet";
import authRoutes from "./routes/auth.routes";

const app = express();

// Security headers
app.use(helmet());

// Allow frontend requests
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true
}));

// Parse incoming JSON requests
app.use(express.json());
app.use("/api/auth", authRoutes);

// Health check API
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "RahoYaar API is running"
  });
});

export default app;
