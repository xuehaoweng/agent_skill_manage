import React from "react";

const agentColors = {
  claude: "bg-purple-100 text-purple-700",
  openclaw: "bg-orange-100 text-orange-700",
  hermes: "bg-teal-100 text-teal-700",
  codex: "bg-blue-100 text-blue-700",
  local: "bg-green-100 text-green-700",
  private: "bg-gray-100 text-gray-700",
};

export default function SkillBadge({ type, label }) {
  const cls = agentColors[type] || "bg-gray-100 text-gray-700";
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-medium ${cls}`}>
      {label || type}
    </span>
  );
}
