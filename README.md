# SkillHub 控制台

SkillHub 控制台是一个自托管的 AI Agent 技能管理台，用于统一扫描、查看、检索、对比和回滚本机多个 Agent 的 `SKILL.md` 技能资产。

项目当前支持 Claude Code、OpenClaw、Hermes、Codex、全局技能库和本地技能目录。前端是 React + Vite，后端是 Express，数据存储使用 SQLite。

## 功能

- 工作台总览：展示技能总数、健康状态、Agent 分布和最近扫描记录。
- 全量扫描：递归查找各技能根目录下的所有 `SKILL.md`。
- 技能资产库：按关键词和 Agent 类型检索技能。
- 技能详情：查看描述、触发词、依赖、文件路径和历史版本。
- 内容对比：对比同名技能在不同 Agent 中的内容差异。
- 健康巡检：检查缺失文件、缺失描述和软链接异常。
- 版本记录：扫描时检测内容 hash，变化后自动保存新版本。
- 回滚：把技能内容恢复到指定历史版本。

## 扫描范围

默认扫描以下目录：

| 类型 | 路径 |
| --- | --- |
| Claude Code | `/root/.claude/skills` |
| OpenClaw | `/root/.openclaw/skills` |
| Hermes | `/root/.hermes/skills` |
| Codex | `/root/.codex/skills` |
| 全局技能库 | `/root/.agents/skills` |
| 本地共享 | `/root/skills` |
| 本地私有 | `/root/self_skills` |

扫描器会递归查找这些目录下的 `SKILL.md`。因此类似 `/root/.codex/skills/design/frontend-design/SKILL.md` 这样的多层路径也会被纳入。

## 快速启动

安装依赖：

```bash
npm install
```

开发模式：

```bash
npm run dev
```

生产构建：

```bash
npm run build
npm start
```

默认后端端口是 `5000`。Vite 开发服务端口在 `vite.config.js` 中配置。

## 常用 API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| `GET` | `/api/dashboard` | 获取工作台统计 |
| `POST` | `/api/scan` | 全量扫描所有 Agent |
| `POST` | `/api/scan/:agent` | 扫描指定 Agent 类型 |
| `GET` | `/api/skills` | 查询技能列表 |
| `GET` | `/api/skills/:id` | 查询技能详情 |
| `GET` | `/api/skills/:id/versions` | 查询历史版本 |
| `POST` | `/api/skills/:id/rollback/:version` | 回滚到指定版本 |
| `GET` | `/api/skills/:id/compare?agents=claude,codex` | 对比同名技能 |
| `GET` | `/api/health` | 健康巡检 |

## 数据库

项目使用本地 SQLite 文件 `data.db`，启动后会自动执行初始化迁移并确保默认 Agent 根目录存在。

运行时产生的数据库文件、构建产物和依赖目录不会提交到 Git：

- `data.db`
- `data.db-shm`
- `data.db-wal`
- `dist/`
- `node_modules/`

## 备注

如果本机 Node 版本过新，`better-sqlite3` 这类 native 依赖可能需要重新安装或使用兼容的 Node LTS 版本运行。
