import React from "react";

export default function StatCard({ label, value, icon, color = "blue" }) {
  const colors = {
    blue: "bg-blue-500",
    green: "bg-green-500",
    yellow: "bg-yellow-500",
    red: "bg-red-500",
  };
  return (
    <div className="bg-white rounded-xl shadow p-4 flex items-center gap-4">
      <div
        className={`w-12 h-12 rounded-lg ${colors[color]} flex items-center justify-center text-2xl text-white`}
      >
        {icon}
      </div>
      <div>
        <p className="text-gray-500 text-sm">{label}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
    </div>
  );
}
