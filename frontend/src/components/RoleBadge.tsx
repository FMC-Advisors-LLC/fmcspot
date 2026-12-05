"use client";

import React from "react";

export type RoleName = "super_admin" | "admin" | "user" | "read_only";

const ROLE_CONFIG: Record<RoleName, { label: string; color: string; bg: string }> = {
  super_admin: {
    label: "Super Admin",
    color: "#ef4444",
    bg: "#fef2f2",
  },
  admin: {
    label: "Admin",
    color: "#f59e0b",
    bg: "#fffbeb",
  },
  user: {
    label: "User",
    color: "#3b82f6",
    bg: "#eff6ff",
  },
  read_only: {
    label: "Read Only",
    color: "#6b7280",
    bg: "#f9fafb",
  },
};

interface RoleBadgeProps {
  role: RoleName | string;
  size?: "small" | "medium" | "large";
}

export default function RoleBadge({ role, size = "medium" }: RoleBadgeProps) {
  const config = ROLE_CONFIG[role as RoleName] || ROLE_CONFIG.user;
  
  const sizeStyles = {
    small: { padding: "2px 8px", fontSize: 11 },
    medium: { padding: "4px 12px", fontSize: 12 },
    large: { padding: "6px 16px", fontSize: 14 },
  };

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        borderRadius: 12,
        fontWeight: 600,
        color: config.color,
        background: config.bg,
        border: `1px solid ${config.color}20`,
        ...sizeStyles[size],
      }}
    >
      {config.label}
    </span>
  );
}