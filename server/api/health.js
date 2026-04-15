import { Router } from "express";
import db from "../db/index.js";
import { existsSync } from "fs";

const router = Router();

function checkSkill(skill) {
  const issues = [];
  if (!existsSync(skill.path)) {
    issues.push({
      severity: "error",
      message: `File not found: ${skill.path}`,
    });
  }
  if (!skill.description) {
    issues.push({
      severity: "warning",
      message: `${skill.name}: Missing description`,
    });
  }
  if (skill.is_symlink && skill.link_target && !existsSync(skill.link_target)) {
    issues.push({
      severity: "error",
      message: `${skill.name}: Broken symlink target`,
    });
  }
  return issues;
}

router.get("/", (req, res) => {
  try {
    const skills = db
      .prepare(
        "SELECT s.*, a.name as agent_name FROM skills s JOIN agents a ON s.agent_id = a.id",
      )
      .all();
    const allIssues = [];
    for (const skill of skills) {
      const issues = checkSkill(skill);
      allIssues.push(
        ...issues.map((i) => ({
          ...i,
          skill: skill.name,
          agent: skill.agent_name,
        })),
      );
    }
    res.json({ success: true, data: allIssues });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get("/:agentType", (req, res) => {
  try {
    const agent = db
      .prepare("SELECT * FROM agents WHERE type = ?")
      .get(req.params.agentType);
    if (!agent)
      return res.status(404).json({ success: false, error: "Agent not found" });
    const skills = db
      .prepare("SELECT * FROM skills WHERE agent_id = ?")
      .all(agent.id);
    const allIssues = [];
    for (const skill of skills) {
      const issues = checkSkill(skill);
      allIssues.push(
        ...issues.map((i) => ({ ...i, skill: skill.name, agent: agent.name })),
      );
    }
    res.json({ success: true, data: allIssues });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
