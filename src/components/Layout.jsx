import React from "react";
import { Link, useLocation } from "react-router-dom";

const nav = [
  { path: "/", label: "Dashboard", icon: "📊" },
  { path: "/skills", label: "Skills", icon: "📦" },
  { path: "/health", label: "Health", icon: "🏥" },
];

export default function Layout({ children }) {
  const location = useLocation();
  return (
    <div className="flex min-h-screen bg-gray-100">
      <aside className="w-56 bg-gray-900 text-white p-4">
        <h1 className="text-xl font-bold mb-8">Skill Manager</h1>
        <nav className="space-y-1">
          {nav.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg ${location.pathname === item.path ? "bg-blue-600" : "hover:bg-gray-800"}`}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-6 overflow-auto">{children}</main>
    </div>
  );
}
