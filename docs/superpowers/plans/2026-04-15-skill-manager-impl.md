# Skill Manager Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a self-hosted Skill Manager web app (React + Express + SQLite) that scans and unifies management of skills across Claude Code, OpenClaw, Hermes, Codex, and local skills directories, with history tracking and rollback support.

**Architecture:** A React SPA frontend built with Vite, served by an Express.js backend that also serves the built static files. SQLite stores skills metadata, version history, and scan records. A scanner module walks agent skills directories and parses SKILL.md frontmatter. A built-in static file server lets the entire app run via `npm start`.

**Tech Stack:** React 18 + Vite, Express.js, better-sqlite3, gray-matter (frontmatter parsing), diff (text comparison), Tailwind CSS via CDN

---

## File Structure

```
skill_mgr/
├── src/                          # React frontend
│   ├── api.js                    # API client wrapper
│   ├── App.jsx                   # Main router
│   ├── main.jsx                  # Entry point
│   ├── components/
│   │   ├── Layout.jsx            # Sidebar + header layout
│   │   ├── StatCard.jsx          # Dashboard stat cards
│   │   ├── SkillBadge.jsx        # Agent type badge
│   │   ├── DiffViewer.jsx        # Side-by-side diff
│   │   └── Markdown.jsx          # Markdown renderer
│   └── pages/
│       ├── Dashboard.jsx
│       ├── SkillsList.jsx
│       ├── SkillDetail.jsx
│       ├── SkillCompare.jsx
│       └── HealthCheck.jsx
├── server/
│   ├── index.js                  # Express app + static server
│   ├── db/
│   │   ├── index.js              # SQLite connection + helpers
│   │   └── migrations/
│   │       └── 001_init.sql      # Schema
│   ├── scanner/
│   │   └── index.js             # Directory scanner + parser
│   └── api/
│       ├── skills.js            # Skills CRUD + versions + rollback
│       ├── scan.js              # Scan endpoints
│       ├── health.js            # Health check endpoints
│       └── dashboard.js         # Dashboard stats
├── package.json
├── vite.config.js
├── index.html
└── nginx.conf.example
```

---

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `vite.config.js`
- Create: `index.html`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "skill-manager",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "concurrently \"vite\" \"node server/index.js\"",
    "build": "vite build",
    "start": "node server/index.js"
  },
  "dependencies": {
    "better-sqlite3": "^9.4.3",
    "cors": "^2.8.5",
    "express": "^4.18.2",
    "gray-matter": "^4.0.3",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.22.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.1",
    "concurrently": "^8.2.2",
    "vite": "^5.1.0"
  }
}
```

- [ ] **Step 2: Create vite.config.js**

```javascript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  root: '.',
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
```

- [ ] **Step 3: Create index.html**

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Skill Manager</title>
    <script src="https://cdn.tailwindcss.com"></script>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

- [ ] **Step 4: Commit**

```bash
git add package.json vite.config.js index.html
git commit -m "feat: project scaffolding"
```

---

## Task 2: Database Setup

**Files:**
- Create: `server/db/migrations/001_init.sql`
- Create: `server/db/index.js`

- [ ] **Step 1: Create SQL migration**

```sql
CREATE TABLE IF NOT EXISTS agents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  type TEXT NOT NULL UNIQUE,
  skills_dir TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS skills (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id INTEGER NOT NULL REFERENCES agents(id),
  name TEXT NOT NULL,
  path TEXT NOT NULL,
  trigger_words TEXT DEFAULT '[]',
  description TEXT DEFAULT '',
  dependencies TEXT DEFAULT '[]',
  content_hash TEXT,
  is_symlink INTEGER DEFAULT 0,
  link_target TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(agent_id, path)
);

CREATE TABLE IF NOT EXISTS skill_versions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  skill_id INTEGER NOT NULL REFERENCES skills(id),
  version_number INTEGER NOT NULL,
  content TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  message TEXT DEFAULT '',
  UNIQUE(skill_id, version_number)
);

CREATE TABLE IF NOT EXISTS scan_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  agent_id INTEGER NOT NULL REFERENCES agents(id),
  scanned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  skills_found INTEGER DEFAULT 0
);
```

- [ ] **Step 2: Create server/db/index.js**

```javascript
import Database from 'better-sqlite3';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const db = new Database(join(__dirname, '../../data.db'));

db.pragma('journal_mode = WAL');

function runMigrations() {
  const sql = readFileSync(join(__dirname, 'migrations/001_init.sql'), 'utf-8');
  db.exec(sql);
}

runMigrations();

// Seed agents if empty
const agentCount = db.prepare('SELECT COUNT(*) as count FROM agents').get();
if (agentCount.count === 0) {
  const insert = db.prepare('INSERT INTO agents (name, type, skills_dir) VALUES (?, ?, ?)');
  insert.run('Claude Code', 'claude', '/root/.claude/skills');
  insert.run('OpenClaw', 'openclaw', '/root/.openclaw/skills');
  insert.run('Hermes', 'hermes', '/root/.hermes/skills');
  insert.run('Codex', 'codex', '/root/.codex/skills');
  insert.run('Local Shared', 'local', '/root/skills');
  insert.run('Local Private', 'private', '/root/self_skills');
}

