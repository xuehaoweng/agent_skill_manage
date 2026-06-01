import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import SkillBadge from "../components/SkillBadge.jsx";

export default function SkillsList() {
  const [skills, setSkills] = useState([]);
  const [search, setSearch] = useState("");
  const [agentFilter, setAgentFilter] = useState("");

  useEffect(() => {
    loadSkills();
  }, [search, agentFilter]);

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
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-bold text-sky-600">Skill Assets</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            技能资产库
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            检索、查看并对比不同 Agent 下的技能配置。
          </p>
        </div>
        <div className="rounded-full bg-white px-4 py-2 text-sm font-bold text-slate-600 shadow-sm ring-1 ring-slate-200">
          当前 {skills.length} 条
        </div>
      </div>

      <div className="rounded-3xl border border-white/80 bg-white/90 p-4 shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row">
          <input
            type="text"
            placeholder="搜索技能名称或描述"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-11 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-100"
          />
          <select
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            className="h-11 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 outline-none transition focus:border-sky-300 focus:ring-4 focus:ring-sky-100"
          >
            <option value="">全部 Agent</option>
            <option value="claude">Claude Code</option>
            <option value="openclaw">OpenClaw</option>
            <option value="hermes">Hermes</option>
            <option value="codex">Codex</option>
            <option value="global">全局技能库</option>
            <option value="local">本地共享</option>
            <option value="private">本地私有</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-100">
          <table className="w-full min-w-[880px] table-fixed">
            <thead className="bg-slate-50">
            <tr>
              <th className="w-[18%] px-5 py-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                技能名称
              </th>
              <th className="w-[14%] px-5 py-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                所属 Agent
              </th>
              <th className="w-[10%] px-5 py-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                触发词
              </th>
              <th className="w-[42%] px-5 py-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                描述
              </th>
              <th className="w-[16%] px-5 py-4 text-left text-xs font-black uppercase tracking-wide text-slate-500">
                操作
              </th>
            </tr>
          </thead>
          <tbody>
            {skills.map((skill) => (
              <tr
                key={skill.id}
                className="border-t border-slate-100 bg-white transition hover:bg-sky-50/40"
              >
                <td className="truncate px-5 py-4 font-black text-slate-900">
                  {skill.name}
                </td>
                <td className="px-5 py-4">
                  <SkillBadge type={skill.agent_type} />
                </td>
                <td className="px-5 py-4 text-sm text-slate-500">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
                    {skill.trigger_words.length} 个
                  </span>
                </td>
                <td className="max-w-sm truncate px-5 py-4 text-sm text-slate-500">
                  {skill.description || "暂无描述"}
                </td>
                <td className="px-5 py-4">
                  <div className="flex min-w-[7.5rem] flex-nowrap items-center gap-2">
                  <Link
                    to={`/skills/${skill.id}`}
                    className="inline-flex h-8 min-w-[3.25rem] shrink-0 items-center justify-center rounded-full bg-slate-950 px-3 text-xs font-black text-white transition hover:bg-sky-600"
                  >
                    查看
                  </Link>
                  <Link
                    to={`/skills/${skill.id}/compare`}
                    className="inline-flex h-8 min-w-[3.25rem] shrink-0 items-center justify-center rounded-full bg-white px-3 text-xs font-black text-slate-600 ring-1 ring-slate-200 transition hover:text-sky-700 hover:ring-sky-200"
                  >
                    对比
                  </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        {skills.length === 0 && (
          <div className="p-10 text-center">
            <p className="text-base font-black text-slate-800">暂无匹配技能</p>
            <p className="mt-2 text-sm text-slate-500">
              调整关键词或 Agent 筛选条件后再试。
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
