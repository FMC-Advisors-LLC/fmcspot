/**
 * RBAC permission definitions and helpers.
 *
 * Roles are stored as strings on User.role. Each role maps to a set of
 * resource → actions. The `hasPermission` helper checks whether a given
 * role grants a specific resource.action pair.
 */

// ─── Role definitions ─────────────────────────────────────────────────────

export const ROLES = {
  super_admin: {
    users: ["view", "create", "edit", "delete"],
    contacts: ["view", "create", "edit", "delete"],
    companies: ["view", "create", "edit", "delete"],
    deals: ["view", "create", "edit", "delete"],
    settings: ["view", "edit"],
    billing: ["view", "edit"],
    reports: ["view"],
  },
  admin: {
    users: ["view", "create", "edit"],
    contacts: ["view", "create", "edit", "delete"],
    companies: ["view", "create", "edit", "delete"],
    deals: ["view", "create", "edit", "delete"],
    settings: ["view"],
    billing: [],
    reports: ["view"],
  },
  user: {
    users: ["view"],
    contacts: ["view", "create", "edit"],
    companies: ["view", "create", "edit"],
    deals: ["view", "create", "edit"],
    settings: [],
    billing: [],
    reports: ["view"],
  },
  read_only: {
    users: ["view"],
    contacts: ["view"],
    companies: ["view"],
    deals: ["view"],
    settings: [],
    billing: [],
    reports: ["view"],
  },
} as const;

export type RoleName = keyof typeof ROLES;
export const ROLE_NAMES = Object.keys(ROLES) as RoleName[];

// ─── Permission check ─────────────────────────────────────────────────────

/**
 * Check whether `role` grants `resource.action`.
 *
 * @example
 * hasPermission("admin", "contacts", "create") // true
 * hasPermission("user", "billing", "view")     // false
 */
export function hasPermission(
  role: string,
  resource: string,
  action: string
): boolean {
  const roleDef = ROLES[role as RoleName];
  if (!roleDef) return false;

  const resourceDef = (roleDef as Record<string, readonly string[]>)[resource];
  if (!resourceDef) return false;

  return resourceDef.includes(action);
}

/**
 * Get all permissions for a role, flattened to "resource.action" strings.
 */
export function getPermissions(role: string): string[] {
  const roleDef = ROLES[role as RoleName];
  if (!roleDef) return [];

  const result: string[] = [];
  for (const [resource, actions] of Object.entries(roleDef)) {
    for (const action of actions) {
      result.push(`${resource}.${action}`);
    }
  }
  return result;
}

/**
 * List all available permission strings across every role.
 * Useful for the GET /api/permissions endpoint.
 */
export function listAllPermissions(): { resource: string; actions: readonly string[] }[] {
  // Use super_admin as the superset since it has the most permissions.
  return Object.entries(ROLES.super_admin).map(([resource, actions]) => ({
    resource,
    actions,
  }));
}

/**
 * Validate that a string is a known role name.
 */
export function isValidRole(role: string): role is RoleName {
  return ROLE_NAMES.includes(role as RoleName);
}

/**
 * Human-readable labels for each role (for UI display).
 */
export const ROLE_LABELS: Record<RoleName, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  user: "User",
  read_only: "Read Only",
};

/**
 * Badge colors for each role (matching HubSpot design tokens).
 */
export const ROLE_COLORS: Record<RoleName, { bg: string; text: string }> = {
  super_admin: { bg: "#fef2f2", text: "#ef4444" },
  admin: { bg: "#fffbeb", text: "#f59e0b" },
  user: { bg: "#eff6ff", text: "#3b82f6" },
  read_only: { bg: "#f3f4f6", text: "#6b7280" },
};