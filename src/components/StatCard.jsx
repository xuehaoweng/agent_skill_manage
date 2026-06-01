import React from "react";

export default function StatCard({ label, value, icon, color = "blue" }) {
  const colors = {
    blue: "from-sky-500 to-blue-600 shadow-sky-100",
    green: "from-teal-400 to-emerald-500 shadow-teal-100",
    yellow: "from-amber-400 to-orange-500 shadow-amber-100",
    red: "from-rose-500 to-red-500 shadow-rose-100",
    purple: "from-indigo-500 to-violet-500 shadow-indigo-100",
  };
  return (
    <div className="group rounded-3xl border border-white/80 bg-white/90 p-5 shadow-[0_18px_50px_rgba(15,23,42,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_22px_60px_rgba(15,23,42,0.1)]">
      <div
        className={`mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${colors[color]} text-sm font-black text-white shadow-lg`}
      >
        {icon}
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <p className="mt-2 text-3xl font-black tracking-tight text-slate-950">
          {value}
        </p>
      </div>
    </div>
  );
}