export default db;
```

- [ ] **Step 3: Commit**

```bash
git add server/db/index.js server/db/migrations/001_init.sql
git commit -m "feat: database schema and migration"
```

---

## Task 3: Express Server

**Files:**
- Create: `server/index.js`
- Create: `server/scanner/index.js`

- [ ] **Step 1: Create server/scanner/index.js**

```javascript
import { readFileSync, existsSync, readdirSync, statSync, lstatSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import matter from 'gray-matter';
import crypto from 'crypto';
import db from '../db/index.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

export function computeHash(content) {
  return crypto.createHash('sha256').update(content).digest('hex').slice(0, 16);
}

export function parseSkillFile(filePath) {
  if (!existsSync(filePath)) return null;
  const content = readFileSync(filePath, 'utf-8');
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

export function scanAgent(agentId, agentDir) {
  if (!existsSync(agentDir)) {
    return { scanned: 0, errors: [`Directory not found: ${agentDir}`] };
  }

  const entries = readdirSync(agentDir, { withFileTypes: true });
  let scanned = 0;
  const errors = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const skillDir = join(agentDir, entry.name);
    const skillFile = join(skillDir, 'SKILL.md');
    if (!existsSync(skillFile)) continue;

    try {
      const parsed = parseSkillFile(skillFile);
      if (!parsed) continue;

      const { data, body, hash, isSymlink, linkTarget } = parsed;
      const triggerWords = Array.isArray(data.trigger_words) ? data.trigger_words : [];
      const dependencies = Array.isArray(data.dependencies) ? data.dependencies : [];
      const description = data.description || '';

      // Upsert skill
      const existing = db.prepare(
        'SELECT id, content_hash FROM skills WHERE agent_id = ? AND path = ?'
      ).get(agentId, skillFile);

      if (existing) {
        if (existing.content_hash !== hash) {
          // Create new version
          const lastVersion = db.prepare(
            'SELECT MAX(version_number) as max_v FROM skill_versions WHERE skill_id = ?'
          ).get(existing.id);
          const newVersion = (lastVersion.max_v || 0) + 1;
          db.prepare(
            'INSERT INTO skill_versions (skill_id, version_number, content, content_hash, message) VALUES (?, ?, ?, ?, ?)'
          ).run(existing.id, newVersion, body, hash, 'Auto-saved on content change');

          db.prepare(
            'UPDATE skills SET content_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
          ).run(hash, existing.id);
        }
      } else {
        // Insert new skill
        const result = db.prepare(
          `INSERT INTO skills (agent_id, name, path, trigger_words, description, dependencies, content_hash, is_symlink, link_target)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(agentId, entry.name, skillFile, JSON.stringify(triggerWords), description, JSON.stringify(dependencies), hash, isSymlink ? 1 : 0, linkTarget);

        // Create initial version
        db.prepare(
          'INSERT INTO skill_versions (skill_id, version_number, content, content_hash, message) VALUES (?, ?, ?, ?, ?)'
        ).run(result.lastInsertRowid, 1, body, hash, 'Initial version');
      }

      scanned++;
    } catch (err) {
      errors.push(`Error scanning ${entry.name}: ${err.message}`);
    }
  }

  // Record scan
  db.prepare(
    'INSERT INTO scan_history (agent_id, skills_found) VALUES (?, ?)'
  ).run(agentId, scanned);

  return { scanned, errors };
}

export function scanAllAgents() {
  const agents = db.prepare('SELECT * FROM agents').all();
  const results = [];
  for (const agent of agents) {
    const result = scanAgent(agent.id, agent.skills_dir);
    results.push({ agent: agent.name, ...result });
  }
  return results;
}
```

- [ ] **Step 2: Create server/index.js**

```javascript
import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import skillsRouter from './api/skills.js';
import scanRouter from './api/scan.js';
import healthRouter from './api/health.js';
import dashboardRouter from './api/dashboard.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// API routes
app.use('/api/skills', skillsRouter);
app.use('/api/scan', scanRouter);
app.use('/api/health', healthRouter);
app.use('/api/dashboard', dashboardRouter);

// Serve static files from dist/
const distPath = join(__dirname, '../dist');
app.use(express.static(distPath));

// SPA fallback
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(join(distPath, 'index.html'));
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Skill Manager running on http://0.0.0.0:${PORT}`);
});
```

- [ ] **Step 3: Commit**

```bash
git add server/index.js server/scanner/index.js
git commit -m "feat: express server with scanner"
```

---

## Task 4: API Routes

**Files:**
- Create: `server/api/skills.js`
- Create: `server/api/scan.js`
- Create: `server/api/health.js`
- Create: `server/api/dashboard.js`

- [ ] **Step 1: Create server/api/dashboard.js**

```javascript
import { Router } from 'express';
import { join } from 'path';
import db from '../db/index.js';

const router = Router();

router.get('/', (req, res) => {
  try {
    const totalSkills = db.prepare('SELECT COUNT(*) as count FROM skills').get();
    const skillsByAgent = db.prepare(`
      SELECT a.name, a.type, COUNT(s.id) as count
      FROM agents a
      LEFT JOIN skills s ON a.id = s.agent_id
      GROUP BY a.id
    `).all();
    const lastScan = db.prepare(`
      SELECT a.name, sh.scanned_at, sh.skills_found
      FROM scan_history sh
      JOIN agents a ON sh.agent_id = a.id
      ORDER BY sh.scanned_at DESC
      LIMIT 10
    `).all();
    const healthStats = db.prepare(`
      SELECT
        SUM(CASE WHEN s.content_hash IS NOT NULL THEN 1 ELSE 0 END) as ok,
        SUM(CASE WHEN s.content_hash IS NULL THEN 1 ELSE 0 END) as missing
      FROM skills s
    `).get();

    res.json({ success: true, data: { totalSkills: totalSkills.count, skillsByAgent, lastScan, healthStats } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
```

- [ ] **Step 2: Create server/api/skills.js**

```javascript
import { Router } from 'express';
import db from '../db/index.js';
import { parseSkillFile } from '../scanner/index.js';

const router = Router();

router.get('/', (req, res) => {
  try {
    const { agent, search, type } = req.query;
    let query = `
      SELECT s.*, a.name as agent_name, a.type as agent_type
      FROM skills s
      JOIN agents a ON s.agent_id = a.id
      WHERE 1=1
    `;
    const params = [];
    if (agent) { query += ' AND a.type = ?'; params.push(agent); }
    if (search) { query += ' AND (s.name LIKE ? OR s.description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }
    if (type) { query += ' AND a.type = ?'; params.push(type); }
    query += ' ORDER BY s.updated_at DESC';

    const skills = db.prepare(query).all(...params);
    // Parse JSON fields
    const result = skills.map(s => ({ ...s, trigger_words: JSON.parse(s.trigger_words), dependencies: JSON.parse(s.dependencies) }));
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:id', (req, res) => {
  try {
    const skill = db.prepare(`
      SELECT s.*, a.name as agent_name, a.type as agent_type
      FROM skills s
      JOIN agents a ON s.agent_id = a.id
      WHERE s.id = ?
    `).get(req.params.id);
    if (!skill) return res.status(404).json({ success: false, error: 'Skill not found' });
    res.json({ success: true, data: { ...skill, trigger_words: JSON.parse(skill.trigger_words), dependencies: JSON.parse(skill.dependencies) } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:id/versions', (req, res) => {
  try {
    const versions = db.prepare('SELECT * FROM skill_versions WHERE skill_id = ? ORDER BY version_number DESC').all(req.params.id);
    res.json({ success: true, data: versions });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:id/rollback/:version', async (req, res) => {
  try {
    const version = db.prepare('SELECT * FROM skill_versions WHERE skill_id = ? AND version_number = ?').get(req.params.id, req.params.version);
    if (!version) return res.status(404).json({ success: false, error: 'Version not found' });

    const skill = db.prepare('SELECT * FROM skills WHERE id = ?').get(req.params.id);
    if (!skill) return res.status(404).json({ success: false, error: 'Skill not found' });

    // Write content back to file
    const { writeFileSync } = await import('fs');
    writeFileSync(skill.path, version.content);

    // Update hash
    const { computeHash } = await import('../scanner/index.js');
    const newHash = computeHash(version.content);
    db.prepare('UPDATE skills SET content_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newHash, req.params.id);

    res.json({ success: true, data: { message: 'Rollback successful' } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/install', async (req, res) => {
  try {
    const { skillId, agentId } = req.body;
    const skill = db.prepare('SELECT * FROM skills WHERE id = ?').get(skillId);
    const agent = db.prepare('SELECT * FROM agents WHERE id = ?').get(agentId);
    if (!skill || !agent) return res.status(404).json({ success: false, error: 'Skill or agent not found' });

    // Check if already installed
    const existing = db.prepare('SELECT id FROM skills WHERE agent_id = ? AND name = ?').get(agentId, skill.name);
    if (existing) return res.status(400).json({ success: false, error: 'Skill already installed in this agent' });

    // Create symlink
    const { symlinkSync, existsSync } = await import('fs');
    const targetPath = join(agent.skills_dir, skill.name);
    if (!existsSync(targetPath)) {
      symlinkSync(skill.path, targetPath, 'dir');
    }

    // Insert skill record
    const result = db.prepare(
      `INSERT INTO skills (agent_id, name, path, trigger_words, description, dependencies, content_hash, is_symlink, link_target)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(agentId, skill.name, targetPath, skill.trigger_words, skill.description, skill.dependencies, skill.content_hash, 1, skill.path);

    res.json({ success: true, data: { id: result.lastInsertRowid } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.delete('/:id/uninstall/:agentId', async (req, res) => {
  try {
    const { id, agentId } = req.params;
    const skill = db.prepare('SELECT * FROM skills WHERE id = ? AND agent_id = ?').get(id, agentId);
    if (!skill) return res.status(404).json({ success: false, error: 'Skill not found' });

    if (skill.is_symlink) {
      const { unlinkSync, existsSync } = await import('fs');
      if (existsSync(skill.path)) unlinkSync(skill.path);
    }

    db.prepare('DELETE FROM skill_versions WHERE skill_id = ?').run(id);
    db.prepare('DELETE FROM skills WHERE id = ?').run(id);
    res.json({ success: true, data: { message: 'Uninstalled' } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:id/compare', (req, res) => {
  try {
    const { agents } = req.query;
    if (!agents) return res.status(400).json({ success: false, error: 'agents query param required' });
    const agentList = agents.split(',');
    const skill = db.prepare('SELECT * FROM skills WHERE id = ?').get(req.params.id);
    if (!skill) return res.status(404).json({ success: false, error: 'Skill not found' });

    // Find same skill in other agents
    const others = db.prepare(`
      SELECT s.*, a.name as agent_name, a.type as agent_type
      FROM skills s
      JOIN agents a ON s.agent_id = a.id
      WHERE s.name = ? AND a.type IN (${agentList.map(() => '?').join(',')})
    `).all(skill.name, ...agentList);

    res.json({ success: true, data: { skill, others } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
```

- [ ] **Step 3: Create server/api/scan.js**

```javascript
import { Router } from 'express';
import db from '../db/index.js';
import { scanAgent, scanAllAgents } from '../scanner/index.js';

const router = Router();

router.post('/', (req, res) => {
  try {
    const results = scanAllAgents();
    res.json({ success: true, data: results });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.post('/:agentType', (req, res) => {
  try {
    const agent = db.prepare('SELECT * FROM agents WHERE type = ?').get(req.params.agentType);
    if (!agent) return res.status(404).json({ success: false, error: 'Agent not found' });
    const result = scanAgent(agent.id, agent.skills_dir);
    res.json({ success: true, data: { agent: agent.name, ...result } });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
```

- [ ] **Step 4: Create server/api/health.js**

```javascript
import { Router } from 'express';
import db from '../db/index.js';
import { existsSync } from 'fs';

const router = Router();

function checkSkill(skill) {
  const issues = [];
  if (!existsSync(skill.path)) {
    issues.push({ severity: 'error', message: `File not found: ${skill.path}` });
  }
  if (!skill.description) {
    issues.push({ severity: 'warning', message: `${skill.name}: Missing description` });
  }
  if (skill.is_symlink && skill.link_target && !existsSync(skill.link_target)) {
    issues.push({ severity: 'error', message: `${skill.name}: Broken symlink target` });
  }
  return issues;
}

router.get('/', (req, res) => {
  try {
    const skills = db.prepare('SELECT s.*, a.name as agent_name FROM skills s JOIN agents a ON s.agent_id = a.id').all();
    const allIssues = [];
    for (const skill of skills) {
      const issues = checkSkill(skill);
      allIssues.push(...issues.map(i => ({ ...i, skill: skill.name, agent: skill.agent_name })));
    }
    res.json({ success: true, data: allIssues });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

router.get('/:agentType', (req, res) => {
  try {
    const agent = db.prepare('SELECT * FROM agents WHERE type = ?').get(req.params.agentType);
    if (!agent) return res.status(404).json({ success: false, error: 'Agent not found' });
    const skills = db.prepare('SELECT * FROM skills WHERE agent_id = ?').all(agent.id);
    const allIssues = [];
    for (const skill of skills) {
      const issues = checkSkill(skill);
      allIssues.push(...issues.map(i => ({ ...i, skill: skill.name, agent: agent.name })));
    }
    res.json({ success: true, data: allIssues });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
```

- [ ] **Step 5: Commit**

```bash
git add server/api/
git commit -m "feat: API routes for skills, scan, health, dashboard"
```

---

## Task 5: Frontend — Core Structure

**Files:**
- Create: `src/main.jsx`
- Create: `src/App.jsx`
- Create: `src/api.js`

- [ ] **Step 1: Create src/main.jsx**

```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **Step 2: Create src/App.jsx**

```jsx
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import SkillsList from './pages/SkillsList';
import SkillDetail from './pages/SkillDetail';
import SkillCompare from './pages/SkillCompare';
import HealthCheck from './pages/HealthCheck';

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/skills" element={<SkillsList />} />
          <Route path="/skills/:id" element={<SkillDetail />} />
          <Route path="/skills/:id/compare" element={<SkillCompare />} />
          <Route path="/health" element={<HealthCheck />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
```

- [ ] **Step 3: Create src/api.js**

```javascript
const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(BASE + path, options);
  const json = await res.json();
  if (!json.success) throw new Error(json.error);
  return json.data;
}

export const api = {
  dashboard: () => request('/dashboard'),
  scan: (agentType) => request(agentType ? `/scan/${agentType}` : '/scan', { method: 'POST' }),
  skills: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/skills${qs ? '?' + qs : ''}`);
  },
  skill: (id) => request(`/skills/${id}`),
  skillVersions: (id) => request(`/skills/${id}/versions`),
  rollback: (id, version) => request(`/skills/${id}/rollback/${version}`, { method: 'POST' }),
  installSkill: (skillId, agentId) => request('/skills/install', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ skillId, agentId }) }),
  uninstallSkill: (id, agentId) => request(`/skills/${id}/uninstall/${agentId}`, { method: 'DELETE' }),
  compareSkill: (id, agents) => request(`/skills/${id}/compare?agents=${agents}`),
  health: (agentType) => request(agentType ? `/health/${agentType}` : '/health'),
};
```

- [ ] **Step 4: Commit**

```bash
git add src/main.jsx src/App.jsx src/api.js
git commit -m "feat: frontend core structure"
```

---

## Task 6: Frontend — Layout & Components

**Files:**
- Create: `src/components/Layout.jsx`
- Create: `src/components/StatCard.jsx`
- Create: `src/components/SkillBadge.jsx`
- Create: `src/components/Markdown.jsx`

- [ ] **Step 1: Create src/components/Layout.jsx**

```jsx
import React from 'react';
import { Link, useLocation } from 'react-router-dom';

const nav = [
  { path: '/', label: 'Dashboard', icon: '📊' },
  { path: '/skills', label: 'Skills', icon: '📦' },
  { path: '/health', label: 'Health', icon: '🏥' },
];

export default function Layout({ children }) {
  const location = useLocation();
  return (
    <div className="flex min-h-screen bg-gray-100">
      <aside className="w-56 bg-gray-900 text-white p-4">
        <h1 className="text-xl font-bold mb-8">Skill Manager</h1>
        <nav className="space-y-1">
          {nav.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg ${location.pathname === item.path ? 'bg-blue-600' : 'hover:bg-gray-800'}`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-6 overflow-auto">
        {children}
      </main>
    </div>
  );
}
```

- [ ] **Step 2: Create src/components/StatCard.jsx**

```jsx
import React from 'react';

export default function StatCard({ label, value, icon, color = 'blue' }) {
  const colors = {
    blue: 'bg-blue-500',
    green: 'bg-green-500',
    yellow: 'bg-yellow-500',
    red: 'bg-red-500',
  };
  return (
    <div className="bg-white rounded-xl shadow p-4 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-lg ${colors[color]} flex items-center justify-center text-2xl text-white`}>
        {icon}
      </div>
      <div>
        <p className="text-gray-500 text-sm">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create src/components/SkillBadge.jsx**

```jsx
import React from 'react';

const agentColors = {
  claude: 'bg-purple-100 text-purple-700',
  openclaw: 'bg-orange-100 text-orange-700',
  hermes: 'bg-teal-100 text-teal-700',
  codex: 'bg-blue-100 text-blue-700',
  local: 'bg-green-100 text-green-700',
  private: 'bg-gray-100 text-gray-700',
};

export default function SkillBadge({ type, label }) {
  const cls = agentColors[type] || 'bg-gray-100 text-gray-700';
  return <span className={`px-2 py-0.5 rounded text-xs font-medium ${cls}`}>{label || type}</span>;
}
```

- [ ] **Step 4: Create src/components/Markdown.jsx**

```jsx
import React from 'react';

export default function Markdown({ content }) {
  if (!content) return null;
  // Simple markdown rendering: headers, bold, lists, code blocks, line breaks
  const html = content
    .replace(/^### (.+)$/gm, '<h3 class="text-lg font-semibold mt-4 mb-2">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="text-xl font-semibold mt-4 mb-2">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="text-2xl font-bold mt-4 mb-2">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code class="bg-gray-100 px-1 rounded">$1</code>')
    .replace(/^- (.+)$/gm, '<li class="ml-4">$1</li>')
    .replace(/\n/g, '<br />');
  return <div className="prose max-w-none" dangerouslySetInnerHTML={{ __html: html }} />;
}
```

- [ ] **Step 5: Commit**

```bash
git add src/components/Layout.jsx src/components/StatCard.jsx src/components/SkillBadge.jsx src/components/Markdown.jsx
git commit -m "feat: shared layout and components"
```

---

## Task 7: Frontend — Dashboard Page

**Files:**
- Create: `src/pages/Dashboard.jsx`

- [ ] **Step 1: Create src/pages/Dashboard.jsx**

```jsx
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import StatCard from '../components/StatCard.jsx';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => { loadDashboard(); }, []);

  async function loadDashboard() {
    try {
      const d = await api.dashboard();
      setData(d);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleScan() {
    setScanning(true);
    try {
      await api.scan();
      await loadDashboard();
    } finally {
      setScanning(false);
    }
  }

  if (!data) return <div className="p-4">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <button
          onClick={handleScan}
          disabled={scanning}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {scanning ? 'Scanning...' : '🔄 Scan All'}
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Total Skills" value={data.totalSkills} icon="📦" color="blue" />
        <StatCard label="Healthy" value={data.healthStats?.ok || 0} icon="✅" color="green" />
        <StatCard label="Issues" value={data.healthStats?.missing || 0} icon="⚠️" color="yellow" />
        <StatCard label="Agents" value={data.skillsByAgent.length} icon="🤖" color="purple" />
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow p-4">
          <h2 className="text-lg font-semibold mb-4">Skills by Agent</h2>
          <div className="space-y-2">
            {data.skillsByAgent.map(a => (
              <div key={a.type} className="flex justify-between items-center">
                <span className="capitalize">{a.name}</span>
                <span className="font-bold">{a.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow p-4">
          <h2 className="text-lg font-semibold mb-4">Recent Scans</h2>
          <div className="space-y-2">
            {data.lastScan.length === 0 && <p className="text-gray-500">No scans yet</p>}
            {data.lastScan.map((s, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span>{s.name}</span>
                <span className="text-gray-500">{new Date(s.scanned_at).toLocaleString()}</span>
                <span className="font-medium">{s.skills_found} skills</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/pages/Dashboard.jsx
git commit -m "feat: dashboard page"
```

---

## Task 8: Frontend — Skills List & Detail Pages

**Files:**
- Create: `src/pages/SkillsList.jsx`
- Create: `src/pages/SkillDetail.jsx`

- [ ] **Step 1: Create src/pages/SkillsList.jsx**

```jsx
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import SkillBadge from '../components/SkillBadge.jsx';

export default function SkillsList() {
  const [skills, setSkills] = useState([]);
  const [search, setSearch] = useState('');
  const [agentFilter, setAgentFilter] = useState('');

  useEffect(() => { loadSkills(); }, [search, agentFilter]);

  async function loadSkills() {
    try {
      const params = {};
      if (search) params.search = search;
      if (agentFilter) params.type = agentFilter;
      const data = await api.skills(params);
      setSkills(data);
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-4">
        <input
          type="text"
          placeholder="Search skills..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="flex-1 px-4 py-2 border rounded-lg"
        />
        <select
          value={agentFilter}
          onChange={e => setAgentFilter(e.target.value)}
          className="px-4 py-2 border rounded-lg"
        >
          <option value="">All Agents</option>
          <option value="claude">Claude Code</option>
          <option value="openclaw">OpenClaw</option>
          <option value="hermes">Hermes</option>
          <option value="codex">Codex</option>
          <option value="local">Local Shared</option>
          <option value="private">Local Private</option>
        </select>
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Agent</th>
              <th className="px-4 py-3 text-left">Triggers</th>
              <th className="px-4 py-3 text-left">Description</th>
              <th className="px-4 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {skills.map(skill => (
              <tr key={skill.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{skill.name}</td>
                <td className="px-4 py-3"><SkillBadge type={skill.agent_type} /></td>
                <td className="px-4 py-3 text-sm text-gray-500">{skill.trigger_words.length}</td>
                <td className="px-4 py-3 text-sm text-gray-600 truncate max-w-xs">{skill.description}</td>
                <td className="px-4 py-3">
                  <Link to={`/skills/${skill.id}`} className="text-blue-600 hover:underline text-sm">View</Link>
                  <Link to={`/skills/${skill.id}/compare`} className="text-gray-500 hover:underline text-sm ml-2">Compare</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {skills.length === 0 && <p className="p-4 text-center text-gray-500">No skills found</p>}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create src/pages/SkillDetail.jsx**

```jsx
import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api.js';
import Markdown from '../components/Markdown.jsx';
import SkillBadge from '../components/SkillBadge.jsx';

export default function SkillDetail() {
  const { id } = useParams();
  const [skill, setSkill] = useState(null);
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, [id]);

  async function load() {
    try {
      setLoading(true);
      const [s, v] = await Promise.all([api.skill(id), api.skillVersions(id)]);
      setSkill(s);
      setVersions(v);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleRollback(version) {
    if (!confirm(`Rollback to version ${version.version_number}?`)) return;
    try {
      await api.rollback(id, version.version_number);
      alert('Rollback successful');
      load();
    } catch (err) {
      alert('Rollback failed: ' + err.message);
    }
  }

  if (loading) return <div className="p-4">Loading...</div>;
  if (!skill) return <div className="p-4">Skill not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold">{skill.name}</h1>
          <div className="flex gap-2 mt-2">
            <SkillBadge type={skill.agent_type} />
            <span className="text-sm text-gray-500">{skill.path}</span>
          </div>
        </div>
        <Link to="/skills" className="text-gray-500 hover:text-gray-700">← Back</Link>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold mb-2">Description</h2>
            <p className="text-gray-700">{skill.description || 'No description'}</p>
          </div>

          <div className="bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold mb-2">Latest Content</h2>
            <Markdown content={versions[0]?.content || ''} />
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold mb-2">Trigger Words</h2>
            {skill.trigger_words.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {skill.trigger_words.map((t, i) => (
                  <span key={i} className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs">{t}</span>
                ))}
              </div>
            ) : <p className="text-gray-500 text-sm">None</p>}
          </div>

          <div className="bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold mb-2">Dependencies</h2>
            {skill.dependencies.length > 0 ? (
              <ul className="text-sm space-y-1">
                {skill.dependencies.map((d, i) => <li key={i} className="text-gray-600">{d}</li>)}
              </ul>
            ) : <p className="text-gray-500 text-sm">None</p>}
          </div>

          <div className="bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold mb-2">Version History</h2>
            <div className="space-y-2">
              {versions.map(v => (
                <div key={v.id} className="text-sm border-b pb-2">
                  <div className="flex justify-between">
                    <span className="font-medium">v{v.version_number}</span>
                    <span className="text-gray-500">{new Date(v.created_at).toLocaleDateString()}</span>
                  </div>
                  <p className="text-gray-500 text-xs">{v.message}</p>
                  {v.version_number !== 1 && (
                    <button
                      onClick={() => handleRollback(v)}
                      className="text-blue-600 text-xs hover:underline mt-1"
                    >
                      Rollback to this
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/pages/SkillsList.jsx src/pages/SkillDetail.jsx
git commit -m "feat: skills list and detail pages"
```

---

## Task 9: Frontend — Compare & Health Pages

**Files:**
- Create: `src/pages/SkillCompare.jsx`
- Create: `src/components/DiffViewer.jsx`
- Create: `src/pages/HealthCheck.jsx`

- [ ] **Step 1: Create src/components/DiffViewer.jsx**

```jsx
import React from 'react';

export default function DiffViewer({ left, right }) {
  if (!left && !right) return <p className="text-gray-500">Select agents to compare</p>;

  const leftLines = (left?.content || '').split('\n');
  const rightLines = (right?.content || '').split('\n');
  const maxLines = Math.max(leftLines.length, rightLines.length);

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="border rounded-lg overflow-hidden">
        <div className="bg-gray-100 px-3 py-1 font-medium text-sm border-b">
          {left?.agent_name || 'Agent A'}
        </div>
        <div className="p-3 font-mono text-sm overflow-auto max-h-96">
          {leftLines.map((line, i) => {
            const rightLine = rightLines[i] || '';
            const isDiff = line !== rightLine;
            return (
              <div key={i} className={`px-2 py-0.5 ${isDiff ? 'bg-red-50' : ''}`}>
                <span className="text-gray-400 mr-2 select-none">{i + 1}</span>
                {line || <span className="text-gray-300">·</span>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <div className="bg-gray-100 px-3 py-1 font-medium text-sm border-b">
          {right?.agent_name || 'Agent B'}
        </div>
        <div className="p-3 font-mono text-sm overflow-auto max-h-96">
          {rightLines.map((line, i) => {
            const leftLine = leftLines[i] || '';
            const isDiff = line !== leftLine;
            return (
              <div key={i} className={`px-2 py-0.5 ${isDiff ? 'bg-green-50' : ''}`}>
                <span className="text-gray-400 mr-2 select-none">{i + 1}</span>
                {line || <span className="text-gray-300">·</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create src/pages/SkillCompare.jsx**

```jsx
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api.js';
import DiffViewer from '../components/DiffViewer.jsx';

export default function SkillCompare() {
  const { id } = useParams();
  const [agents, setAgents] = useState(['claude', 'openclaw']);
  const [left, setLeft] = useState(null);
  const [right, setRight] = useState(null);
  const [allVersions, setAllVersions] = useState([]);

  useEffect(() => { loadComparison(); }, [id, agents]);

  async function loadComparison() {
    try {
      const data = await api.compareSkill(id, agents.join(','));
      setAllVersions(data.others);
      // First agent = left, second = right
      const sorted = data.others.sort((a, b) => {
        const order = agents;
        return order.indexOf(a.agent_type) - order.indexOf(b.agent_type);
      });
      setLeft(sorted[0] || null);
      setRight(sorted[1] || null);
    } catch (err) {
      console.error(err);
    }
  }

  function setAgent(index, value) {
    const newAgents = [...agents];
    newAgents[index] = value;
    setAgents(newAgents);
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Compare Skill</h1>
      </div>

      <div className="flex gap-4">
        <select
          value={agents[0]}
          onChange={e => setAgent(0, e.target.value)}
          className="px-4 py-2 border rounded-lg"
        >
          <option value="claude">Claude Code</option>
          <option value="openclaw">OpenClaw</option>
          <option value="hermes">Hermes</option>
          <option value="codex">Codex</option>
        </select>
        <span className="self-center text-gray-500">vs</span>
        <select
          value={agents[1]}
          onChange={e => setAgent(1, e.target.value)}
          className="px-4 py-2 border rounded-lg"
        >
          <option value="claude">Claude Code</option>
          <option value="openclaw">OpenClaw</option>
          <option value="hermes">Hermes</option>
          <option value="codex">Codex</option>
        </select>
      </div>

      <DiffViewer left={left} right={right} />

      {left && right && (
        <div className="bg-white rounded-xl shadow p-4 text-sm">
          <p className="font-semibold mb-2">Diff Summary</p>
          <div className="grid grid-cols-3 gap-4">
            <div>Added lines: <span className="font-bold text-green-600">{right.content.split('\n').filter((l, i) => l !== (left.content.split('\n')[i] || '')).length}</span></div>
            <div>Removed lines: <span className="font-bold text-red-600">{left.content.split('\n').filter((l, i) => l !== (right.content.split('\n')[i] || '')).length}</span></div>
            <div>Total lines: <span className="font-bold">{Math.max(left.content.split('\n').length, right.content.split('\n').length)}</span></div>
          </div>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Create src/pages/HealthCheck.jsx**

```jsx
import React, { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function HealthCheck() {
  const [issues, setIssues] = useState([]);
  const [agentFilter, setAgentFilter] = useState('');

  useEffect(() => { loadHealth(); }, [agentFilter]);

  async function loadHealth() {
    try {
      const data = await api.health(agentFilter || undefined);
      setIssues(data);
    } catch (err) {
      console.error(err);
    }
  }

  const errorIssues = issues.filter(i => i.severity === 'error');
  const warningIssues = issues.filter(i => i.severity === 'warning');

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Health Check</h1>
        <select
          value={agentFilter}
          onChange={e => setAgentFilter(e.target.value)}
          className="px-4 py-2 border rounded-lg"
        >
          <option value="">All Agents</option>
          <option value="claude">Claude Code</option>
          <option value="openclaw">OpenClaw</option>
          <option value="hermes">Hermes</option>
          <option value="codex">Codex</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-red-50 rounded-xl p-4">
          <h2 className="font-semibold text-red-700">Errors ({errorIssues.length})</h2>
          {errorIssues.length === 0 && <p className="text-green-600 mt-2">No errors found!</p>}
          {errorIssues.map((issue, i) => (
            <div key={i} className="mt-2 p-2 bg-white rounded text-sm">
              <p className="font-medium">{issue.skill} ({issue.agent})</p>
              <p className="text-red-600">{issue.message}</p>
            </div>
          ))}
        </div>

        <div className="bg-yellow-50 rounded-xl p-4">
          <h2 className="font-semibold text-yellow-700">Warnings ({warningIssues.length})</h2>
          {warningIssues.length === 0 && <p className="text-green-600 mt-2">No warnings found!</p>}
          {warningIssues.map((issue, i) => (
            <div key={i} className="mt-2 p-2 bg-white rounded text-sm">
              <p className="font-medium">{issue.skill} ({issue.agent})</p>
              <p className="text-yellow-600">{issue.message}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/pages/SkillCompare.jsx src/pages/HealthCheck.jsx src/components/DiffViewer.jsx
git commit -m "feat: compare and health check pages"
```

---

## Task 10: Build & Verify

**Files:**
- Create: `nginx.conf.example`

- [ ] **Step 1: Create nginx.conf.example**

```nginx
server {
    listen 80;
    server_name _;

    location / {
        root /path/to/skill_mgr/dist;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://127.0.0.1:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_cache_bypass $http_upgrade;
    }
}
```

- [ ] **Step 2: Install dependencies and build**

```bash
cd /root/skill_mgr
npm install
npm run build
```

- [ ] **Step 3: Start server and test**

```bash
npm start
# In another terminal:
curl http://localhost:5000/api/dashboard
# Should return JSON with dashboard data
```

- [ ] **Step 4: Verify via browser**

- [ ] **Step 5: Commit**

```bash
git add nginx.conf.example
git commit -m "feat: nginx config example and build verification"
```

---

## Self-Review Checklist

- [ ] Spec coverage: Dashboard ✅, Skills list ✅, Detail ✅, Compare ✅, Health ✅, History ✅, Rollback ✅, Install/Uninstall ✅
- [ ] No placeholders: All code blocks complete, no TODOs
- [ ] Type consistency: API paths match between frontend api.js and server routes ✅
- [ ] Self-review complete: async handlers fixed, all await imports properly inside async functions ✅
