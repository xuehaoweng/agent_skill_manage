import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import StatCard from "../components/StatCard.jsx";

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    try {
      const d = await api.dashboard();
      setData(d);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleScan() {
    setScanning(true);
    try {
      await api.scan();
      await loadDashboard();
    } finally {
      setScanning(false);
    }
  }

  if (!data) return <div className="p-4">Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <button
          onClick={handleScan}
          disabled={scanning}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {scanning ? "Scanning..." : "🔄 Scan All"}
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard
          label="Total Skills"
          value={data.totalSkills}
          icon="📦"
          color="blue"
        />
        <StatCard
          label="Healthy"
          value={data.healthStats?.ok || 0}
          icon="✅"
          color="green"
        />
        <StatCard
          label="Issues"
          value={data.healthStats?.missing || 0}
          icon="⚠️"
          color="yellow"
        />
        <StatCard
          label="Agents"
          value={data.skillsByAgent.length}
          icon="🤖"
          color="purple"
        />
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow p-4">
          <h2 className="text-lg font-semibold mb-4">Skills by Agent</h2>
          <div className="space-y-2">
            {data.skillsByAgent.map((a) => (
              <div key={a.type} className="flex justify-between items-center">
                <span className="capitalize">{a.name}</span>
                <span className="font-bold">{a.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow p-4">
          <h2 className="text-lg font-semibold mb-4">Recent Scans</h2>
          <div className="space-y-2">
            {data.lastScan.length === 0 && (
              <p className="text-gray-500">No scans yet</p>
            )}
            {data.lastScan.map((s, i) => (
              <div key={i} className="flex justify-between text-sm">
                <span>{s.name}</span>
                <span className="text-gray-500">
                  {new Date(s.scanned_at).toLocaleString()}
                </span>
                <span className="font-medium">{s.skills_found} skills</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
