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
    <div className="space-y-4">
      <div className="flex gap-4">
        <input
          type="text"
          placeholder="Search skills..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-4 py-2 border rounded-lg"
        />
        <select
          value={agentFilter}
          onChange={(e) => setAgentFilter(e.target.value)}
          className="px-4 py-2 border rounded-lg"
        >
          <option value="">All Agents</option>
          <option value="claude">Claude Code</option>
          <option value="openclaw">OpenClaw</option>
          <option value="hermes">Hermes</option>
          <option value="codex">Codex</option>
          <option value="local">Local Shared</option>
          <option value="private">Local Private</option>
        </select>
      </div>

      <div className="bg-white rounded-xl shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left">Name</th>
              <th className="px-4 py-3 text-left">Agent</th>
              <th className="px-4 py-3 text-left">Triggers</th>
              <th className="px-4 py-3 text-left">Description</th>
              <th className="px-4 py-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {skills.map((skill) => (
              <tr key={skill.id} className="border-t hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{skill.name}</td>
                <td className="px-4 py-3">
                  <SkillBadge type={skill.agent_type} />
                </td>
                <td className="px-4 py-3 text-sm text-gray-500">
                  {skill.trigger_words.length}
                </td>
                <td className="px-4 py-3 text-sm text-gray-600 truncate max-w-xs">
                  {skill.description}
                </td>
                <td className="px-4 py-3">
                  <Link
                    to={`/skills/${skill.id}`}
                    className="text-blue-600 hover:underline text-sm"
                  >
                    View
                  </Link>
                  <Link
                    to={`/skills/${skill.id}/compare`}
                    className="text-gray-500 hover:underline text-sm ml-2"
                  >
                    Compare
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {skills.length === 0 && (
          <p className="p-4 text-center text-gray-500">No skills found</p>
        )}
      </div>
    </div>
  );
}
