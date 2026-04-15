# Skill Manager — 设计规格书

## 1. Overview

**项目名称**：Skill Manager
**定位**：自托管的私人 Skill Hub，集中管理 Claude Code、OpenClaw、Hermes、Codex 等多个 AI Agent 的 skills，支持本地自定义 skills 的统一查看、搜索、安装、历史版本管理和回滚。

**目标用户**：使用多个 AI coding agents 的开发者，有自定义 skills 需迭代管理。

---

## 2. 功能需求

### 2.1 核心功能

| 功能 | 描述 |
|------|------|
| **概览仪表盘** | 展示各 agent skills 数量、分布饼图、最近扫描时间、健康状态 |
| **搜索/筛选** | 关键词全文搜索，支持按 agent 类型、skill 名称筛选 |
| **Skill 详情** | 展示说明（description）、触发词（trigger_words）、依赖（dependencies）、所属 agents |
| **安装/卸载** | 一键将 skill 安装到指定 agent（软链接），或从 agent 卸载 |
| **对比视图** | 同一 skill 在不同 agent 里的内容并排对比，高亮差异 |
| **健康检查** | 检测 skill 配置错误、缺失依赖、权限问题，提示修复建议 |
| **历史版本** | 记录 skill 每次扫描的内容变化，时间线展示 |
| **回滚** | 恢复到任意历史版本 |

### 2.2 自管理能力

- 启动时自动扫描预设路径
- 无需额外部署数据库依赖

---

## 3. 技术方案

### 3.1 技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | React 18 + Vite |
| 后端框架 | Express.js（内置静态服务器） |
| 数据库 | SQLite（better-sqlite3） |
| 样式 | Tailwind CSS 或 纯 CSS |
| 部署 | 静态包 + nginx，开源友好 |

### 3.2 项目结构

```
skill_mgr/
├── src/                          # React 前端源码
│   ├── components/               # 复用组件
│   ├── pages/                    # 页面组件
│   │   ├── Dashboard.jsx
│   │   ├── SkillsList.jsx
│   │   ├── SkillDetail.jsx
│   │   ├── SkillCompare.jsx
│   │   └── HealthCheck.jsx
│   ├── api/                      # 前端 API 调用封装
│   ├── App.jsx
│   └── main.jsx
├── server/                       # Express.js 后端
│   ├── index.js                  # 入口，静态文件服务
│   ├── api/                      # REST API 路由
│   │   ├── skills.js
│   │   ├── scan.js
│   │   ├── health.js
│   │   └── dashboard.js
│   ├── db/                       # SQLite + migrations
│   │   ├── index.js
│   │   └── migrations/
│   └── scanner/                   # 扫描各 agent skills 目录
│       └── index.js
├── dist/                         # npm run build 产物
├── package.json
└── nginx.conf.example
```

### 3.3 扫描路径

| Agent | Skills 目录 |
|-------|-------------|
| Claude Code | `/root/.claude/skills/` |
| OpenClaw | `/root/.openclaw/skills/` |
| Hermes | `/root/.hermes/skills/` |
| Codex | `/root/.codex/skills/` |
| 本地共享 | `/root/skills/` |
| 本地私有 | `/root/self_skills/` |

> 开源用户可自行配置路径扫描本地环境。

---

## 4. 数据库设计

### 4.1 ER 图

```
agents ──1:N──> skills ──1:N──> skill_versions
  │                    │
  └── scan_history ─────┘
```

### 4.2 表结构

**agents**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 主键 |
| name | TEXT | agent 显示名 |
| type | TEXT | claude / openclaw / hermes / codex |
| skills_dir | TEXT | 扫描路径 |
| created_at | DATETIME | 创建时间 |

**skills**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 主键 |
| agent_id | INTEGER FK | 所属 agent |
| name | TEXT | skill 名称 |
| path | TEXT | 绝对路径 |
| trigger_words | TEXT | 触发词（JSON 数组） |
| description | TEXT | 描述 |
| dependencies | TEXT | 依赖工具（JSON 数组） |
| content_hash | TEXT | 内容哈希 |
| is_symlink | INTEGER | 是否为软链接 |
| link_target | TEXT | 软链接目标（若有） |
| created_at | DATETIME | 首次发现时间 |
| updated_at | DATETIME | 最后更新时间 |

**skill_versions**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 主键 |
| skill_id | INTEGER FK | 所属 skill |
| version_number | INTEGER | 版本号 |
| content | TEXT | 完整内容 |
| content_hash | TEXT | 内容哈希 |
| created_at | DATETIME | 创建时间 |
| message | TEXT | 变更说明 |

