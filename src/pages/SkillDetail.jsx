import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api.js";
import Markdown from "../components/Markdown.jsx";
import SkillBadge from "../components/SkillBadge.jsx";

export default function SkillDetail() {
  const { id } = useParams();
  const [skill, setSkill] = useState(null);
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, [id]);

  async function load() {
    try {
      setLoading(true);
      const [s, v] = await Promise.all([api.skill(id), api.skillVersions(id)]);
      setSkill(s);
      setVersions(v);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleRollback(version) {
    if (!confirm(`确认回滚到 v${version.version_number}？`)) return;
    try {
      await api.rollback(id, version.version_number);
      alert("回滚成功");
      load();
    } catch (err) {
      alert("回滚失败：" + err.message);
    }
  }

  if (loading)
    return <div className="rounded-3xl bg-white p-6 text-slate-500">加载中...</div>;
  if (!skill)
    return <div className="rounded-3xl bg-white p-6 text-slate-500">未找到技能</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-sm font-bold text-sky-600">Skill Detail</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">
            {skill.name}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <SkillBadge type={skill.agent_type} />
            <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-500 ring-1 ring-slate-200">
              {skill.path}
            </span>
          </div>
        </div>
        <Link
          to="/skills"
          className="rounded-2xl bg-white px-4 py-2 text-sm font-black text-slate-600 shadow-sm ring-1 ring-slate-200 transition hover:text-sky-700 hover:ring-sky-200"
        >
          返回列表
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_21rem]">
        <div className="space-y-6">
          <div className="rounded-3xl border border-white/80 bg-white/90 p-6 shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
            <h2 className="text-lg font-black text-slate-950">技能说明</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              {skill.description || "暂无描述"}
            </p>
          </div>

          <div className="rounded-3xl border border-white/80 bg-white/90 p-6 shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-slate-950">最新内容</h2>
                <p className="mt-1 text-sm text-slate-500">
                  当前扫描保存的 SKILL.md 内容
                </p>
              </div>
              <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700 ring-1 ring-sky-100">
                v{versions[0]?.version_number || 1}
              </span>
            </div>
            <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-5">
              <Markdown content={versions[0]?.content || ""} />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-3xl border border-white/80 bg-white/90 p-5 shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
            <h2 className="font-black text-slate-950">触发词</h2>
            {skill.trigger_words.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {skill.trigger_words.map((t, i) => (
                  <span
                    key={i}
                    className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700 ring-1 ring-sky-100"
                  >
                    {t}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">未配置触发词</p>
            )}
          </div>

          <div className="rounded-3xl border border-white/80 bg-white/90 p-5 shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
            <h2 className="font-black text-slate-950">依赖项</h2>
            {skill.dependencies.length > 0 ? (
              <ul className="mt-3 space-y-2 text-sm">
                {skill.dependencies.map((d, i) => (
                  <li
                    key={i}
                    className="rounded-2xl bg-slate-50 px-3 py-2 font-medium text-slate-600"
                  >
                    {d}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-slate-500">无外部依赖</p>
            )}
          </div>

          <div className="rounded-3xl border border-white/80 bg-white/90 p-5 shadow-[0_18px_50px_rgba(15,23,42,0.06)]">
            <h2 className="font-black text-slate-950">版本历史</h2>
            <div className="mt-3 space-y-3">
              {versions.map((v) => (
                <div
                  key={v.id}
                  className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3 text-sm"
                >
                  <div className="flex justify-between gap-3">
                    <span className="font-black text-slate-800">
                      v{v.version_number}
                    </span>
                    <span className="text-xs text-slate-500">
                      {new Date(v.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{v.message}</p>
                  {v.version_number !== 1 && (
                    <button
                      onClick={() => handleRollback(v)}
                      className="mt-2 text-xs font-black text-sky-700 hover:text-sky-900"
                    >
                      回滚到此版本
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
