"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface User { id: string; email: string; name: string; role: string }

export default function TopBar() {
  const [user, setUser] = useState<User | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 2500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    fetch("/api/auth/me", { headers: { "Authorization": `Bearer ${token}` } })
      .then((r) => r.ok ? r.json() : null)
      .catch(() => null)
      .then(setUser);
  }, []);

  const handleLogout = async () => {
    setToastMessage("Signing out...");
    localStorage.removeItem("token");
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    window.location.href = "/login";
  };

  const handleGlobalSearch = () => {
    if (!searchQuery.trim()) return;
    window.location.href = `/contacts?search=${encodeURIComponent(searchQuery)}`;
  };

  return (
    <>
      <header style={{
        height: 56, background: "#fff", borderBottom: "1px solid #e5e7eb",
        display: "flex", alignItems: "center", padding: "0 24px", gap: 16,
      }}>
        {/* Search */}
        <div style={{ position: "relative", flex: 1, maxWidth: 480 }}>
          <input
            type="text"
            placeholder="Search contacts, deals, companies..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleGlobalSearch(); }}
            style={{
              width: "100%", padding: "8px 12px 8px 36px", borderRadius: 8,
              border: "1px solid #e5e7eb", background: "#f9fafb", fontSize: 14, outline: "none",
            }}
            onFocus={(e) => { e.target.style.borderColor = "#ff4800"; e.target.style.boxShadow = "0 0 0 3px rgba(255,72,0,0.1)"; }}
            onBlur={(e) => { e.target.style.borderColor = "#e5e7eb"; e.target.style.boxShadow = "none"; }}
          />
          <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#9ca3af" }}>🔍</span>
        </div>

        {/* Right side */}
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginLeft: "auto" }}>
          {/* Notifications */}
          <button style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", position: "relative", color: "#374151" }}>
            🔔
            <span style={{ position: "absolute", top: -2, right: -2, width: 8, height: 8, background: "#ff4800", borderRadius: "50%" }} />
          </button>

          {/* User menu */}
          {user ? (
            <div style={{ position: "relative" }}>
              <button onClick={() => setShowMenu(!showMenu)} style={{ display: "flex", alignItems: "center", gap: 8, background: "none", border: "none", cursor: "pointer" }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#ff4800", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 600 }}>
                  {user.name.charAt(0).toUpperCase()}
                </div>
              </button>
              {showMenu && (
                <>
                  <div style={{ position: "fixed", inset: 0, zIndex: 40 }} onClick={() => setShowMenu(false)} />
                  <div style={{ position: "absolute", top: 48, right: 0, width: 200, background: "#fff", borderRadius: 12, boxShadow: "0 4px 24px rgba(0,0,0,0.15)", border: "1px solid #e5e7eb", zIndex: 50, overflow: "hidden" }}>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e5e7eb" }}>
                      <div style={{ fontWeight: 600 }}>{user.name}</div>
                      <div style={{ fontSize: 12, color: "#6b7280" }}>{user.email}</div>
                    </div>
                    <Link href="/settings/profile" onClick={() => setShowMenu(false)} style={{ display: "block", padding: "8px 16px", color: "#374151", textDecoration: "none", fontSize: 14 }}>Profile Settings</Link>
                    <button onClick={handleLogout} style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 16px", border: "none", background: "none", color: "#ef4444", fontSize: 14, cursor: "pointer" }}>Sign Out</button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <Link href="/login" style={{ padding: "6px 16px", background: "#ff4800", color: "#fff", borderRadius: 6, textDecoration: "none", fontSize: 13, fontWeight: 500 }}>Sign In</Link>
          )}
        </div>
      </header>
      {toastMessage && (
        <div style={{ position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)", background: "#1f1f1f", color: "#fff", padding: "10px 24px", borderRadius: 8, fontSize: 14, zIndex: 9999, boxShadow: "0 4px 16px rgba(0,0,0,0.2)" }}>
          {toastMessage}
        </div>
      )}
    </>
  );
}
