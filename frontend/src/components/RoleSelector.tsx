"use client";

import React, { useState } from "react";
import RoleBadge, { RoleName } from "./RoleBadge";

const ROLES: RoleName[] = ["super_admin", "admin", "user", "read_only"];

interface RoleSelectorProps {
  currentRole: RoleName;
  onRoleChange: (newRole: RoleName) => void;
  disabled?: boolean;
}

export default function RoleSelector({ 
  currentRole, 
  onRoleChange,
  disabled = false 
}: RoleSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);

  const handleRoleSelect = (role: RoleName) => {
    if (role === currentRole) {
      setIsOpen(false);
      return;
    }
    
    if (confirm(`Change role from ${currentRole} to ${role}?`)) {
      onRoleChange(role);
    }
    setIsOpen(false);
  };

  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "6px 12px",
          background: disabled ? "#f9fafb" : "white",
          border: "1px solid #e5e7eb",
          borderRadius: 8,
          cursor: disabled ? "not-allowed" : "pointer",
          transition: "all 150ms ease",
          opacity: disabled ? 0.6 : 1,
        }}
        onMouseEnter={(e) => {
          if (!disabled) {
            e.currentTarget.style.borderColor = "#d1d5db";
            e.currentTarget.style.background = "#f9fafb";
          }
        }}
        onMouseLeave={(e) => {
          if (!disabled) {
            e.currentTarget.style.borderColor = "#e5e7eb";
            e.currentTarget.style.background = "white";
          }
        }}
      >
        <RoleBadge role={currentRole} size="small" />
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="#6b7280"
          strokeWidth="1.5"
          style={{
            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
            transition: "transform 150ms ease",
          }}
        >
          <path d="M4 6l4 4 4-4" />
        </svg>
      </button>

      {isOpen && (
        <>
          <div
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 40,
            }}
            onClick={() => setIsOpen(false)}
          />
          <div
            style={{
              position: "absolute",
              top: "100%",
              left: 0,
              marginTop: 4,
              background: "white",
              border: "1px solid #e5e7eb",
              borderRadius: 8,
              boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
              minWidth: 180,
              zIndex: 50,
              overflow: "hidden",
            }}
          >
            {ROLES.map((role) => (
              <button
                key={role}
                onClick={() => handleRoleSelect(role)}
                style={{
                  width: "100%",
                  padding: "10px 16px",
                  border: "none",
                  background: role === currentRole ? "#f3f4f6" : "white",
                  textAlign: "left",
                  fontSize: 14,
                  color: "#111827",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  transition: "background 150ms ease",
                }}
                onMouseEnter={(e) => {
                  if (role !== currentRole) {
                    e.currentTarget.style.background = "#f9fafb";
                  }
                }}
                onMouseLeave={(e) => {
                  if (role !== currentRole) {
                    e.currentTarget.style.background = "white";
                  }
                }}
              >
                <RoleBadge role={role} size="small" />
                {role === currentRole && (
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2"
                    style={{ marginLeft: "auto" }}
                  >
                    <path d="M13 4L6 11L3 8" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}