**scan_history**
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 主键 |
| agent_id | INTEGER FK | 扫描的 agent |
| scanned_at | DATETIME | 扫描时间 |
| skills_found | INTEGER | 发现数量 |

---

## 5. API 设计

### 5.1 REST API

| Method | Path | 描述 |
|--------|------|------|
| GET | `/api/dashboard` | 仪表盘汇总统计 |
| POST | `/api/scan` | 全量扫描所有 agent |
| POST | `/api/scan/:agent` | 扫描指定 agent |
| GET | `/api/skills` | 列表（?agent=&search=&type= 筛选） |
| GET | `/api/skills/:id` | 详情 |
| GET | `/api/skills/:id/versions` | 历史版本 |
| POST | `/api/skills/:id/rollback/:version` | 回滚 |
| POST | `/api/skills/install` | 安装 skill |
| DELETE | `/api/skills/:id/uninstall/:agent` | 卸载 |
| GET | `/api/skills/:id/compare` | 对比（?agents=claude,openclaw） |
| GET | `/api/health` | 全量健康检查 |
| GET | `/api/health/:agent` | 指定 agent 健康检查 |

### 5.2 API 响应格式

```json
{
  "success": true,
  "data": { ... }
}
```

错误：
```json
{
  "success": false,
  "error": "Skill not found"
}
```

---

## 6. 前端页面

### 6.1 Dashboard
- 顶部：4 个 stat cards（总 skills 数、各 agent 数量、健康状态、最近扫描）
- 中部：skills 分布饼图、各 agent skills 数量柱状图
- 底部：最近扫描记录列表

### 6.2 Skills 列表
- 顶部：搜索框 + agent 类型多选筛选
- 表格列：名称、所属 agents、触发词数量、描述摘要、最近更新
- 行操作：查看详情、对比、卸载

### 6.3 Skill 详情
- 基本信息：名称、路径、描述、触发词、依赖
- 所属 agents 列表
- 版本历史时间线
- 内容预览（Markdown 渲染）

### 6.4 对比视图
- 顶部：选择两个 agent
- 主体：左右分栏，高亮差异行
- 底部：差异统计（新增行、删除行、修改行）

### 6.5 健康检查
- 问题列表：severity、问题描述、修复建议
- 一键修复按钮（常见问题）

---

## 7. Scanner 设计

### 7.1 扫描流程

```javascript
async function scanAgent(agent) {
  const dir = agent.skills_dir;
  const entries = await fs.readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isDirectory()) {
      const skillPath = path.join(dir, entry.name, 'SKILL.md');
      if (await fs.exists(skillPath)) {
        const skill = await parseSkill(skillPath);
        const hash = computeHash(skill.content);

        // 对比 hash，有变化则创建新版本
        if (hash !== skill.content_hash) {
          await createVersion(skill, hash);
        }
      }
    }
  }
}
```

### 7.2 Frontmatter 解析

SKILL.md 格式：
```markdown
---
name: agent-reach
description: Give your AI agent eyes to see the entire internet.
---

# Agent Reach — Usage Guide

...
```

用 `gray-matter` 或手动解析 YAML frontmatter。

---

## 8. 部署方案

### 8.1 开发
```bash
npm install
npm run dev   # Vite dev server + Express API
```

### 8.2 生产构建
```bash
npm run build  # 构建 React 静态文件到 dist/
npm start      # Express 静态服务 serve 静态包
```

### 8.3 nginx 配置（开源用户参考）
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
    }
}
```

---

## 9. Self-Scanning 能力

作为开源项目，用户拉取后应能自我扫描本地环境：

1. **启动时检测**：服务启动时自动扫描配置的路径
2. **配置化路径**：支持通过 `~/.skill-mgr/config.json` 或环境变量指定扫描路径
3. **跨平台兼容**：支持 Linux、macOS（路径适配）

---

## 10. 验收标准

- [ ] `npm run build` 构建成功
- [ ] `npm start` 启动后访问 `http://localhost:5000` 能看到 Dashboard
- [ ] 扫描能正确解析各 agent 的 skills 列表
- [ ] Skill 详情页面展示完整的描述和触发词
- [ ] 历史版本时间线正常显示
- [ ] 对比视图高亮显示两个 agent 的内容差异
- [ ] 回滚功能能将 skill 内容恢复到指定历史版本
- [ ] 健康检查能检测出配置问题并提供修复建议
