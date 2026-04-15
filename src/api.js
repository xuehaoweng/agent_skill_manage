const BASE = "/api";

async function request(path, options = {}) {
  const res = await fetch(BASE + path, options);
  const json = await res.json();
  if (!json.success) throw new Error(json.error);
  return json.data;
}

export const api = {
  dashboard: () => request("/dashboard"),
  scan: (agentType) =>
    request(agentType ? `/scan/${agentType}` : "/scan", { method: "POST" }),
  skills: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/skills${qs ? "?" + qs : ""}`);
  },
  skill: (id) => request(`/skills/${id}`),
  skillVersions: (id) => request(`/skills/${id}/versions`),
  rollback: (id, version) =>
    request(`/skills/${id}/rollback/${version}`, { method: "POST" }),
  installSkill: (skillId, agentId) =>
    request("/skills/install", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ skillId, agentId }),
    }),
  uninstallSkill: (id, agentId) =>
    request(`/skills/${id}/uninstall/${agentId}`, { method: "DELETE" }),
  compareSkill: (id, agents) =>
    request(`/skills/${id}/compare?agents=${agents}`),
  health: (agentType) =>
    request(agentType ? `/health/${agentType}` : "/health"),
};
