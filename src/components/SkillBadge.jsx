import React from "react";

const agentColors = {
  claude: "bg-violet-50 text-violet-700 ring-violet-100",
  openclaw: "bg-orange-50 text-orange-700 ring-orange-100",
  hermes: "bg-teal-50 text-teal-700 ring-teal-100",
  codex: "bg-sky-50 text-sky-700 ring-sky-100",
  global: "bg-fuchsia-50 text-fuchsia-700 ring-fuchsia-100",
  local: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  private: "bg-slate-100 text-slate-700 ring-slate-200",
};

const agentLabels = {
  claude: "Claude Code",
  openclaw: "OpenClaw",
  hermes: "Hermes",
  codex: "Codex",
  global: "全局技能",
  local: "共享",
  private: "私有",
};

export default function SkillBadge({ type, label }) {
  const cls = agentColors[type] || "bg-slate-100 text-slate-700 ring-slate-200";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ring-1 ${cls}`}
    >
      {label || agentLabels[type] || type}
    </span>
  );
}
