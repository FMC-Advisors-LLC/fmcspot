"use client";

import { useEffect, useState } from "react";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: string;
  trend?: string;
  color: string;
}

function StatsCard({ title, value, icon, trend, color }: StatsCardProps) {
  return (
    <div style={{
      background: "var(--card-bg)",
      border: `1px solid var(--border)`,
      borderRadius: 12,
      padding: 24,
      flex: 1,
      minWidth: 200,
    }}>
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

interface Deal {
  id: string;
  title: string;
  amount?: number;
  stage: { name: string };
}

function RecentDeals() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/deals?page=1&limit=5")
      .then((r) => r.json())
      .then((data) => { setDeals(data.data || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  return (
    <div style={{ background: "var(--card-bg)", border: "1px solid var(--border)", borderRadius: 12, padding: 24, flex: 1 }}>
      <h3 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 600 }}>Recent Deals</h3>
      {loading ? (
        <p style={{ color: "var(--text-muted)" }}>Loading...</p>
      ) : deals.length === 0 ? (
        <p style={{ color: "var(--text-muted)" }}>No deals yet. Create your first deal!</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border)" }}>
              <th style={{ textAlign: "left", padding: "8px 0", fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>DEAL</th>
              <th style={{ textAlign: "right", padding: "8px 0", fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>AMOUNT</th>
              <th style={{ textAlign: "right", padding: "8px 0", fontSize: 12, color: "var(--text-muted)", fontWeight: 500 }}>STAGE</th>
            </tr>
          </thead>
          <tbody>
            {deals.map((deal) => (
              <tr key={deal.id} style={{ borderBottom: "1px solid var(--border)" }}>
                <td style={{ padding: "12px 0", fontWeight: 500 }}>{deal.title}</td>
                <td style={{ padding: "12px 0", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                  {deal.amount ? `$${(deal.amount / 100).toLocaleString()}` : "—"}
                </td>
                <td style={{ padding: "12px 0", textAlign: "right" }}>
                  <span style={{
                    display: "inline-block", padding: "2px 8px", borderRadius: 99, fontSize: 11, fontWeight: 500,
                    background: "#f3f4f6", color: "var(--text-muted)",
                  }}>{deal.stage.name}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const [stats, setStats] = useState({ contacts: 0, companies: 0, deals: 0, tasks: 0 });

  useEffect(() => {
    Promise.all([
      fetch("/api/contacts?page=1&limit=1").then((r) => r.json()),
      fetch("/api/companies?page=1&limit=1").then((r) => r.json()),
      fetch("/api/deals?page=1&limit=1").then((r) => r.json()),
      fetch("/api/tasks?page=1&limit=1").then((r) => r.json()),
    ]).then(([c, co, d, t]) => {
      setStats({
        contacts: (c as any).pagination?.total || 0,
        companies: (co as any).pagination?.total || 0,
        deals: (d as any).pagination?.total || 0,
        tasks: (t as any).pagination?.total || 0,
      });
    }).catch(() => {});
  }, []);

  return (
    <div style={{ padding: 32 }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>Dashboard</h1>
        <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>Welcome to FMCSpot CRM</p>
      </div>

      {/* Stats */}
      <div style={{ display: "flex", gap: 16, marginBottom: 32, flexWrap: "wrap" }}>
        <StatsCard title="Contacts" value={stats.contacts.toLocaleString()} icon="👤" trend="+12%" color="#ff7a59" />
        <StatsCard title="Companies" value={stats.companies.toLocaleString()} icon="🏢" trend="+8%" color="#3b82f6" />
        <StatsCard title="Active Deals" value={stats.deals.toLocaleString()} icon="💰" color="#10b981" />
        <StatsCard title="Pending Tasks" value={stats.tasks.toLocaleString()} icon="📋" trend="-3%" color="#8b5cf6" />
      </div>

      {/* Pipeline Summary */}
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
        <RecentDeals />
      </div>
    </div>
  );
}
