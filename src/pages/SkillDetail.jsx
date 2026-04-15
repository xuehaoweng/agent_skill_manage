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
    if (!confirm(`Rollback to version ${version.version_number}?`)) return;
    try {
      await api.rollback(id, version.version_number);
      alert("Rollback successful");
      load();
    } catch (err) {
      alert("Rollback failed: " + err.message);
    }
  }

  if (loading) return <div className="p-4">Loading...</div>;
  if (!skill) return <div className="p-4">Skill not found</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold">{skill.name}</h1>
          <div className="flex gap-2 mt-2">
            <SkillBadge type={skill.agent_type} />
            <span className="text-sm text-gray-500">{skill.path}</span>
          </div>
        </div>
        <Link to="/skills" className="text-gray-500 hover:text-gray-700">
          ← Back
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold mb-2">Description</h2>
            <p className="text-gray-700">
              {skill.description || "No description"}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold mb-2">Latest Content</h2>
            <Markdown content={versions[0]?.content || ""} />
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold mb-2">Trigger Words</h2>
            {skill.trigger_words.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {skill.trigger_words.map((t, i) => (
                  <span
                    key={i}
                    className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs"
                  >
                    {t}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">None</p>
            )}
          </div>

          <div className="bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold mb-2">Dependencies</h2>
            {skill.dependencies.length > 0 ? (
              <ul className="text-sm space-y-1">
                {skill.dependencies.map((d, i) => (
                  <li key={i} className="text-gray-600">
                    {d}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-500 text-sm">None</p>
            )}
          </div>

          <div className="bg-white rounded-xl shadow p-4">
            <h2 className="font-semibold mb-2">Version History</h2>
            <div className="space-y-2">
              {versions.map((v) => (
                <div key={v.id} className="text-sm border-b pb-2">
                  <div className="flex justify-between">
                    <span className="font-medium">v{v.version_number}</span>
                    <span className="text-gray-500">
                      {new Date(v.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-gray-500 text-xs">{v.message}</p>
                  {v.version_number !== 1 && (
                    <button
                      onClick={() => handleRollback(v)}
                      className="text-blue-600 text-xs hover:underline mt-1"
                    >
                      Rollback to this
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
