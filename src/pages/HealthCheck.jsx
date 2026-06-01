import React, { useEffect, useState } from "react";
import { api } from "../api.js";

export default function HealthCheck() {
  const [issues, setIssues] = useState([]);
  const [agentFilter, setAgentFilter] = useState("");

  useEffect(() => {
    loadHealth();
  }, [agentFilter]);

  async function loadHealth() {
    try {
      const data = await api.health(agentFilter || undefined);
      setIssues(data);
    } catch (err) {
      console.error(err);
    }
  }

  const errorIssues = issues.filter((i) => i.severity === "error");
  const warningIssues = issues.filter((i) => i.severity === "warning");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-bold text-sky-600">Health Check</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            健康巡检
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            检查缺失文件、配置缺口与软链接异常。
          </p>
        </div>
        <select
          value={agentFilter}
          onChange={(e) => setAgentFilter(e.target.value)}
          className="h-11 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm outline-none transition focus:border-sky-300 focus:ring-4 focus:ring-sky-100"
        >
          <option value="">全部 Agent</option>
          <option value="claude">Claude Code</option>
          <option value="openclaw">OpenClaw</option>
          <option value="hermes">Hermes</option>
          <option value="codex">Codex</option>
          <option value="global">全局技能库</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className="rounded-3xl border border-rose-100 bg-white/90 p-6 shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-black text-rose-700">错误</h2>
              <p className="mt-1 text-sm text-slate-500">需要优先处理</p>
            </div>
            <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-black text-rose-700 ring-1 ring-rose-100">
              {errorIssues.length}
            </span>
          </div>
          {errorIssues.length === 0 && (
            <p className="rounded-2xl bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
              暂未发现错误
            </p>
          )}
          {errorIssues.map((issue, i) => (
            <div
              key={i}
              className="mt-3 rounded-2xl border border-rose-100 bg-rose-50/60 p-4 text-sm"
            >
              <p className="font-black text-slate-900">
                {issue.skill} ({issue.agent})
              </p>
              <p className="mt-1 text-rose-700">{issue.message}</p>
            </div>
          ))}
        </div>

        <div className="rounded-3xl border border-amber-100 bg-white/90 p-6 shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-black text-amber-700">提醒</h2>
              <p className="mt-1 text-sm text-slate-500">建议补齐配置</p>
            </div>
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-black text-amber-700 ring-1 ring-amber-100">
              {warningIssues.length}
            </span>
          </div>
          {warningIssues.length === 0 && (
            <p className="rounded-2xl bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
              暂未发现提醒
            </p>
          )}
          {warningIssues.map((issue, i) => (
            <div
              key={i}
              className="mt-3 rounded-2xl border border-amber-100 bg-amber-50/60 p-4 text-sm"
            >
              <p className="font-black text-slate-900">
                {issue.skill} ({issue.agent})
              </p>
              <p className="mt-1 text-amber-700">{issue.message}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
