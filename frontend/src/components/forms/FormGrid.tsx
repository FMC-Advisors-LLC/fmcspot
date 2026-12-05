"use client";

import React from "react";

interface FormGridProps {
  columns?: 1 | 2 | 3;
  gap?: number;
  children: React.ReactNode;
}

export default function FormGrid({ columns = 2, gap = 16, children }: FormGridProps) {
  const gridStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: `repeat(${columns}, 1fr)`,
    gap: `${gap}px`,
  };

  return <div style={gridStyle}>{children}</div>;
}
