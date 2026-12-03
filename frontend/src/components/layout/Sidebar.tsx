"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const navSections = [
  { label: "CRM", items: [
    { label: "Dashboard", href: "/", icon: "📊" },
    { label: "Contacts", href: "/contacts", icon: "👤" },
    { label: "Companies", href: "/companies", icon: "🏢" },
    { label: "Deals", href: "/deals", icon: "💰" },
    { label: "Tasks", href: "/tasks", icon: "✅" },
  ]},
  { label: "Tools", items: [
    { label: "Notes", href: "/notes", icon: "📝" },
    { label: "Emails", href: "/emails", icon: "📧" },
    { label: "Conversations", href: "/conversations", icon: "💬" },
  ]},
];

export default function Sidebar({ activePath }: { activePath?: string }) {
  const [collapsed, setCollapsed] = useState(false);
  const router = useRouter();

  const navigate = (href: string) => {
    router.push(href);
  };

  return (
    <aside style={{
      width: collapsed ? 64 : 240, minHeight: "100vh", background: "#1f1f1f", color: "#fff",
      display: "flex", flexDirection: "column", transition: "width 0.2s ease", overflow: "hidden", flexShrink: 0,
    }}>
      <div style={{ padding: collapsed ? "16px 0" : "16px 20px", borderBottom: "1px solid rgba(255,255,255,0.1)", display: "flex", alignItems: "center", justifyContent: collapsed ? "center" : "space-between" }}>
        {!collapsed && <span style={{ fontWeight: 700, fontSize: 18, color: "#ff4800" }}>FMCSpot</span>}
        <button onClick={() => setCollapsed(!collapsed)} style={{ background: "none", border: "none", color: "#fff", cursor: "pointer", fontSize: 20, padding: 4 }} title={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
          {collapsed ? "→" : "←"}
        </button>
      </div>

      <nav style={{ flex: 1, padding: "8px 0" }}>
        {navSections.map((section) => (
          <div key={section.label}>
            {!collapsed && (
              <div style={{ padding: "12px 20px 4px", fontSize: 11, fontWeight: 600, textTransform: "uppercase", color: "#888", letterSpacing: 1 }}>
                {section.label}
              </div>
            )}
            {section.items.map((item) => {
              const isActive = activePath === item.href || (item.href !== "/" && activePath?.startsWith(item.href));
              return (
                <div key={item.href} onClick={() => navigate(item.href)} style={{
                  display: "flex", alignItems: "center", gap: 12, padding: collapsed ? "10px 0" : "8px 20px",
                  justifyContent: collapsed ? "center" : "flex-start",
                  color: isActive ? "#ff4800" : "#ccc", background: isActive ? "rgba(255,72,0,0.1)" : "transparent",
                  textDecoration: "none", fontSize: 14, fontWeight: isActive ? 600 : 400,
                  borderBottom: isActive ? "2px solid #ff4800" : "none",
                  cursor: "pointer",
                }}>
                  <span style={{ fontSize: 16 }}>{item.icon}</span>
                  {!collapsed && <span>{item.label}</span>}
                </div>
              );
            })}
          </div>
        ))}
      </nav>
    </aside>
  );
}
