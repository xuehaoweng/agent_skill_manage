import React from "react";

export default function DiffViewer({ left, right }) {
  if (!left && !right)
    return <p className="text-gray-500">Select agents to compare</p>;

  const leftLines = (left?.content || "").split("\n");
  const rightLines = (right?.content || "").split("\n");
  const maxLines = Math.max(leftLines.length, rightLines.length);

  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="border rounded-lg overflow-hidden">
        <div className="bg-gray-100 px-3 py-1 font-medium text-sm border-b">
          {left?.agent_name || "Agent A"}
        </div>
        <div className="p-3 font-mono text-sm overflow-auto max-h-96">
          {leftLines.map((line, i) => {
            const rightLine = rightLines[i] || "";
            const isDiff = line !== rightLine;
            return (
              <div
                key={i}
                className={`px-2 py-0.5 ${isDiff ? "bg-red-50" : ""}`}
              >
                <span className="text-gray-400 mr-2 select-none">{i + 1}</span>
                {line || <span className="text-gray-300">·</span>}
              </div>
            );
          })}
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <div className="bg-gray-100 px-3 py-1 font-medium text-sm border-b">
          {right?.agent_name || "Agent B"}
        </div>
        <div className="p-3 font-mono text-sm overflow-auto max-h-96">
          {rightLines.map((line, i) => {
            const leftLine = leftLines[i] || "";
            const isDiff = line !== leftLine;
            return (
              <div
                key={i}
                className={`px-2 py-0.5 ${isDiff ? "bg-green-50" : ""}`}
              >
                <span className="text-gray-400 mr-2 select-none">{i + 1}</span>
                {line || <span className="text-gray-300">·</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
