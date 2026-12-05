"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navSections = [
  {
    label: "Main",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        icon: (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="3" width="6" height="6" rx="1" />
            <rect x="11" y="3" width="6" height="6" rx="1" />
            <rect x="3" y="11" width="6" height="6" rx="1" />
            <rect x="11" y="11" width="6" height="6" rx="1" />
          </svg>
        ),
      },
      {
        label: "Contacts",
        href: "/contacts",
        icon: (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="10" cy="7" r="3" />
            <path d="M4 17c0-3.3 2.7-6 6-6s6 2.7 6 6" />
          </svg>
        ),
      },
      {
        label: "Companies",
        href: "/companies",
        icon: (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="4" y="6" width="12" height="11" rx="1" />
            <path d="M7 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
            <path d="M8 10h4M8 13h4" />
          </svg>
        ),
      },
      {
        label: "Deals",
        href: "/deals",
        icon: (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M3 17l4-4 3 3 7-7" />
            <path d="M14 6h3v3" />
          </svg>
        ),
      },
      {
        label: "Tasks",
        href: "/tasks",
        icon: (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M9 11l2 2 4-4" />
            <rect x="3" y="3" width="14" height="14" rx="2" />
          </svg>
        ),
      },
    ],
  },
  {
    label: "Tools",
    items: [
      {
        label: "Notes",
        href: "/notes",
        icon: (
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M5 3h10a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" />
            <path d="M7 7h6M7 10h6M7 13h3" />
          </svg>
        ),
      },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      {/* Mobile header */}
      <div className="mobile-header" style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 56,
        background: "var(--sidebar-bg)",
        borderBottom: "1px solid var(--sidebar-border)",
        display: "flex",
        alignItems: "center",
        padding: "0 16px",
        gap: 12,
        zIndex: 50,
      }}>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
          style={{
            background: "none",
            border: "none",
            color: "var(--sidebar-text-active)",
            cursor: "pointer",
            padding: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12h18M3 6h18M3 18h18" />
          </svg>
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div className="sidebar-logo-icon" style={{ width: 28, height: 28, fontSize: 14 }}>F</div>
          <span style={{ fontSize: 15, fontWeight: 600, color: "var(--sidebar-text-active)" }}>FMCSpot</span>
        </div>
      </div>

      {/* Sidebar */}
      <aside className={`sidebar ${mobileOpen ? "mobile-open" : ""} ${collapsed ? "collapsed" : ""}`}>
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">F</div>
          {!collapsed && <div className="sidebar-logo-text">FMCSpot</div>}
        </div>

        <nav className="sidebar-nav">
          {navSections.map((section) => (
            <div key={section.label} className="sidebar-section">
              {!collapsed && <div className="sidebar-section-label">{section.label}</div>}
              {section.items.map((item) => {
                const isActive = pathname === item.href || pathname?.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`sidebar-link ${isActive ? "active" : ""}`}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? item.label : undefined}
                  >
                    <span className="sidebar-link-icon">{item.icon}</span>
                    {!collapsed && <span>{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <Link href="/settings/profile" className="sidebar-link" title={collapsed ? "Settings" : undefined}>
            <span className="sidebar-link-icon">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="10" cy="10" r="3" />
                <path d="M10 3v2M10 15v2M17 10h-2M5 10H3M14.95 14.95l-1.41-1.41M6.46 6.46L5.05 5.05M14.95 5.05l-1.41 1.41M6.46 13.54l-1.41 1.41" />
              </svg>
            </span>
            {!collapsed && <span>Settings</span>}
          </Link>
          
          {/* Collapse toggle button - desktop only */}
          <button
            className="sidebar-collapse-btn"
            onClick={() => setCollapsed(!collapsed)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
              {collapsed ? (
                <path d="M7 4l6 6-6 6" />
              ) : (
                <path d="M13 4l-6 6 6 6" />
              )}
            </svg>
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.5)",
            zIndex: 35,
          }}
        />
      )}

      <style jsx>{`
        @media (min-width: 769px) {
          .mobile-header {
            display: none !important;
          }
        }
        @media (max-width: 768px) {
          .sidebar {
            transform: ${mobileOpen ? "translateX(0)" : "translateX(-100%)"};
          }
          .sidebar-collapse-btn {
            display: none;
          }
        }
      `}</style>
    </>
  );
}