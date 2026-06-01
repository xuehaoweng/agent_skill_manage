import {
  readFileSync,
  existsSync,
  readdirSync,
  lstatSync,
  statSync,
  readlinkSync,
} from "fs";
import { basename, dirname, join } from "path";
import { fileURLToPath } from "url";
import matter from "gray-matter";
import crypto from "crypto";
import db from "../db/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

export function computeHash(content) {
  return crypto.createHash("sha256").update(content).digest("hex").slice(0, 16);
}

export function parseSkillFile(filePath) {
  if (!existsSync(filePath)) return null;
  const content = readFileSync(filePath, "utf-8");
  const { data, content: body } = matter(content);
  const hash = computeHash(content);
  const isSymlink = lstatSync(filePath).isSymbolicLink();
  let linkTarget = null;
  if (isSymlink) {
    linkTarget = readlinkSync(filePath);
  }
  return {
    data,
    body,
    hash,
    isSymlink,
    linkTarget,
  };
}

function findSkillFiles(rootDir) {
  const skillFiles = [];
  const walk = (dir) => {
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const entryPath = join(dir, entry.name);
      if (entry.isFile() && entry.name === "SKILL.md") {
        skillFiles.push(entryPath);
        continue;
      }

      const isDirectory =
        entry.isDirectory() ||
        (entry.isSymbolicLink() && statSync(entryPath).isDirectory());
      if (isDirectory) walk(entryPath);
    }
  };

  walk(rootDir);
  return skillFiles;
}

export function scanAgent(agentId, agentDir) {
  if (!existsSync(agentDir)) {
    return { scanned: 0, errors: [`Directory not found: ${agentDir}`] };
  }

  let scanned = 0;
  const errors = [];
  const skillFiles = findSkillFiles(agentDir);

  for (const skillFile of skillFiles) {
    const skillName = basename(dirname(skillFile));

    try {
      const parsed = parseSkillFile(skillFile);
      if (!parsed) continue;

      const { data, body, hash, isSymlink, linkTarget } = parsed;
      const triggerWords = Array.isArray(data.trigger_words)
        ? data.trigger_words
        : [];
      const dependencies = Array.isArray(data.dependencies)
        ? data.dependencies
        : [];
      const description = data.description || "";

      // Upsert skill
      const existing = db
        .prepare(
          "SELECT id, content_hash FROM skills WHERE agent_id = ? AND path = ?",
        )
        .get(agentId, skillFile);

      if (existing) {
        if (existing.content_hash !== hash) {
          // Create new version
          const lastVersion = db
            .prepare(
              "SELECT MAX(version_number) as max_v FROM skill_versions WHERE skill_id = ?",
            )
            .get(existing.id);
          const newVersion = (lastVersion.max_v || 0) + 1;
          db.prepare(
            "INSERT INTO skill_versions (skill_id, version_number, content, content_hash, message) VALUES (?, ?, ?, ?, ?)",
          ).run(
            existing.id,
            newVersion,
            body,
            hash,
            "Auto-saved on content change",
          );

          db.prepare(
            "UPDATE skills SET content_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?",
          ).run(hash, existing.id);
        }
      } else {
        // Insert new skill
        const result = db
          .prepare(
            `INSERT INTO skills (agent_id, name, path, trigger_words, description, dependencies, content_hash, is_symlink, link_target)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            agentId,
            skillName,
            skillFile,
            JSON.stringify(triggerWords),
            description,
            JSON.stringify(dependencies),
            hash,
            isSymlink ? 1 : 0,
            linkTarget,
          );

        // Create initial version
        db.prepare(
          "INSERT INTO skill_versions (skill_id, version_number, content, content_hash, message) VALUES (?, ?, ?, ?, ?)",
        ).run(result.lastInsertRowid, 1, body, hash, "Initial version");
      }

      scanned++;
    } catch (err) {
      errors.push(`Error scanning ${skillName}: ${err.message}`);
    }
  }

  // Record scan
  db.prepare(
    "INSERT INTO scan_history (agent_id, skills_found) VALUES (?, ?)",
  ).run(agentId, scanned);

  return { scanned, errors };
}

export function scanAllAgents() {
  const agents = db.prepare("SELECT * FROM agents").all();
  const results = [];
  for (const agent of agents) {
    const result = scanAgent(agent.id, agent.skills_dir);
    results.push({ agent: agent.name, ...result });
  }
  return results;
}
