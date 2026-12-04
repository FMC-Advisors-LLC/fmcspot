"use client";

import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import { useState } from "react";
import { usePathname } from "next/navigation";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#f9fafb" }}>
      {/* Desktop sidebar */}
      <div className="desktop-sidebar" style={{ display: "none" }}>
        <Sidebar activePath={pathname} />
      </div>

      {/* Mobile hamburger */}
      <div className="mobile-header" style={{ position: "fixed", top: 0, left: 0, right: 0, zIndex: 50, background: "#1f1f1f", padding: "8px 16px", display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} style={{ background: "none", border: "none", color: "#fff", fontSize: 24, cursor: "pointer" }}>☰</button>
        <span style={{ color: "#ff4800", fontWeight: 700, fontSize: 16 }}>FMCSpot</span>
      </div>

      {/* Mobile sidebar overlay */}
      {mobileMenuOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 49 }}>
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.5)" }} onClick={() => setMobileMenuOpen(false)} />
          <div style={{ position: "absolute", top: 0, left: 0, bottom: 0, width: 240, background: "#1f1f1f" }}>
            <Sidebar activePath={pathname} />
          </div>
        </div>
      )}

      {/* Main content — minWidth: 0 lets this column shrink so wide children
          (like the kanban board) scroll inside themselves instead of stretching
          the whole page. */}
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        <TopBar />
        <main style={{ padding: 24, marginTop: 56 }} className="main-content">
          {children}
        </main>
      </div>
    </div>
  );
}
