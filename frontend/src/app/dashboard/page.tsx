"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";

function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState({
    contacts: 0,
    companies: 0,
    deals: 0,
    tasks: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    Promise.all([
      fetch("/api/contacts", { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.json()),
      fetch("/api/companies", { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.json()),
      fetch("/api/deals", { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.json()),
      fetch("/api/tasks", { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.json()),
    ])
      .then(([contacts, companies, deals, tasks]) => {
        // Handle API response format: {data: [...]} or direct array
        const contactCount = Array.isArray(contacts) ? contacts.length : (contacts.data?.length || contacts.total || 0);
        const companyCount = Array.isArray(companies) ? companies.length : (companies.data?.length || companies.total || 0);
        const dealCount = Array.isArray(deals) ? deals.length : (deals.data?.length || deals.total || 0);
        const taskCount = Array.isArray(tasks) ? tasks.length : (tasks.data?.length || tasks.total || 0);
        
        setStats({
          contacts: contactCount,
          companies: companyCount,
          deals: dealCount,
          tasks: taskCount,
        });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [router]);

  const statCards = [
    {
      label: "Contacts",
      value: stats.contacts,
      href: "/contacts",
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="10" cy="7" r="3" />
          <path d="M4 17c0-3.3 2.7-6 6-6s6 2.7 6 6" />
        </svg>
      ),
      color: "var(--info)",
      bg: "var(--info-bg)",
    },
    {
      label: "Companies",
      value: stats.companies,
      href: "/companies",
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
          <rect x="4" y="6" width="12" height="11" rx="1" />
          <path d="M7 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
          <path d="M8 10h4M8 13h4" />
        </svg>
      ),
      color: "var(--success)",
      bg: "var(--success-bg)",
    },
    {
      label: "Deals",
      value: stats.deals,
      href: "/deals",
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 17l4-4 3 3 7-7" />
          <path d="M14 6h3v3" />
        </svg>
      ),
      color: "var(--accent)",
      bg: "var(--accent-light)",
    },
    {
      label: "Tasks",
      value: stats.tasks,
      href: "/tasks",
      icon: (
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M9 11l2 2 4-4" />
          <rect x="3" y="3" width="14" height="14" rx="2" />
        </svg>
      ),
      color: "var(--warning)",
      bg: "var(--warning-bg)",
    },
  ];

  if (loading) {
    return (
      <div>
        <div style={{ marginBottom: 32 }}>
          <div style={{ 
            height: 36, 
            width: 200, 
            background: 'var(--surface-hover)', 
            borderRadius: 'var(--radius)',
            marginBottom: 12,
            animation: 'pulse 2s ease-in-out infinite'
          }} />
          <div style={{ 
            height: 20, 
            width: 300, 
            background: 'var(--surface-hover)', 
            borderRadius: 'var(--radius)',
            animation: 'pulse 2s ease-in-out infinite'
          }} />
        </div>
        <div className="stats-grid">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="stat-card" style={{ opacity: 0.6 }}>
              <div className="stat-card-header">
                <div style={{ 
                  height: 16, 
                  width: 80, 
                  background: 'var(--surface-hover)', 
                  borderRadius: 'var(--radius-sm)' 
                }} />
                <div style={{ 
                  width: 40, 
                  height: 40, 
                  background: 'var(--surface-hover)', 
                  borderRadius: 'var(--radius)' 
                }} />
              </div>
              <div style={{ 
                height: 32, 
                width: 60, 
                background: 'var(--surface-hover)', 
                borderRadius: 'var(--radius)',
                marginBottom: 8
              }} />
              <div style={{ 
                height: 16, 
                width: 70, 
                background: 'var(--surface-hover)', 
                borderRadius: 'var(--radius-sm)' 
              }} />
            </div>
          ))}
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
      </div>
    );
  }

  return (
    <div>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ 
          fontSize: 28, 
          fontWeight: 700, 
          color: "var(--text)", 
          marginBottom: 8,
          letterSpacing: '-0.02em'
        }}>
          Dashboard
        </h1>
        <p style={{ 
          fontSize: 15, 
          color: "var(--text-secondary)",
          lineHeight: 1.5
        }}>
          Welcome back. Here's what's happening with your CRM.
        </p>
      </div>

      <div className="stats-grid">
        {statCards.map((stat) => (
          <Link 
            key={stat.label} 
            href={stat.href} 
            style={{ 
              textDecoration: "none",
              display: 'block'
            }}
          >
            <div className="stat-card">
              <div className="stat-card-header">
                <div className="stat-card-label">{stat.label}</div>
                <div
                  className="stat-card-icon"
                  style={{ background: stat.bg, color: stat.color }}
                >
                  {stat.icon}
                </div>
              </div>
              <div className="stat-card-value">{stat.value}</div>
              <div className="stat-card-trend positive">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M7 11V3M7 3l-3 3M7 3l3 3" />
                </svg>
                <span>Active</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {stats.contacts === 0 && stats.companies === 0 && stats.deals === 0 && (
        <div className="card" style={{ marginTop: 32 }}>
          <div className="empty-state">
            <div className="empty-state-icon">🚀</div>
            <div className="empty-state-title">Get started with FMCSpot</div>
            <div className="empty-state-description">
              Add your first contacts, companies, and deals to start managing your sales pipeline.
            </div>
            <div style={{ 
              display: "flex", 
              gap: 12, 
              justifyContent: "center",
              flexWrap: 'wrap'
            }}>
              <Link href="/contacts" className="btn btn-primary">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M8 3v10M3 8h10" />
                </svg>
                Add Contact
              </Link>
              <Link href="/companies" className="btn btn-secondary">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M8 3v10M3 8h10" />
                </svg>
                Add Company
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <AppLayout>
      <ErrorBoundary>
        <DashboardPage />
      </ErrorBoundary>
    </AppLayout>
  );
}