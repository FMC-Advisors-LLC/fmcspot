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

  // Keyboard shortcut for search (⌘K or Ctrl+K)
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

  return (
    <>
      <header className="topbar">
        <div className="topbar-left">
          <form onSubmit={handleSearch} style={{ position: "relative" }}>
            <input
              ref={searchInputRef}
              type="search"
              className="search-input"
              placeholder="Search contacts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search"
            />
            <div className="search-shortcut">⌘K</div>
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              style={{
                position: "absolute",
                right: 40,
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
          {/* AI Assistant Button */}
          <button
            className="topbar-btn"
            aria-label="AI Assistant"
            title="AI Assistant (coming soon)"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M10 2L13 8L19 9L14.5 13.5L16 20L10 16.5L4 20L5.5 13.5L1 9L7 8L10 2Z" />
            </svg>
          </button>

          {/* Create Button with Dropdown */}
          <div style={{ position: "relative" }}>
            <button
              className="topbar-btn topbar-btn-create"
              onClick={() => setShowCreateMenu(!showCreateMenu)}
              aria-label="Create new"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M10 4v12M4 10h12" />
              </svg>
              <span className="topbar-btn-label">Create</span>
            </button>

            {showCreateMenu && (
              <>
                <div
                  style={{
                    position: "fixed",
                    inset: 0,
                    zIndex: 40,
                  }}
                  onClick={() => setShowCreateMenu(false)}
                />
                <div className="topbar-dropdown">
                  <button
                    onClick={() => {
                      router.push("/contacts/new");
                      setShowCreateMenu(false);
                    }}
                    className="topbar-dropdown-item"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <circle cx="8" cy="6" r="3" />
                      <path d="M3 14c0-2.8 2.2-5 5-5s5 2.2 5 5" />
                    </svg>
                    Contact
                  </button>
                  <button
                    onClick={() => {
                      router.push("/companies/new");
                      setShowCreateMenu(false);
                    }}
                    className="topbar-dropdown-item"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <rect x="3" y="5" width="10" height="9" rx="1" />
                      <path d="M5 5V3.5a1 1 0 011-1h4a1 1 0 011 1V5" />
                    </svg>
                    Company
                  </button>
                  <button
                    onClick={() => {
                      router.push("/deals/new");
                      setShowCreateMenu(false);
                    }}
                    className="topbar-dropdown-item"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M2 14l4-4 2 2 6-6" />
                      <path d="M11 4h3v3" />
                    </svg>
                    Deal
                  </button>
                  <button
                    onClick={() => {
                      router.push("/tasks/new");
                      setShowCreateMenu(false);
                    }}
                    className="topbar-dropdown-item"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M7 9l2 2 4-4" />
                      <rect x="2" y="2" width="12" height="12" rx="2" />
                    </svg>
                    Task
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Notifications Button */}
          <button
            className="topbar-btn"
            aria-label="Notifications"
            title="Notifications"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M10 2a5 5 0 015 5v3l2 3H3l2-3V7a5 5 0 015-5zM8 17a2 2 0 004 0" />
            </svg>
            <span className="notification-badge">3</span>
          </button>

          {/* User Menu */}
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
                <div className="topbar-dropdown" style={{ right: 0, left: "auto" }}>
                  <div className="topbar-dropdown-header">
                    <div className="topbar-dropdown-name">
                      {user?.name || "User"}
                    </div>
                    <div className="topbar-dropdown-email">
                      {user?.email || ""}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      router.push("/settings/profile");
                      setShowUserMenu(false);
                    }}
                    className="topbar-dropdown-item"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <circle cx="8" cy="8" r="3" />
                      <path d="M8 2v2M8 12v2M14 8h-2M4 8H2M12.95 12.95l-1.41-1.41M5.05 5.05L3.64 3.64M12.95 3.05l-1.41 1.41M5.05 10.95l-1.41 1.41" />
                    </svg>
                    Settings
                  </button>
                  <button
                    onClick={handleSignOut}
                    className="topbar-dropdown-item topbar-dropdown-item-danger"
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
          .topbar-btn-label {
            display: none;
          }
          .search-shortcut {
            display: none;
          }
        }
      `}</style>
    </>
  );
}