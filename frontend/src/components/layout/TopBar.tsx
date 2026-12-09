"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

export default function TopBar() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then(setUser)
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/contacts?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem("token");
    router.push("/login");
  };

  const getInitials = (name?: string) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const iconBtnStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 36,
    height: 36,
    background: "transparent",
    border: "none",
    borderRadius: 8,
    color: "#6b7280",
    cursor: "pointer",
    transition: "all 150ms ease",
    position: "relative",
  };

  const createBtnStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 6,
    padding: "0 16px",
    height: 36,
    background: "linear-gradient(135deg, #ff7a59 0%, #ff6347 100%)",
    border: "none",
    borderRadius: 8,
    color: "white",
    fontSize: 14,
    fontWeight: 600,
    cursor: "pointer",
    boxShadow: "0 2px 8px rgba(255, 122, 89, 0.35)",
    transition: "all 150ms ease",
  };

  const profileBtnStyle: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "6px 12px",
    background: "#f9fafb",
    border: "1px solid #e5e7eb",
    borderRadius: 20,
    cursor: "pointer",
    transition: "all 150ms ease",
  };

  return (
    <header className="app-topbar" style={{
      height: 64,
      background: "#ffffff",
      borderBottom: "1px solid #e5e7eb",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "0 24px",
      position: "sticky",
      top: 0,
      zIndex: 30,
    }}>
      {/* Left: Search */}
      <form onSubmit={handleSearch} style={{ position: "relative", width: 280 }}>
        <input
          ref={searchInputRef}
          type="search"
          placeholder="Search contacts..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{
            width: "100%",
            height: 36,
            padding: "0 40px 0 36px",
            border: "1px solid #e5e7eb",
            borderRadius: 8,
            fontSize: 14,
            background: "#f9fafb",
            transition: "all 150ms ease",
            outline: "none",
          }}
          onFocus={(e) => {
            e.target.style.borderColor = "#ff7a59";
            e.target.style.background = "#ffffff";
            e.target.style.boxShadow = "0 0 0 3px rgba(255, 122, 89, 0.1)";
          }}
          onBlur={(e) => {
            e.target.style.borderColor = "#e5e7eb";
            e.target.style.background = "#f9fafb";
            e.target.style.boxShadow = "none";
          }}
        />
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="#9ca3af"
          strokeWidth="1.5"
          style={{
            position: "absolute",
            left: 12,
            top: "50%",
            transform: "translateY(-50%)",
            pointerEvents: "none",
          }}
        >
          <circle cx="7" cy="7" r="5" />
          <path d="M11 11l3 3" />
        </svg>
        <div style={{
          position: "absolute",
          right: 12,
          top: "50%",
          transform: "translateY(-50%)",
          fontSize: 11,
          color: "#9ca3af",
          background: "#f3f4f6",
          padding: "2px 6px",
          borderRadius: 4,
          fontWeight: 500,
        }}>
          ⌘K
        </div>
      </form>

      {/* Right: Actions */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {/* AI Assistant */}
        <button
          style={iconBtnStyle}
          aria-label="AI Assistant"
          title="AI Assistant (coming soon)"
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "#f3f4f6";
            e.currentTarget.style.color = "#111827";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "#6b7280";
          }}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M10 2L13 8L19 9L14.5 13.5L16 20L10 16.5L4 20L5.5 13.5L1 9L7 8L10 2Z" />
          </svg>
        </button>

        {/* Create Button */}
        <div style={{ position: "relative" }}>
          <button
            style={createBtnStyle}
            onClick={() => setShowCreateMenu(!showCreateMenu)}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "linear-gradient(135deg, #ff6347 0%, #ff4f3b 100%)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(255, 122, 89, 0.45)";
              e.currentTarget.style.transform = "translateY(-1px)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "linear-gradient(135deg, #ff7a59 0%, #ff6347 100%)";
              e.currentTarget.style.boxShadow = "0 2px 8px rgba(255, 122, 89, 0.35)";
              e.currentTarget.style.transform = "translateY(0)";
            }}
          >
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10 4v12M4 10h12" />
            </svg>
            Create
          </button>

          {showCreateMenu && (
            <>
              <div
                style={{ position: "fixed", inset: 0, zIndex: 40 }}
                onClick={() => setShowCreateMenu(false)}
              />
              <div style={{
                position: "absolute",
                top: "100%",
                right: 0,
                marginTop: 8,
                background: "#ffffff",
                border: "1px solid #e5e7eb",
                borderRadius: 12,
                boxShadow: "0 10px 15px rgba(0, 0, 0, 0.1), 0 4px 6px rgba(0, 0, 0, 0.05)",
                minWidth: 180,
                zIndex: 50,
                overflow: "hidden",
              }}>
                {[
                  { label: "Contact", href: "/contacts/new", icon: "👤" },
                  { label: "Company", href: "/companies/new", icon: "🏢" },
                  { label: "Deal", href: "/deals/new", icon: "💰" },
                  { label: "Task", href: "/tasks/new", icon: "✅" },
                  { label: "Activity", href: "/activities/new", icon: "📌" },
                  { label: "Ticket", href: "/tickets/new", icon: "🎫" },
                  { label: "Campaign", href: "/campaigns/new", icon: "📣" },
                  { label: "Pipeline", href: "/pipelines/new", icon: "📊" },
                  { label: "Note", href: "/notes/new", icon: "📝" },
                ].map((item) => (
                  <button
                    key={item.href}
                    onClick={() => {
                      router.push(item.href);
                      setShowCreateMenu(false);
                    }}
                    style={{
                      width: "100%",
                      padding: "10px 16px",
                      border: "none",
                      background: "none",
                      textAlign: "left",
                      fontSize: 14,
                      color: "#111827",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                      transition: "background 150ms ease",
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.background = "#f9fafb"}
                    onMouseLeave={(e) => e.currentTarget.style.background = "none"}
                  >
                    <span>{item.icon}</span>
                    {item.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Notifications */}
        <button
          style={iconBtnStyle}
          aria-label="Notifications"
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "#f3f4f6";
            e.currentTarget.style.color = "#111827";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "#6b7280";
          }}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M10 2a6 6 0 016 6v3l2 3H2l2-3V8a6 6 0 016-6zM8 17a2 2 0 004 0" />
          </svg>
          <span style={{
            position: "absolute",
            top: 2,
            right: 2,
            background: "#ef4444",
            color: "white",
            fontSize: 10,
            fontWeight: 700,
            padding: "2px 5px",
            borderRadius: 10,
            minWidth: 16,
            textAlign: "center",
            lineHeight: 1.2,
            border: "2px solid #ffffff",
            boxShadow: "0 1px 3px rgba(239, 68, 68, 0.3)",
          }}>
            3
          </span>
        </button>

        {/* Profile */}
        <div style={{ position: "relative" }}>
          <button
            style={profileBtnStyle}
            onClick={() => setShowUserMenu(!showUserMenu)}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "#f3f4f6";
              e.currentTarget.style.borderColor = "#d1d5db";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "#f9fafb";
              e.currentTarget.style.borderColor = "#e5e7eb";
            }}
          >
            <div style={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              background: "linear-gradient(135deg, #ff7a59 0%, #ff6347 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontWeight: 600,
              fontSize: 12,
            }}>
              {getInitials(user?.name)}
            </div>
            <span style={{ fontSize: 14, fontWeight: 500, color: "#111827" }}>
              {user?.name || "User"}
            </span>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="#6b7280" strokeWidth="1.5">
              <path d="M4 6l4 4 4-4" />
            </svg>
          </button>

          {showUserMenu && (
            <>
              <div
                style={{ position: "fixed", inset: 0, zIndex: 40 }}
                onClick={() => setShowUserMenu(false)}
              />
              <div style={{
                position: "absolute",
                top: "100%",
                right: 0,
                marginTop: 8,
                background: "#ffffff",
                border: "1px solid #e5e7eb",
                borderRadius: 12,
                boxShadow: "0 10px 15px rgba(0, 0, 0, 0.1), 0 4px 6px rgba(0, 0, 0, 0.05)",
                minWidth: 200,
                zIndex: 50,
                overflow: "hidden",
              }}>
                <div style={{ padding: "12px 16px", borderBottom: "1px solid #e5e7eb" }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#111827" }}>
                    {user?.name || "User"}
                  </div>
                  <div style={{ fontSize: 13, color: "#6b7280", marginTop: 2 }}>
                    {user?.email || ""}
                  </div>
                </div>
                <button
                  onClick={() => {
                    router.push("/settings/profile");
                    setShowUserMenu(false);
                  }}
                  style={{
                    width: "100%",
                    padding: "10px 16px",
                    border: "none",
                    background: "none",
                    textAlign: "left",
                    fontSize: 14,
                    color: "#111827",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = "#f9fafb"}
                  onMouseLeave={(e) => e.currentTarget.style.background = "none"}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="8" cy="8" r="3" />
                    <path d="M8 2v2M8 12v2M14 8h-2M4 8H2M12.95 12.95l-1.41-1.41M5.05 5.05L3.64 3.64M12.95 3.05l-1.41 1.41M5.05 10.95l-1.41 1.41" />
                  </svg>
                  Settings
                </button>
                <button
                  onClick={handleSignOut}
                  style={{
                    width: "100%",
                    padding: "10px 16px",
                    border: "none",
                    background: "none",
                    textAlign: "left",
                    fontSize: 14,
                    color: "#ef4444",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = "#fef2f2"}
                  onMouseLeave={(e) => e.currentTarget.style.background = "none"}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M6 14H4a2 2 0 01-2-2V4a2 2 0 012-2h2M11 11l3-3-3-3M14 8H6" />
                  </svg>
                  Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}