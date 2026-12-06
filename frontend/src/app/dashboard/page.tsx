"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";

/* ─── Types ─────────────────────────────────────────────────────── */

interface Stats {
  contacts: number;
  companies: number;
  deals: number;
  pipelineValue: number;
  openDeals: number;
  activities: number;
}

interface RecentActivity {
  id: string;
  type: string;
  subject: string;
  createdAt: string;
}

interface DealByStage {
  stage: string;
  count: number;
  value: number;
}

/* ─── Stat Card ─────────────────────────────────────────────────── */

function StatCard({ label, value, icon, color, href }: {
  label: string;
  value: string | number;
  icon: string;
  color: string;
  href: string;
}) {
  return (
    <Link href={href} style={{ textDecoration: "none" }}>
      <div style={{
        padding: 20,
        backgroundColor: "#fff",
        borderRadius: 8,
        border: "1px solid #eaf0f6",
        transition: "box-shadow 0.2s, transform 0.2s",
        cursor: "pointer",
      }}
        onMouseEnter={e => {
          (e.currentTarget as HTMLElement).style.boxShadow = "0 4px 12px rgba(0,0,0,0.08)";
          (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)";
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLElement).style.boxShadow = "none";
          (e.currentTarget as HTMLElement).style.transform = "none";
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <span style={{ fontSize: 24 }}>{icon}</span>
          <span style={{ fontSize: 13, color: "#7c98b6", fontWeight: 500 }}>{label}</span>
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, color }}>{value}</div>
      </div>
    </Link>
  );
}

/* ─── Activity Icon ─────────────────────────────────────────────── */

function activityIcon(type: string): string {
  const t = type.toLowerCase();
  if (t.includes("call")) return "📞";
  if (t.includes("email")) return "✉️";
  if (t.includes("meeting")) return "📅";
  if (t.includes("note")) return "📝";
  if (t.includes("task")) return "✅";
  return "📌";
}

/* ─── Main Component ────────────────────────────────────────────── */

