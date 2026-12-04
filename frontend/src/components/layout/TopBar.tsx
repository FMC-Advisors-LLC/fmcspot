"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function TopBar() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showUserMenu, setShowUserMenu] = useState(false);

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

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <form onSubmit={handleSearch} style={{ position: "relative" }}>
            <input
              type="search"
              className="search-input"
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search"
            />
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              style={{
                position: "absolute",
                right: 12,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-muted)",
                pointerEvents: "none",
              }}
            >
              <circle cx="7" cy="7" r="5" />
              <path d="M11 11l3 3" />
            </svg>
          </form>
        </div>

        <div className="topbar-right">
          <div style={{ position: "relative" }}>
            <button
              className="user-menu"
              onClick={() => setShowUserMenu(!showUserMenu)}
              aria-label="User menu"
            >
              <div className="user-avatar">{getInitials(user?.name)}</div>
              <span className="user-name">{user?.name || "User"}</span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                style={{ color: "var(--text-muted)" }}
              >
                <path d="M4 6l4 4 4-4" />
              </svg>
            </button>

            {showUserMenu && (
              <>
                <div
                  style={{
                    position: "fixed",
                    inset: 0,
                    zIndex: 40,
                  }}
                  onClick={() => setShowUserMenu(false)}
                />
                <div
                  style={{
                    position: "absolute",
                    top: "100%",
                    right: 0,
                    marginTop: 8,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-lg)",
                    boxShadow: "var(--shadow-lg)",
                    minWidth: 200,
                    zIndex: 50,
                    overflow: "hidden",
                  }}
                >
                  <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--border)" }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)" }}>
                      {user?.name || "User"}
                    </div>
                    <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>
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
                      color: "var(--text)",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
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
                      color: "var(--error)",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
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

      <style jsx>{`
        @media (max-width: 768px) {
          .topbar {
            padding-top: 56px;
            height: auto;
            min-height: 64px;
          }
        }
      `}</style>
    </>
  );
}