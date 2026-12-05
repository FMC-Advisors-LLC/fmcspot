/**
 * API Configuration
 * Uses relative URLs so the browser never makes cross-origin requests.
 * Next.js rewrites proxy /api/* to the backend on the server side.
 */

const API_BASE_URL = "";

export const API_CONFIG = {
  baseUrl: API_BASE_URL,
  endpoints: {
    users: "/api/users",
    auth: "/api/auth",
    contacts: "/api/contacts",
    companies: "/api/companies",
    deals: "/api/deals",
    tasks: "/api/tasks",
    notes: "/api/notes",
    pipelines: "/api/pipelines",
    files: "/api/files",
  },
};

export function getApiUrl(path: string): string {
  return `${API_CONFIG.baseUrl}${path}`;
}

export function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
