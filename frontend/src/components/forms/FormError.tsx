"use client";

import React from "react";

interface FormErrorProps {
  message: string;
  onDismiss?: () => void;
}

export default function FormError({ message, onDismiss }: FormErrorProps) {
  return (
    <div
      style={{
        padding: 12,
        backgroundColor: "#fef2f2",
        border: "1px solid #fecaca",
        borderRadius: 6,
        marginBottom: 16,
        display: "flex",
        alignItems: "center",
        gap: 8,
      }}
    >
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="#ef4444" strokeWidth="1.5">
        <circle cx="10" cy="10" r="8" />
        <path d="M10 6v4M10 14h.01" />
      </svg>
      <span style={{ flex: 1, fontSize: 14, color: "#991b1b" }}>{message}</span>
      {onDismiss && (
        <button
          onClick={onDismiss}
          style={{
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: 4,
            color: "#991b1b",
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 4L4 12M4 4l8 8" />
          </svg>
        </button>
      )}
    </div>
  );
}
