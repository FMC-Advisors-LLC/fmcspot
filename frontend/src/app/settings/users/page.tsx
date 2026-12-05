"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import RoleBadge, { RoleName } from "@/components/RoleBadge";
import RoleSelector from "@/components/RoleSelector";
import { getAuthHeaders } from "@/lib/api";

interface User {
  id: string;
  email: string;
  name: string;
  role: RoleName;
  createdAt: string;
}

function UserManagementPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [usersRes, meRes] = await Promise.all([
        fetch("/api/users", { headers: getAuthHeaders() }),
        fetch("/api/auth/me", { headers: getAuthHeaders() }),
      ]);

      if (usersRes.ok) {
        const data = await usersRes.json();
        setUsers(data.data || []);
      }

      if (meRes.ok) {
        const me = await meRes.json();
        setCurrentUser(me);
      }
    } catch (error) {
      console.error("Failed to load users:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (userId: string, newRole: RoleName) => {
    try {
      const res = await fetch(`/api/users/${userId}/role`, {
        method: "PUT",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ role: newRole }),
      });

      if (res.ok) {
        setUsers(users.map(u => u.id === userId ? { ...u, role: newRole } : u));
      } else {
        alert("Failed to update role");
      }
    } catch (error) {
      console.error("Failed to update role:", error);
      alert("Failed to update role");
    }
  };

  const canEditRoles = currentUser?.role === "super_admin" || currentUser?.role === "admin";

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "var(--text-secondary)" }}>
        Loading users...
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>
            User Management
          </h1>
          <p style={{ fontSize: 15, color: "var(--text-secondary)" }}>
            Manage user roles and permissions
          </p>
        </div>
        <button
          className="btn btn-secondary"
          onClick={loadData}
          style={{ display: "flex", alignItems: "center", gap: 8 }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M14 8A6 6 0 112 8a6 6 0 0112 0z" />
            <path d="M14 2v4h-4" />
          </svg>
          Refresh
        </button>
      </div>

      {!canEditRoles && (
        <div className="card mb-6" style={{ background: "#fef2f2", borderColor: "#fecaca" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#ef4444" strokeWidth="1.5">
              <circle cx="10" cy="10" r="8" />
              <path d="M10 6v4M10 14h.01" />
            </svg>
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: "#991b1b", marginBottom: 4 }}>
                Admin Access Required
              </div>
              <div style={{ fontSize: 13, color: "#b91c1c" }}>
                You need admin permissions to manage user roles.
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined</th>
              {canEditRoles && <th style={{ width: 180 }}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td style={{ fontWeight: 500 }}>{user.name}</td>
                <td style={{ color: "var(--text-secondary)" }}>{user.email}</td>
                <td>
                  <RoleBadge role={user.role} size="medium" />
                </td>
                <td style={{ color: "var(--text-secondary)" }}>
                  {new Date(user.createdAt).toLocaleDateString()}
                </td>
                {canEditRoles && (
                  <td>
                    <RoleSelector
                      currentRole={user.role}
                      onRoleChange={(newRole) => handleRoleChange(user.id, newRole)}
                      disabled={user.id === currentUser?.id}
                    />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {users.length === 0 && (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <div className="empty-state-title">No users yet</div>
            <div className="empty-state-description">
              Invite team members to start collaborating.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <AppLayout>
      <ErrorBoundary>
        <UserManagementPage />
      </ErrorBoundary>
    </AppLayout>
  );
}