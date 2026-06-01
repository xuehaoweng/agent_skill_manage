import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import StatCard from "../components/StatCard.jsx";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    loadDashboard();
  }, []);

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

  if (!data)
    return <div className="rounded-3xl bg-white p-6 text-slate-500">加载中...</div>;

  return (
    <div className="space-y-7">
      <div className="overflow-hidden rounded-[2rem] border border-white/80 bg-slate-950 shadow-[0_24px_80px_rgba(15,23,42,0.16)]">
        <div className="relative px-8 py-7">
          <div className="absolute right-0 top-0 h-40 w-80 rounded-bl-full bg-gradient-to-br from-sky-400/30 to-teal-300/10" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-bold text-teal-200">
                SkillOps Console
              </p>
              <h1 className="mt-2 text-3xl font-black tracking-tight text-white">
                技能资产工作台
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-300">
                汇总本机多 Agent 技能目录，持续追踪版本、健康状态与分布情况。
              </p>
            </div>
            <button
              onClick={handleScan}
              disabled={scanning}
              className="rounded-2xl bg-white px-5 py-3 text-sm font-black text-slate-950 shadow-xl shadow-sky-950/20 transition hover:-translate-y-0.5 hover:bg-sky-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {scanning ? "扫描中..." : "立即全量扫描"}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="技能总数" value={data.totalSkills} icon="SK" color="blue" />
        <StatCard
          label="健康技能"
          value={data.healthStats?.ok || 0}
          icon="OK"
          color="green"
        />
        <StatCard
          label="待处理风险"
          value={data.healthStats?.missing || 0}
          icon="!"
          color="yellow"
        />
        <StatCard
          label="接入 Agent"
          value={data.skillsByAgent.length}
          icon="AI"
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.08fr_0.92fr]">
        <div className="rounded-3xl border border-white/80 bg-white/90 p-6 shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-black text-slate-950">
                Agent 技能分布
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                查看各运行环境的技能覆盖情况
              </p>
            </div>
            <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700 ring-1 ring-sky-100">
              {data.totalSkills} 个技能
            </span>
          </div>
          <div className="space-y-4">
            {data.skillsByAgent.map((a) => {
              const percent =
                data.totalSkills > 0 ? Math.round((a.count / data.totalSkills) * 100) : 0;
              return (
                <div key={a.type}>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="font-bold text-slate-700">{a.name}</span>
                    <span className="text-slate-500">
                      {a.count} 个 · {percent}%
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 to-teal-400"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-white/80 bg-white/90 p-6 shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
          <div className="mb-5">
            <h2 className="text-lg font-black text-slate-950">最近扫描</h2>
            <p className="mt-1 text-sm text-slate-500">
              最近一次资产同步记录
            </p>
          </div>
          <div className="space-y-3">
            {data.lastScan.length === 0 && (
              <p className="rounded-2xl bg-slate-50 p-4 text-sm text-slate-500">
                暂无扫描记录
              </p>
            )}
            {data.lastScan.map((s, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3"
              >
                <div>
                  <p className="text-sm font-bold text-slate-800">{s.name}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(s.scanned_at).toLocaleString()}
                  </p>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-slate-700 ring-1 ring-slate-200">
                  {s.skills_found} 个
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
