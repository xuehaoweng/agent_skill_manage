import React from "react";

export default function Markdown({ content }) {
  if (!content) return null;
  // Simple markdown rendering: headers, bold, lists, code blocks, line breaks
  const html = content
    .replace(
      /^### (.+)$/gm,
      '<h3 class="mt-5 mb-2 text-lg font-black text-slate-900">$1</h3>',
    )
    .replace(
      /^## (.+)$/gm,
      '<h2 class="mt-5 mb-2 text-xl font-black text-slate-950">$1</h2>',
    )
    .replace(
      /^# (.+)$/gm,
      '<h1 class="mt-5 mb-2 text-2xl font-black text-slate-950">$1</h1>',
    )
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(
      /`(.+?)`/g,
      '<code class="rounded bg-white px-1.5 py-0.5 text-sky-700 ring-1 ring-slate-200">$1</code>',
    )
    .replace(/^- (.+)$/gm, '<li class="ml-4 text-slate-600">$1</li>')
    .replace(/\n/g, "<br />");
  return (
    <div
      className="max-w-none text-sm leading-7 text-slate-600"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
