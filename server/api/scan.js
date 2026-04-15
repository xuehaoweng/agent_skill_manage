import { Router } from "express";
import db from "../db/index.js";
import { scanAgent, scanAllAgents } from "../scanner/index.js";

const router = Router();

router.post("/", (req, res) => {
  try {
    const results = scanAllAgents();
    res.json({ success: true, data: results });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post("/:agentType", (req, res) => {
  try {
    const agent = db
      .prepare("SELECT * FROM agents WHERE type = ?")
      .get(req.params.agentType);
    if (!agent)
      return res.status(404).json({ success: false, error: "Agent not found" });
    const result = scanAgent(agent.id, agent.skills_dir);
    res.json({ success: true, data: { agent: agent.name, ...result } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