function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats>({
    contacts: 0,
    companies: 0,
    deals: 0,
    pipelineValue: 0,
    openDeals: 0,
    activities: 0,
  });
  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [dealsByStage, setDealsByStage] = useState<DealByStage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    const loadDashboard = async () => {
      setLoading(true);
      setError(null);
      try {
        // Load stats in parallel
        const [contactsRes, companiesRes, dealsRes, activitiesRes] = await Promise.all([
          fetch("/api/contacts?limit=1", { headers: getAuthHeaders() }),
          fetch("/api/companies?limit=1", { headers: getAuthHeaders() }),
          fetch("/api/deals?limit=100", { headers: getAuthHeaders() }),
          fetch("/api/activities?limit=10", { headers: getAuthHeaders() }),
        ]);

        const contactsData = await contactsRes.json();
        const companiesData = await companiesRes.json();
        const dealsData = await dealsRes.json();
        const activitiesData = await activitiesRes.json();

        const deals = dealsData.data || [];
        const openDeals = deals.filter((d: any) => !d.closedAt);
        const pipelineValue = openDeals.reduce((sum: number, d: any) => sum + (Number(d.amount) || 0), 0);

        setStats({
          contacts: contactsData.pagination?.total || 0,
          companies: companiesData.pagination?.total || 0,
          deals: dealsData.pagination?.total || 0,
          pipelineValue,
          openDeals: openDeals.length,
          activities: activitiesData.pagination?.total || 0,
        });

        setRecentActivities((activitiesData.data || []).slice(0, 10));

        // Group deals by stage
        const stageMap: Record<string, { count: number; value: number }> = {};
        deals.forEach((d: any) => {
          const stageName = d.stage?.name || "Unknown";
          if (!stageMap[stageName]) stageMap[stageName] = { count: 0, value: 0 };
          stageMap[stageName].count++;
          stageMap[stageName].value += Number(d.amount) || 0;
        });
        setDealsByStage(
          Object.entries(stageMap).map(([stage, data]) => ({
            stage,
            count: data.count,
            value: data.value,
          })).sort((a, b) => b.value - a.value)
        );
      } catch (err: any) {
        console.error("Failed to load dashboard:", err);
        setError(err.message || "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, [router]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (d: string) => {
    const date = new Date(d);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "#7c98b6" }}>
        Loading dashboard...
      </div>
    );
  }

  return (
    <div style={{ padding: "24px", maxWidth: 1400, margin: "0 auto" }}>
      {/* ─── Header ─────────────────────────────────────────── */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: "#33475b", margin: 0 }}>Dashboard</h1>
        <p style={{ color: "#7c98b6", marginTop: 4 }}>Welcome back! Here&apos;s what&apos;s happening.</p>
      </div>

      {/* ─── Error ──────────────────────────────────────────── */}
      {error && (
        <div style={{ padding: "12px 16px", backgroundColor: "#fdecea", borderRadius: 8, marginBottom: 16, border: "1px solid #f5c6cb", color: "#721c24" }}>
          ⚠️ {error}
        </div>
      )}

      {/* ─── Stats Grid ─────────────────────────────────────── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
        gap: 16,
        marginBottom: 24,
      }}>
        <StatCard
          label="Total Contacts"
          value={stats.contacts}
          icon="👥"
          color="#0b5cab"
          href="/contacts"
        />
        <StatCard
          label="Total Companies"
          value={stats.companies}
          icon="🏢"
          color="#00a389"
          href="/companies"
        />
        <StatCard
          label="Open Deals"
          value={stats.openDeals}
          icon="💰"
          color="#d46b08"
          href="/deals"
        />
        <StatCard
          label="Pipeline Value"
          value={formatCurrency(stats.pipelineValue)}
          icon="📈"
          color="#1a7f37"
          href="/deals"
        />
      </div>

      {/* ─── Main Content Grid ──────────────────────────────── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
        gap: 20,
      }}>
        {/* ─── Recent Activity ──────────────────────────────── */}
        <div style={{
          backgroundColor: "#fff",
          borderRadius: 8,
          border: "1px solid #eaf0f6",
          overflow: "hidden",
        }}>
          <div style={{
            padding: "16px 20px",
            borderBottom: "1px solid #eaf0f6",
            fontWeight: 600,
            fontSize: 16,
            color: "#33475b",
          }}>
            Recent Activity
          </div>
          <div style={{ padding: 0 }}>
            {recentActivities.length === 0 ? (
              <div style={{ padding: 40, textAlign: "center", color: "#7c98b6" }}>
                No recent activity
              </div>
            ) : (
              recentActivities.map(activity => (
                <div
                  key={activity.id}
                  style={{
                    padding: "12px 20px",
                    borderBottom: "1px solid #eaf0f6",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 12,
                  }}
                >
                  <span style={{ fontSize: 18 }}>{activityIcon(activity.type)}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 500, fontSize: 14, color: "#33475b", marginBottom: 2 }}>
                      {activity.subject}
                    </div>
                    <div style={{ fontSize: 12, color: "#7c98b6" }}>
                      {formatDate(activity.createdAt)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* ─── Deals by Stage ───────────────────────────────── */}
        <div style={{
          backgroundColor: "#fff",
          borderRadius: 8,
          border: "1px solid #eaf0f6",
          overflow: "hidden",
        }}>
          <div style={{
            padding: "16px 20px",
            borderBottom: "1px solid #eaf0f6",
            fontWeight: 600,
            fontSize: 16,
            color: "#33475b",
          }}>
            Deals by Stage
          </div>
          <div style={{ padding: 20 }}>
            {dealsByStage.length === 0 ? (
              <div style={{ textAlign: "center", color: "#7c98b6", padding: 20 }}>
                No deals yet
              </div>
            ) : (
              dealsByStage.map(item => (
                <div key={item.stage} style={{ marginBottom: 16 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 14, fontWeight: 500, color: "#33475b" }}>
                      {item.stage}
                    </span>
                    <span style={{ fontSize: 14, color: "#7c98b6" }}>
                      {item.count} deal{item.count !== 1 ? "s" : ""} · {formatCurrency(item.value)}
                    </span>
                  </div>
                  <div style={{
                    height: 8,
                    backgroundColor: "#eaf0f6",
                    borderRadius: 4,
                    overflow: "hidden",
                  }}>
                    <div style={{
                      height: "100%",
                      backgroundColor: "#ff7a59",
                      borderRadius: 4,
                      width: `${(item.value / Math.max(...dealsByStage.map(d => d.value))) * 100}%`,
                      transition: "width 0.3s ease",
                    }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* ─── Quick Actions ──────────────────────────────────── */}
      <div style={{
        marginTop: 24,
        padding: 20,
        backgroundColor: "#fff",
        borderRadius: 8,
        border: "1px solid #eaf0f6",
      }}>
        <div style={{ fontWeight: 600, fontSize: 16, color: "#33475b", marginBottom: 16 }}>
          Quick Actions
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <Link
            href="/contacts/new"
            style={{
              padding: "10px 20px",
              backgroundColor: "#ff7a59",
              color: "#fff",
              borderRadius: 6,
              textDecoration: "none",
              fontWeight: 600,
              fontSize: 14,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span>+</span> Add Contact
          </Link>
          <Link
            href="/companies/new"
            style={{
              padding: "10px 20px",
              backgroundColor: "#00a389",
              color: "#fff",
              borderRadius: 6,
              textDecoration: "none",
              fontWeight: 600,
              fontSize: 14,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span>+</span> Add Company
          </Link>
          <Link
            href="/deals/new"
            style={{
              padding: "10px 20px",
              backgroundColor: "#0b5cab",
              color: "#fff",
              borderRadius: 6,
              textDecoration: "none",
              fontWeight: 600,
              fontSize: 14,
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span>+</span> Create Deal
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <AppLayout>
      <DashboardPage />
    </AppLayout>
  );
}