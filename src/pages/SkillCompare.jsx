import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api.js";
import DiffViewer from "../components/DiffViewer.jsx";

export default function SkillCompare() {
  const { id } = useParams();
  const [agents, setAgents] = useState(["claude", "openclaw"]);
  const [left, setLeft] = useState(null);
  const [right, setRight] = useState(null);
  const [matches, setMatches] = useState([]);

  useEffect(() => {
    loadComparison();
  }, [id, agents]);

  async function loadComparison() {
    try {
      const data = await api.compareSkill(id, agents.join(","));
      const candidates = data.others.length > 0 ? data.others : [data.skill];
      setMatches(candidates);
      const sorted = [...candidates].sort((a, b) => {
        const order = agents;
        const aIndex = order.indexOf(a.agent_type);
        const bIndex = order.indexOf(b.agent_type);
        return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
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
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-bold text-sky-600">Skill Compare</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            技能内容对比
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            选择两个 Agent，快速定位同名技能的内容差异。
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-3xl border border-white/80 bg-white/90 p-4 shadow-[0_18px_50px_rgba(15,23,42,0.06)] sm:flex-row sm:items-center">
        <select
          value={agents[0]}
          onChange={(e) => setAgent(0, e.target.value)}
          className="h-11 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 outline-none transition focus:border-sky-300 focus:ring-4 focus:ring-sky-100"
        >
          <option value="claude">Claude Code</option>
          <option value="openclaw">OpenClaw</option>
          <option value="hermes">Hermes</option>
          <option value="codex">Codex</option>
          <option value="global">全局技能库</option>
          <option value="local">本地共享</option>
          <option value="private">本地私有</option>
        </select>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-500">
          对比
        </span>
        <select
          value={agents[1]}
          onChange={(e) => setAgent(1, e.target.value)}
          className="h-11 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 outline-none transition focus:border-sky-300 focus:ring-4 focus:ring-sky-100"
        >
          <option value="claude">Claude Code</option>
          <option value="openclaw">OpenClaw</option>
          <option value="hermes">Hermes</option>
          <option value="codex">Codex</option>
          <option value="global">全局技能库</option>
          <option value="local">本地共享</option>
          <option value="private">本地私有</option>
        </select>
        <span className="text-sm font-medium text-slate-500">
          匹配到 {matches.length} 个同名技能
        </span>
      </div>

      <DiffViewer left={left} right={right} />

      {left && !right && (
        <div className="rounded-3xl border border-amber-100 bg-amber-50 p-5 text-sm text-amber-800">
          当前筛选下只找到一个同名技能。请选择另一个包含该技能的 Agent，或确认它目前只存在于{" "}
          <span className="font-black">{left.agent_name}</span>。
        </div>
      )}

      {left && right && (
        <div className="rounded-3xl border border-white/80 bg-white/90 p-5 text-sm shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
          <p className="mb-4 font-black text-slate-950">差异摘要</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl bg-emerald-50 p-4">
              <p className="text-xs font-bold text-emerald-700">新增/变更行</p>
              <span className="mt-2 block text-2xl font-black text-emerald-700">
                {
                  right.content
                    .split("\n")
                    .filter((l, i) => l !== (left.content.split("\n")[i] || ""))
                    .length
                }
              </span>
            </div>
            <div className="rounded-2xl bg-rose-50 p-4">
              <p className="text-xs font-bold text-rose-700">删除/变更行</p>
              <span className="mt-2 block text-2xl font-black text-rose-700">
                {
                  left.content
                    .split("\n")
                    .filter(
                      (l, i) => l !== (right.content.split("\n")[i] || ""),
                    ).length
                }
              </span>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="text-xs font-bold text-slate-600">总行数</p>
              <span className="mt-2 block text-2xl font-black text-slate-800">
                {Math.max(
                  left.content.split("\n").length,
                  right.content.split("\n").length,
                )}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
