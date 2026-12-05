"use client";

/**
 * FMCSpot CRM — Entry page
 * - Handles OAuth callback (?oauth=success&token=...) by storing the token
 * - Authenticated users are sent to /dashboard
 * - Everyone else sees the marketing landing page
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function Page() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauth = params.get("oauth");
    const token = params.get("token");

    // 1. OAuth callback — persist the token, then go to the dashboard
    if (oauth === "success" && token) {
      try {
        localStorage.setItem("token", token);
        // Clean up URL and redirect after a brief delay to ensure token is persisted
        window.history.replaceState({}, "", "/");
        setTimeout(() => {
          router.replace("/dashboard");
        }, 100);
      } catch (error) {
        console.error("Failed to store OAuth token:", error);
        setChecking(false);
      }
      return;
    }

    // 2. Already signed in — skip the landing page
    if (localStorage.getItem("token")) {
      router.replace("/dashboard");
      return;
    }

    // 3. Anonymous visitor — show the landing page
    setChecking(false);
  }, [router]);

  if (checking) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f172a" }}>
        <p style={{ color: "#94a3b8", fontFamily: "system-ui, sans-serif" }}>Signing you in…</p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)", display: "flex", flexDirection: "column" }}>
      {/* Navbar */}
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "20px 24px", display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
        <span style={{ color: "#ff4800", fontWeight: 700, fontSize: 24 }}>FMCSpot</span>
        <div style={{ display: "flex", gap: 16 }}>
          <Link href="/login" style={{ color: "#e2e8f0", textDecoration: "none", padding: "8px 16px", borderRadius: 8, border: "1px solid #334155" }}>Sign In</Link>
          <Link href="/register" style={{ background: "#ff4800", color: "#fff", textDecoration: "none", padding: "8px 24px", borderRadius: 8, fontWeight: 600 }}>Get Started Free</Link>
        </div>
      </div>

      {/* Hero */}
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", maxWidth: 1200, margin: "0 auto", padding: "40px 24px", width: "100%", textAlign: "center" }}>
        <div>
          <h1 style={{ color: "#fff", fontSize: "clamp(36px, 5vw, 64px)", fontWeight: 800, lineHeight: 1.1, marginBottom: 24 }}>
            Your CRM,<br />Built for Growth
          </h1>
          <p style={{ color: "#94a3b8", fontSize: "clamp(16px, 2vw, 20px)", maxWidth: 600, margin: "0 auto 40px", lineHeight: 1.6 }}>
            Track contacts, manage deals, and close more business — all in one powerful, open-source platform. No vendor lock-in.
          </p>
          <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/register" style={{ background: "#ff4800", color: "#fff", textDecoration: "none", padding: "14px 40px", borderRadius: 10, fontWeight: 700, fontSize: 16 }}>Start Free — No Credit Card</Link>
            <Link href="/login" style={{ color: "#e2e8f0", textDecoration: "none", padding: "14px 40px", borderRadius: 10, border: "1px solid #334155", fontWeight: 600, fontSize: 16 }}>Sign In</Link>
          </div>
        </div>
      </div>

      {/* Features */}
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "80px 24px 100px", width: "100%" }}>
        <h2 style={{ color: "#fff", fontSize: 36, fontWeight: 700, textAlign: "center", marginBottom: 60 }}>Everything you need to grow</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 24 }}>
          {[
            { icon: "👤", title: "Contact Management", desc: "Organize every relationship with rich profiles and activity history." },
            { icon: "💰", title: "Deal Pipelines", desc: "Visual deal tracking with drag-and-drop stages and forecasting." },
            { icon: "🏢", title: "Company Profiles", desc: "Link contacts to organizations with full company intelligence." },
            { icon: "📋", title: "Task Automation", desc: "Never miss a follow-up with smart reminders and scheduling." },
            { icon: "📧", title: "Email Integration", desc: "Log emails, track opens, and manage sequences in one place." },
            { icon: "🔒", title: "Open Source", desc: "Self-host it, customize it, own it. No vendor lock-in ever." },
          ].map((f) => (
            <div key={f.title} style={{ background: "#1e293b", borderRadius: 16, padding: 32, border: "1px solid #334155" }}>
              <div style={{ fontSize: 40, marginBottom: 16 }}>{f.icon}</div>
              <h3 style={{ color: "#fff", fontSize: 20, fontWeight: 600, marginBottom: 8 }}>{f.title}</h3>
              <p style={{ color: "#94a3b8", lineHeight: 1.5 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <div style={{ borderTop: "1px solid #1e293b", padding: "32px 24px", textAlign: "center" }}>
        <span style={{ color: "#64748b", fontSize: 14 }}>© 2026 FMCSpot. Open-source CRM for modern teams.</span>
      </div>
    </div>
  );
}
