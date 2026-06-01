import React from "react";
import { Link, useLocation } from "react-router-dom";

const nav = [
  { path: "/", label: "工作台", desc: "总览", icon: "G" },
  { path: "/skills", label: "技能资产", desc: "检索与管理", icon: "S" },
  { path: "/health", label: "健康巡检", desc: "风险与建议", icon: "H" },
];

export default function Layout({ children }) {
  const location = useLocation();
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,#e8f3ff_0,#f7fbff_34%,#f8fafc_68%)] text-slate-900">
      <aside className="z-10 border-r border-white/70 bg-white/80 px-5 py-6 shadow-[0_24px_80px_rgba(15,23,42,0.08)] backdrop-blur-xl lg:fixed lg:inset-y-0 lg:left-0 lg:w-72">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-teal-400 text-sm font-black text-white shadow-lg shadow-sky-200">
            SH
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-slate-950">
              SkillHub
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Agent 技能运营控制台
            </p>
          </div>
        </div>
        <nav className="grid gap-2 sm:grid-cols-3 lg:block lg:space-y-2">
          {nav.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`group flex items-center gap-3 rounded-2xl px-3 py-3 transition ${
                location.pathname === item.path
                  ? "bg-slate-950 text-white shadow-lg shadow-slate-200"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <span
                className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-black ${
                  location.pathname === item.path
                    ? "bg-white/15 text-white"
                    : "bg-white text-sky-600 shadow-sm ring-1 ring-slate-200"
                }`}
              >
                {item.icon}
              </span>
              <span>
                <span className="block text-sm font-bold">{item.label}</span>
                <span
                  className={`block text-xs ${
                    location.pathname === item.path
                      ? "text-slate-300"
                      : "text-slate-400"
                  }`}
                >
                  {item.desc}
                </span>
              </span>
            </Link>
          ))}
        </nav>
        <div className="absolute bottom-6 left-5 right-5 hidden rounded-3xl border border-sky-100 bg-gradient-to-br from-sky-50 to-teal-50 p-4 lg:block">
          <p className="text-sm font-bold text-slate-900">多 Agent 协同</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            统一扫描、比对和回滚本机技能资产。
          </p>
        </div>
      </aside>
      <main className="min-h-screen px-4 py-6 sm:px-6 lg:ml-72 lg:px-8 lg:py-7">
        {children}
      </main>
    </div>
  );
}
