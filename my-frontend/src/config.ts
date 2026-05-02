const apiBase = (import.meta.env.VITE_API_BASE_URL || "http://localhost:3200").replace(/\/$/, "");
const wsBase = (import.meta.env.VITE_WS_BASE_URL || apiBase.replace(/^http/i, "ws")).replace(/\/$/, "");

export const API_BASE_URL = apiBase;
export const WS_BASE_URL = wsBase;
