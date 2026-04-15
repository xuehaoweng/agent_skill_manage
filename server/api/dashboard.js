import { Router } from "express";
import { join } from "path";
import db from "../db/index.js";

const router = Router();

router.get("/", (req, res) => {
  try {
    const totalSkills = db
      .prepare("SELECT COUNT(*) as count FROM skills")
      .get();
    const skillsByAgent = db
      .prepare(
        `
      SELECT a.name, a.type, COUNT(s.id) as count
      FROM agents a
      LEFT JOIN skills s ON a.id = s.agent_id
      GROUP BY a.id
    `,
      )
      .all();
    const lastScan = db
      .prepare(
        `
      SELECT a.name, sh.scanned_at, sh.skills_found
      FROM scan_history sh
      JOIN agents a ON sh.agent_id = a.id
      ORDER BY sh.scanned_at DESC
      LIMIT 10
    `,
      )
      .all();
    const healthStats = db
      .prepare(
        `
      SELECT
        SUM(CASE WHEN s.content_hash IS NOT NULL THEN 1 ELSE 0 END) as ok,
        SUM(CASE WHEN s.content_hash IS NULL THEN 1 ELSE 0 END) as missing
      FROM skills s
    `,
      )
      .get();

    res.json({
      success: true,
      data: {
        totalSkills: totalSkills.count,
        skillsByAgent,
        lastScan,
        healthStats,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
