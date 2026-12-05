/**
 * API Configuration
 * Configure the base URL for API requests based on the environment.
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8500";

export const API_CONFIG = {
  baseUrl: API_BASE_URL,
  endpoints: {
    users: `${API_BASE_URL}/api/users`,
    auth: `${API_BASE_URL}/api/auth`,
    contacts: `${API_BASE_URL}/api/contacts`,
    companies: `${API_BASE_URL}/api/companies`,
    deals: `${API_BASE_URL}/api/deals`,
    tasks: `${API_BASE_URL}/api/tasks`,
    notes: `${API_BASE_URL}/api/notes`,
    pipelines: `${API_BASE_URL}/api/pipelines`,
    files: `${API_BASE_URL}/api/files`,
  },
};

export function getApiUrl(path: string): string {
  return `${API_CONFIG.baseUrl}${path}`;
}

export function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}
