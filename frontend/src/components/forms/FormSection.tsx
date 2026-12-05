"use client";

import React from "react";

interface FormSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}

export default function FormSection({ title, description, children }: FormSectionProps) {
  return (
    <div
      style={{
        backgroundColor: "white",
        borderRadius: 8,
        border: "1px solid #e5e7eb",
        padding: 24,
        marginBottom: 16,
      }}
    >
      <div style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 16, fontWeight: 600, color: "#111827", marginBottom: 4 }}>
          {title}
        </h3>
        {description && (
          <p style={{ fontSize: 13, color: "#6b7280", margin: 0 }}>
            {description}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}
