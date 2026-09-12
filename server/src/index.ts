import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import apiRouter from "./routes/api.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "TeleGuard AI Express API Server", timestamp: new Date() });
});

// API Routes
app.use("/api", apiRouter);

app.listen(PORT, () => {
  console.log(`====================================================`);
  console.log(`🚀 TeleGuard AI Server running on http://localhost:${PORT}`);
  console.log(`====================================================`);
});
