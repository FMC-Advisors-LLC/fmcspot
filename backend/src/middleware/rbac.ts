/**
 * RBAC middleware for Fastify routes.
 *
 * Provides `requirePermission` which checks the authenticated user's role
 * against the required resource.action pair. Returns 403 if denied.
 *
 * Also provides `auditLog` helper to record role changes and permission
 * denials in the AuditLog table.
 */

import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { hasPermission, isValidRole } from "../lib/permissions.js";

// ─── Types ────────────────────────────────────────────────────────────────

interface JwtUser {
  sub: string;
  email: string;
}

// ─── Middleware ───────────────────────────────────────────────────────────

/**
 * Fastify preHandler that enforces a permission check.
 *
 * Usage:
 * ```ts
 * app.post("/api/contacts", { preHandler: requirePermission("contacts", "create") }, handler)
 * ```
 *
 * The handler must run after JWT verification (request.user is set).
 */
export function requirePermission(resource: string, action: string) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const user = request.user as JwtUser | undefined;
    if (!user?.sub) {
      return reply.code(401).send({ error: "Unauthorized" });
    }

    // Look up the user's role from the database.
    // We do this per-request to ensure role changes take effect immediately
    // without waiting for JWT expiry.
    const dbUser = await (request.server.prisma as any).user.findUnique({
      where: { id: user.sub },
      select: { role: true },
    });

    if (!dbUser) {
      return reply.code(401).send({ error: "User not found" });
    }

    if (!hasPermission(dbUser.role, resource, action)) {
      // Log the denied attempt.
      await auditLog(request.server, {
        action: "permission_denied",
        actorId: user.sub,
        targetUserId: user.sub,
        details: { resource, action, userRole: dbUser.role },
        ipAddress: request.ip,
      });

      return reply.code(403).send({
        error: "Insufficient permissions",
        required: `${resource}.${action}`,
        userRole: dbUser.role,
      });
    }
  };
}

/**
 * Middleware that requires the user to have a specific role (exact match).
 * Useful for admin-only endpoints like role management.
 */
export function requireRole(...roles: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const user = request.user as JwtUser | undefined;
    if (!user?.sub) {
      return reply.code(401).send({ error: "Unauthorized" });
    }

    const dbUser = await (request.server.prisma as any).user.findUnique({
      where: { id: user.sub },
      select: { role: true },
    });

    if (!dbUser) {
      return reply.code(401).send({ error: "User not found" });
    }

    if (!roles.includes(dbUser.role)) {
      return reply.code(403).send({
        error: "Insufficient role",
        required: roles,
        userRole: dbUser.role,
      });
    }
  };
}

// ─── Audit logging ────────────────────────────────────────────────────────

interface AuditLogInput {
  action: string;
  actorId?: string;
  targetUserId?: string;
  details?: Record<string, any>;
  ipAddress?: string;
}

/**
 * Write an entry to the AuditLog table.
 * Errors are logged but never thrown — audit failures should not block
 * the main request.
 */
export async function auditLog(
  server: FastifyInstance,
  input: AuditLogInput
): Promise<void> {
  try {
    await (server.prisma as any).auditLog.create({
      data: {
        action: input.action,
        actorId: input.actorId || null,
        targetUserId: input.targetUserId || null,
        details: input.details || undefined,
        ipAddress: input.ipAddress || null,
      },
    });
  } catch (err: any) {
    console.error("Audit log write failed:", err.message);
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────

/**
 * Get the current user's role from the database.
 * Returns null if the user is not authenticated or not found.
 */
export async function getUserRole(
  server: FastifyInstance,
  userId: string
): Promise<string | null> {
  const user = await (server.prisma as any).user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  return user?.role ?? null;
}