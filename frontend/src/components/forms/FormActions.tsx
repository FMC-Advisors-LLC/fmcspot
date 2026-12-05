"use client";

import React from "react";

interface FormActionsProps {
  children: React.ReactNode;
  align?: "left" | "right" | "center";
}

export default function FormActions({ children, align = "right" }: FormActionsProps) {
  const alignMap = {
    left: "flex-start",
    right: "flex-end",
    center: "center",
  };

  return (
    <div
      style={{
        display: "flex",
        gap: 12,
        justifyContent: alignMap[align],
        marginTop: 24,
        paddingTop: 24,
        borderTop: "1px solid #e5e7eb",
      }}
    >
      {children}
    </div>
  );
}
