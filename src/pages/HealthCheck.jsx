import React, { useEffect, useState } from "react";
import { api } from "../api.js";

export default function HealthCheck() {
  const [issues, setIssues] = useState([]);
  const [agentFilter, setAgentFilter] = useState("");

  useEffect(() => {
    loadHealth();
  }, [agentFilter]);

  async function loadHealth() {
    try {
      const data = await api.health(agentFilter || undefined);
      setIssues(data);
    } catch (err) {
      console.error(err);
    }
  }

  const errorIssues = issues.filter((i) => i.severity === "error");
  const warningIssues = issues.filter((i) => i.severity === "warning");

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Health Check</h1>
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
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-red-50 rounded-xl p-4">
          <h2 className="font-semibold text-red-700">
            Errors ({errorIssues.length})
          </h2>
          {errorIssues.length === 0 && (
            <p className="text-green-600 mt-2">No errors found!</p>
          )}
          {errorIssues.map((issue, i) => (
            <div key={i} className="mt-2 p-2 bg-white rounded text-sm">
              <p className="font-medium">
                {issue.skill} ({issue.agent})
              </p>
              <p className="text-red-600">{issue.message}</p>
            </div>
          ))}
        </div>

        <div className="bg-yellow-50 rounded-xl p-4">
          <h2 className="font-semibold text-yellow-700">
            Warnings ({warningIssues.length})
          </h2>
          {warningIssues.length === 0 && (
            <p className="text-green-600 mt-2">No warnings found!</p>
          )}
          {warningIssues.map((issue, i) => (
            <div key={i} className="mt-2 p-2 bg-white rounded text-sm">
              <p className="font-medium">
                {issue.skill} ({issue.agent})
              </p>
              <p className="text-yellow-600">{issue.message}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
