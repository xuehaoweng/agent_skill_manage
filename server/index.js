import express from "express";
import cors from "cors";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import skillsRouter from "./api/skills.js";
import scanRouter from "./api/scan.js";
import healthRouter from "./api/health.js";
import dashboardRouter from "./api/dashboard.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// API routes
app.use("/api/skills", skillsRouter);
app.use("/api/scan", scanRouter);
app.use("/api/health", healthRouter);
app.use("/api/dashboard", dashboardRouter);

// Serve static files from dist/
const distPath = join(__dirname, "../dist");
app.use(express.static(distPath));

// SPA fallback
app.get("*", (req, res) => {
  if (!req.path.startsWith("/api")) {
    res.sendFile(join(distPath, "index.html"));
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Skill Manager running on http://0.0.0.0:${PORT}`);
});
