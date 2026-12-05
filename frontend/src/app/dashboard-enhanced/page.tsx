"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api-config";

interface DashboardStats {
  contacts: number;
  companies: number;
  deals: {
    total: number;
    open: number;
    closed: number;
    totalValue: number;
  };
  tasks: {
    total: number;
    completed: number;
    overdue: number;
  };
}

interface ActivityItem {
  type: string;
  action: string;
  title: string;
  timestamp: string;
}

export default function EnhancedDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, activityRes] = await Promise.all([
        fetch("/api/dashboard/stats", { headers: getAuthHeaders() }),
        fetch("/api/dashboard/activity?limit=10", { headers: getAuthHeaders() }),
      ]);

      if (!statsRes.ok || !activityRes.ok) {
        throw new Error("Failed to fetch dashboard data");
      }

      const statsData = await statsRes.json();
      const activityData = await activityRes.json();

      setStats(statsData);
      setActivity(activityData.activity || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours}h ago`;
    if (diffInHours < 48) return "Yesterday";
    return date.toLocaleDateString();
  };

  if (loading) {
    return (
      <AppLayout>
        <div style={{ padding: 24 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 24 }}>Dashboard</h1>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 16 }}>
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                style={{
                  height: 120,
                  backgroundColor: "#f3f4f6",
                  borderRadius: 8,
                  animation: "pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite",
                }}
              />
            ))}
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div style={{ padding: 24, maxWidth: 1400 }}>
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: 32, fontWeight: 700, marginBottom: 8 }}>
            📊 Dashboard
          </h1>
          <p style={{ color: "#6b7280", fontSize: 14 }}>
            Overview of your CRM activity and metrics
          </p>
        </div>

        {error && (
          <div
            style={{
              padding: 16,
              backgroundColor: "#fee2e2",
              border: "1px solid #fecaca",
              borderRadius: 8,
              marginBottom: 24,
              color: "#991b1b",
            }}
          >
            {error}
          </div>
        )}

        {stats && (
          <>
            {/* Stats Cards */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
                gap: 16,
                marginBottom: 32,
              }}
            >
              <StatCard
                title="Contacts"
                value={stats.contacts}
                icon="👤"
                color="#3b82f6"
              />
              <StatCard
                title="Companies"
                value={stats.companies}
                icon="🏢"
                color="#8b5cf6"
              />
              <StatCard
                title="Open Deals"
                value={stats.deals.open}
                subtitle={formatCurrency(stats.deals.totalValue)}
                icon="💼"
                color="#10b981"
              />
              <StatCard
                title="Overdue Tasks"
                value={stats.tasks.overdue}
                icon="⚠️"
                color="#ef4444"
              />
            </div>

            {/* Activity Feed */}
            <div
              style={{
                backgroundColor: "white",
                border: "1px solid #e5e7eb",
                borderRadius: 8,
                padding: 24,
              }}
            >
              <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>
                Recent Activity
              </h2>
              {activity.length === 0 ? (
                <p style={{ color: "#6b7280", fontSize: 14 }}>
                  No recent activity
                </p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {activity.map((item, index) => (
                    <div
                      key={index}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                        padding: 12,
                        backgroundColor: "#f9fafb",
                        borderRadius: 6,
                      }}
                    >
                      <span style={{ fontSize: 20 }}>
                        {item.type === "contact" && "👤"}
                        {item.type === "company" && "🏢"}
                        {item.type === "deal" && "💼"}
                        {item.type === "task" && "✓"}
                      </span>
                      <div style={{ flex: 1 }}>
                        <p style={{ fontSize: 14, fontWeight: 500 }}>
                          {item.title}
                        </p>
                        <p style={{ fontSize: 12, color: "#6b7280" }}>
                          {item.action} {item.type} • {formatDate(item.timestamp)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <style jsx>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
      `}</style>
    </AppLayout>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon,
  color,
}: {
  title: string;
  value: number;
  subtitle?: string;
  icon: string;
  color: string;
}) {
  return (
    <div
      style={{
        backgroundColor: "white",
        border: "1px solid #e5e7eb",
        borderRadius: 8,
        padding: 20,
        transition: "transform 0.2s, box-shadow 0.2s",
        cursor: "pointer",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-2px)";
        e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
        <span style={{ fontSize: 32 }}>{icon}</span>
        <div>
          <p style={{ fontSize: 12, color: "#6b7280", fontWeight: 500 }}>{title}</p>
          <p style={{ fontSize: 28, fontWeight: 700, color: color }}>{value}</p>
          {subtitle && (
            <p style={{ fontSize: 12, color: "#10b981", fontWeight: 500 }}>{subtitle}</p>
          )}
        </div>
      </div>
    </div>
  );
}