"use client";

import React from "react";

interface PermissionPromptProps {
  permission: string;
  message?: string;
  onDismiss?: () => void;
}

export default function PermissionPrompt({ 
  permission, 
  message,
  onDismiss 
}: PermissionPromptProps) {
  const defaultMessage = `You need ${permission.replace(".", " ")} permission to access this feature.`;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 100,
        padding: 16,
      }}
      onClick={onDismiss}
    >
      <div
        style={{
          background: "white",
          borderRadius: 12,
          padding: 24,
          maxWidth: 400,
          width: "100%",
          boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ marginBottom: 16 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: "50%",
              background: "#fef2f2",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 12,
            }}
          >
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#ef4444"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M12 8v4M12 16h.01" />
            </svg>
          </div>
          <h3 style={{ fontSize: 18, fontWeight: 600, color: "#111827", marginBottom: 8 }}>
            Access Restricted
          </h3>
          <p style={{ fontSize: 14, color: "#6b7280", lineHeight: 1.5 }}>
            {message || defaultMessage}
          </p>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            style={{
              width: "100%",
              padding: "10px 16px",
              background: "#f3f4f6",
              border: "none",
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 500,
              color: "#374151",
              cursor: "pointer",
              transition: "all 150ms ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#e5e7eb";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "#f3f4f6";
            }}
          >
            Close
          </button>
        )}
      </div>
    </div>
  );
}