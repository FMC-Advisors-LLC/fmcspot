"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";

// Handle OAuth callback — extract token from URL and store in localStorage
if (typeof window !== "undefined") {
  const checkOAuth = () => {
    const params = new URLSearchParams(window.location.search);
    const oauthSuccess = params.get("oauth");
    const token = params.get("token");
    if (oauthSuccess === "success" && token) {
      localStorage.setItem("token", token);
      const url = new URL(window.location.href);
      url.search = "";
      window.history.replaceState({}, "", url.toString());
    }
  };
  checkOAuth();
}

interface StatsCardProps {
  title: string; value: string | number; icon: string; trend?: string; color: string;
}

function StatsCard({ title, value, icon, trend, color }: StatsCardProps) {
  return (
    <div className="card" style={{ flex: 1, minWidth: 200 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <span style={{ fontSize: 14, color: "var(--text-muted)" }}>{title}</span>
        <span style={{ fontSize: 24 }}>{icon}</span>
      </div>
      <div style={{ fontSize: 32, fontWeight: 700 }}>{value}</div>
      {trend && (
        <span style={{ fontSize: 12, color: trend.startsWith("+") ? "#10b981" : "#ef4444", marginTop: 4, display: "block" }}>
          {trend} vs last month
        </span>
      )}
    </div>
  );
}

interface Deal { id: string; title: string; amount?: number | bigint; stage: { name: string } }

function RecentDeals() {
  const [deals, setDeals] = useState<Deal[]>([]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    fetch("/api/deals?page=1&limit=5", { headers: { "Authorization": `Bearer ${token}` } }).then((r) => r.json()).then((data) => setDeals(data.data || [])).catch(() => {});
  }, []);

  return (
    <div className="card" style={{ flex: 1, minWidth: 400 }}>
      <h3 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 600 }}>Recent Deals</h3>
      {deals.length === 0 ? (
        <p style={{ color: "var(--text-muted)", textAlign: "center", padding: 24 }}>No deals yet. <Link href="/deals" style={{ color: "#ff4800" }}>Create your first deal</Link></p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {deals.map((d) => (
            <div key={d.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
              <Link href={`/deals/${d.id}`} style={{ color: "#ff4800", textDecoration: "none", fontWeight: 500 }}>{d.title}</Link>
              <span style={{ color: "var(--text-muted)", fontSize: 13 }}>{d.stage?.name || "—"}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function Page() {
  const [stats, setStats] = useState({ contacts: 0, companies: 0, deals: 0, tasks: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    Promise.all([
      fetch("/api/contacts?page=1&limit=1", { headers: { "Authorization": `Bearer ${token}` } }).then((r) => r.json()),
      fetch("/api/companies?page=1&limit=1", { headers: { "Authorization": `Bearer ${token}` } }).then((r) => r.json()),
      fetch("/api/deals?page=1&limit=1", { headers: { "Authorization": `Bearer ${token}` } }).then((r) => r.json()),
      fetch("/api/tasks?page=1&limit=1", { headers: { "Authorization": `Bearer ${token}` } }).then((r) => r.json()),
    ]).then(([c, co, d, t]: any[]) => {
      setStats({
        contacts: c.pagination?.total || 0, companies: co.pagination?.total || 0,
        deals: d.pagination?.total || 0, tasks: t.pagination?.total || 0,
      });
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <AppLayout>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "60vh" }}>
          <p>Loading...</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <ErrorBoundary>
      <AppLayout>
        <div>
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>Dashboard</h1>
            <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>Welcome to FMCSpot CRM</p>
          </div>

          <div className="stats-grid" style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
            <StatsCard title="Contacts" value={stats.contacts.toLocaleString()} icon="👤" trend="+12%" color="#ff4800" />
            <StatsCard title="Companies" value={stats.companies.toLocaleString()} icon="🏢" trend="+8%" color="#3b82f6" />
            <StatsCard title="Active Deals" value={stats.deals.toLocaleString()} icon="💰" color="#10b981" />
            <StatsCard title="Pending Tasks" value={stats.tasks.toLocaleString()} icon="📋" trend="-3%" color="#8b5cf6" />
          </div>

          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            <RecentDeals />
          </div>
        </div>
      </AppLayout>
    </ErrorBoundary>
  );
}
