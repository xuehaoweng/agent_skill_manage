import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api.js";
import DiffViewer from "../components/DiffViewer.jsx";

export default function SkillCompare() {
  const { id } = useParams();
  const [agents, setAgents] = useState(["claude", "openclaw"]);
  const [left, setLeft] = useState(null);
  const [right, setRight] = useState(null);
  const [allVersions, setAllVersions] = useState([]);

  useEffect(() => {
    loadComparison();
  }, [id, agents]);

  async function loadComparison() {
    try {
      const data = await api.compareSkill(id, agents.join(","));
      setAllVersions(data.others);
      // First agent = left, second = right
      const sorted = data.others.sort((a, b) => {
        const order = agents;
        return order.indexOf(a.agent_type) - order.indexOf(b.agent_type);
      });
      setLeft(sorted[0] || null);
      setRight(sorted[1] || null);
    } catch (err) {
      console.error(err);
    }
  }

  function setAgent(index, value) {
    const newAgents = [...agents];
    newAgents[index] = value;
    setAgents(newAgents);
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Compare Skill</h1>
      </div>

      <div className="flex gap-4">
        <select
          value={agents[0]}
          onChange={(e) => setAgent(0, e.target.value)}
          className="px-4 py-2 border rounded-lg"
        >
          <option value="claude">Claude Code</option>
          <option value="openclaw">OpenClaw</option>
          <option value="hermes">Hermes</option>
          <option value="codex">Codex</option>
        </select>
        <span className="self-center text-gray-500">vs</span>
        <select
          value={agents[1]}
          onChange={(e) => setAgent(1, e.target.value)}
          className="px-4 py-2 border rounded-lg"
        >
          <option value="claude">Claude Code</option>
          <option value="openclaw">OpenClaw</option>
          <option value="hermes">Hermes</option>
          <option value="codex">Codex</option>
        </select>
      </div>

      <DiffViewer left={left} right={right} />

      {left && right && (
        <div className="bg-white rounded-xl shadow p-4 text-sm">
          <p className="font-semibold mb-2">Diff Summary</p>
          <div className="grid grid-cols-3 gap-4">
            <div>
              Added lines:{" "}
              <span className="font-bold text-green-600">
                {
                  right.content
                    .split("\n")
                    .filter((l, i) => l !== (left.content.split("\n")[i] || ""))
                    .length
                }
              </span>
            </div>
            <div>
              Removed lines:{" "}
              <span className="font-bold text-red-600">
                {
                  left.content
                    .split("\n")
                    .filter(
                      (l, i) => l !== (right.content.split("\n")[i] || ""),
                    ).length
                }
              </span>
            </div>
            <div>
              Total lines:{" "}
              <span className="font-bold">
                {Math.max(
                  left.content.split("\n").length,
                  right.content.split("\n").length,
                )}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
