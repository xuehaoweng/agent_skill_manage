import { Router } from "express";
import { join } from "path";
import db from "../db/index.js";
import { parseSkillFile } from "../scanner/index.js";

const router = Router();

router.get("/", (req, res) => {
  try {
    const { agent, search, type } = req.query;
    let query = `
      SELECT s.*, a.name as agent_name, a.type as agent_type
      FROM skills s
      JOIN agents a ON s.agent_id = a.id
      WHERE 1=1
    `;
    const params = [];
    if (agent || type) {
      query += " AND a.type = ?";
      params.push(agent || type);
    }
    if (search) {
      query += " AND (s.name LIKE ? OR s.description LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }
    query += " ORDER BY s.updated_at DESC";

    const skills = db.prepare(query).all(...params);
    // Parse JSON fields
    const result = skills.map((s) => ({
      ...s,
      trigger_words: JSON.parse(s.trigger_words),
      dependencies: JSON.parse(s.dependencies),
    }));
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get("/:id", (req, res) => {
  try {
    const skill = db
      .prepare(
        `
      SELECT s.*, a.name as agent_name, a.type as agent_type
      FROM skills s
      JOIN agents a ON s.agent_id = a.id
      WHERE s.id = ?
    `,
      )
      .get(req.params.id);
    if (!skill)
      return res.status(404).json({ success: false, error: "Skill not found" });
    res.json({
      success: true,
      data: {
        ...skill,
        trigger_words: JSON.parse(skill.trigger_words),
        dependencies: JSON.parse(skill.dependencies),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get("/:id/versions", (req, res) => {
  try {
    const versions = db
      .prepare(
        "SELECT * FROM skill_versions WHERE skill_id = ? ORDER BY version_number DESC",
      )
      .all(req.params.id);
    res.json({ success: true, data: versions });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post("/:id/rollback/:version", async (req, res) => {
  try {
    const version = db
      .prepare(
        "SELECT * FROM skill_versions WHERE skill_id = ? AND version_number = ?",
      )
      .get(req.params.id, req.params.version);
    if (!version)
      return res
        .status(404)
        .json({ success: false, error: "Version not found" });

    const skill = db
      .prepare("SELECT * FROM skills WHERE id = ?")
      .get(req.params.id);
    if (!skill)
      return res.status(404).json({ success: false, error: "Skill not found" });

    // Write content back to file
    const { writeFileSync } = await import("fs");
    writeFileSync(skill.path, version.content);

    // Update hash
    const { computeHash } = await import("../scanner/index.js");
    const newHash = computeHash(version.content);
    db.prepare(
      "UPDATE skills SET content_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
    ).run(newHash, req.params.id);

    res.json({ success: true, data: { message: "Rollback successful" } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post("/install", async (req, res) => {
  try {
    const { skillId, agentId } = req.body;
    const skill = db.prepare("SELECT * FROM skills WHERE id = ?").get(skillId);
    const agent = db.prepare("SELECT * FROM agents WHERE id = ?").get(agentId);
    if (!skill || !agent)
      return res
        .status(404)
        .json({ success: false, error: "Skill or agent not found" });

    // Check if already installed
    const existing = db
      .prepare("SELECT id FROM skills WHERE agent_id = ? AND name = ?")
      .get(agentId, skill.name);
    if (existing)
      return res.status(400).json({
        success: false,
        error: "Skill already installed in this agent",
      });

    // Create symlink
    const { symlinkSync, existsSync } = await import("fs");
    const targetPath = join(agent.skills_dir, skill.name);
    if (!existsSync(targetPath)) {
      symlinkSync(skill.path, targetPath, "dir");
    }

    // Insert skill record
    const result = db
      .prepare(
        `INSERT INTO skills (agent_id, name, path, trigger_words, description, dependencies, content_hash, is_symlink, link_target)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        agentId,
        skill.name,
        targetPath,
        skill.trigger_words,
        skill.description,
        skill.dependencies,
        skill.content_hash,
        1,
        skill.path,
      );

    res.json({ success: true, data: { id: result.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete("/:id/uninstall/:agentId", async (req, res) => {
  try {
    const { id, agentId } = req.params;
    const skill = db
      .prepare("SELECT * FROM skills WHERE id = ? AND agent_id = ?")
      .get(id, agentId);
    if (!skill)
      return res.status(404).json({ success: false, error: "Skill not found" });

    if (skill.is_symlink) {
      const { unlinkSync, existsSync } = await import("fs");
      if (existsSync(skill.path)) unlinkSync(skill.path);
    }

    db.prepare("DELETE FROM skill_versions WHERE skill_id = ?").run(id);
    db.prepare("DELETE FROM skills WHERE id = ?").run(id);
    res.json({ success: true, data: { message: "Uninstalled" } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get("/:id/compare", (req, res) => {
  try {
    const { agents } = req.query;
    if (!agents)
      return res
        .status(400)
        .json({ success: false, error: "agents query param required" });
    const agentList = agents.split(",").filter(Boolean);
    const skill = db
      .prepare(
        `
      SELECT s.*, a.name as agent_name, a.type as agent_type, sv.content
      FROM skills s
      JOIN agents a ON s.agent_id = a.id
      LEFT JOIN skill_versions sv
        ON sv.skill_id = s.id
       AND sv.version_number = (
         SELECT MAX(version_number) FROM skill_versions WHERE skill_id = s.id
       )
      WHERE s.id = ?
    `,
      )
      .get(req.params.id);
    if (!skill)
      return res.status(404).json({ success: false, error: "Skill not found" });

    // Find same skill in selected agents, always including the current skill.
    if (agentList.length === 0) {
      return res.json({ success: true, data: { skill, others: [] } });
    }
    const others = db
      .prepare(
        `
      SELECT s.*, a.name as agent_name, a.type as agent_type, sv.content
      FROM skills s
      JOIN agents a ON s.agent_id = a.id
      LEFT JOIN skill_versions sv
        ON sv.skill_id = s.id
       AND sv.version_number = (
         SELECT MAX(version_number) FROM skill_versions WHERE skill_id = s.id
       )
      WHERE s.name = ?
        AND (a.type IN (${agentList.map(() => "?").join(",")}) OR s.id = ?)
      ORDER BY a.name
    `,
      )
      .all(skill.name, ...agentList, skill.id);

    res.json({ success: true, data: { skill, others } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
