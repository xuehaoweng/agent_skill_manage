import Database from "better-sqlite3";
import { readFileSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const db = new Database(join(__dirname, "../../data.db"));

db.pragma("journal_mode = WAL");

function runMigrations() {
  const sql = readFileSync(join(__dirname, "migrations/001_init.sql"), "utf-8");
  db.exec(sql);
}

runMigrations();

// Ensure default skill roots exist even when the database was created earlier.
const insert = db.prepare(
  "INSERT OR IGNORE INTO agents (name, type, skills_dir) VALUES (?, ?, ?)",
);
insert.run("Claude Code", "claude", "/root/.claude/skills");
insert.run("OpenClaw", "openclaw", "/root/.openclaw/skills");
insert.run("Hermes", "hermes", "/root/.hermes/skills");
insert.run("Codex", "codex", "/root/.codex/skills");
insert.run("Global Skills", "global", "/root/.agents/skills");
insert.run("Local Shared", "local", "/root/skills");
insert.run("Local Private", "private", "/root/self_skills");

export default db;
