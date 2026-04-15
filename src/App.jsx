import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import SkillsList from "./pages/SkillsList";
import SkillDetail from "./pages/SkillDetail";
import SkillCompare from "./pages/SkillCompare";
import HealthCheck from "./pages/HealthCheck";

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/skills" element={<SkillsList />} />
          <Route path="/skills/:id" element={<SkillDetail />} />
          <Route path="/skills/:id/compare" element={<SkillCompare />} />
          <Route path="/health" element={<HealthCheck />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
