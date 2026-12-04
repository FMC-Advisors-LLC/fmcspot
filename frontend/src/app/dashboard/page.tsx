"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: string;
  trend?: string;
}

function StatsCard({ title, value, icon, trend }: StatsCardProps) {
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

interface Deal {
  id: string;
  title: string;
  amount?: number | string;
  stage?: { name: string };
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ contacts: 0, companies: 0, deals: 0, tasks: 0 });
  const [deals, setDeals] = useState<Deal[]>([]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }

    const headers = getAuthHeaders();
    Promise.all([
      fetch("/api/contacts?limit=1", { headers }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/companies?limit=1", { headers }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/deals?limit=5", { headers }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/tasks?status=pending&limit=1", { headers }).then((r) => r.json()).catch(() => ({})),
    ]).then(([contacts, companies, dealsRes, tasks]) => {
      setStats({
        contacts: contacts.total ?? contacts.pagination?.total ?? 0,
        companies: companies.total ?? companies.pagination?.total ?? 0,
        deals: dealsRes.total ?? dealsRes.pagination?.total ?? 0,
        tasks: tasks.total ?? tasks.pagination?.total ?? 0,
      });
      setDeals(Array.isArray(dealsRes) ? dealsRes : dealsRes.data ?? []);
      setLoading(false);
    });
  }, [router]);

  return (
    <ErrorBoundary>
      <AppLayout>
        <div>
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>Dashboard</h1>
            <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>Welcome to FMCSpot CRM</p>
          </div>

          {loading ? (
            <p style={{ color: "var(--text-muted)" }}>Loading…</p>
          ) : (
            <>
              <div className="stats-grid" style={{ display: "flex", gap: 16, marginBottom: 24, flexWrap: "wrap" }}>
                <StatsCard title="Contacts" value={stats.contacts.toLocaleString()} icon="👤" trend="+12%" />
                <StatsCard title="Companies" value={stats.companies.toLocaleString()} icon="🏢" trend="+8%" />
                <StatsCard title="Active Deals" value={stats.deals.toLocaleString()} icon="💰" />
                <StatsCard title="Pending Tasks" value={stats.tasks.toLocaleString()} icon="📋" trend="-3%" />
              </div>

              <div className="card" style={{ maxWidth: 640 }}>
                <h3 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 600 }}>Recent Deals</h3>
                {deals.length === 0 ? (
                  <p style={{ color: "var(--text-muted)" }}>No deals yet</p>
                ) : (
                  <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
                    {deals.map((d) => (
                      <li key={d.id} style={{ padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                        <div style={{ fontWeight: 600 }}>{d.title}</div>
                        <div style={{ fontSize: 13, color: "var(--text-muted)" }}>{d.stage?.name ?? "—"}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </AppLayout>
    </ErrorBoundary>
  );
}
