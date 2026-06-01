import React from "react";

export default function DiffViewer({ left, right }) {
  if (!left && !right)
    return (
      <div className="rounded-3xl border border-dashed border-slate-200 bg-white/80 p-10 text-center text-sm text-slate-500">
        请选择两个 Agent 进行内容对比
      </div>
    );

  const leftLines = (left?.content || "").split("\n");
  const rightLines = (right?.content || "").split("\n");
  const maxLines = Math.max(leftLines.length, rightLines.length);
  const rows = Array.from({ length: maxLines }, (_, i) => i);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
        <div className="border-b border-slate-100 bg-slate-50 px-5 py-3 text-sm font-black text-slate-800">
          {left?.agent_name || "Agent A"}
        </div>
        <div className="max-h-[32rem] overflow-auto p-4 font-mono text-sm">
          {rows.map((i) => {
            const line = leftLines[i] || "";
            const rightLine = rightLines[i] || "";
            const isDiff = line !== rightLine;
            return (
              <div
                key={i}
                className={`rounded-lg px-2 py-0.5 ${
                  isDiff ? "bg-rose-50 text-rose-900" : "text-slate-700"
                }`}
              >
                <span className="mr-2 select-none text-slate-400">{i + 1}</span>
                {line || <span className="text-slate-300">·</span>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
        <div className="border-b border-slate-100 bg-slate-50 px-5 py-3 text-sm font-black text-slate-800">
          {right?.agent_name || "Agent B"}
        </div>
        <div className="max-h-[32rem] overflow-auto p-4 font-mono text-sm">
          {rows.map((i) => {
            const line = rightLines[i] || "";
            const leftLine = leftLines[i] || "";
            const isDiff = line !== leftLine;
            return (
              <div
                key={i}
                className={`rounded-lg px-2 py-0.5 ${
                  isDiff ? "bg-emerald-50 text-emerald-900" : "text-slate-700"
                }`}
              >
                <span className="mr-2 select-none text-slate-400">{i + 1}</span>
                {line || <span className="text-slate-300">·</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
