"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";

/* ─── Types ──────────────────────────────────────────────────── */

interface Company {
  id: string;
  name: string;
  domain?: string;
  industry?: string;
  size?: string;
  description?: string;
  city?: string;
  countryRegion?: string;
  phoneNumber?: string;
  lifecycleStage?: string;
  leadStatus?: string;
  lastContactedAt?: string;
  lastActivityDate?: string;
  createdAt: string;
  contacts?: Array<{ id: string; firstName?: string; lastName?: string; email?: string; phone?: string }>;
  deals?: Array<{ id: string; title: string; amount?: string; stage?: { name: string } }>;
}

/* ─── Helpers ────────────────────────────────────────────────── */

function formatCurrency(amount?: string): string {
  if (!amount) return "—";
  const n = parseFloat(amount);
  if (isNaN(n)) return "—";
  return `$${n.toLocaleString()}`;
}

/* ─── Icons ──────────────────────────────────────────────────── */

function BackIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M10 12L6 8l4-4" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M10 2l2 2-7 7H3v-2l7-7z" />
    </svg>
  );
}

function DeleteIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 4h8M5 4V3a1 1 0 011-1h2a1 1 0 011 1v1M6 6.5v3M8 6.5v3M4.5 4l.5 7a1 1 0 001 1h2a1 1 0 001-1l.5-7" />
    </svg>
  );
}

function BuildingIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="3" y="2" width="10" height="12" rx="1" />
      <path d="M6 5h1M9 5h1M6 8h1M9 8h1M6 11h4" />
    </svg>
  );
}

/* ─── Loading Skeleton ───────────────────────────────────────── */

function LoadingSkeleton() {
  return (
    <div>
      <div style={{ display: "flex", gap: 16, marginBottom: 24 }}>
        <div style={{ width: 64, height: 64, borderRadius: "var(--radius-lg)", background: "var(--surface-hover)" }} />
        <div style={{ flex: 1 }}>
          <div style={{ width: 220, height: 24, background: "var(--surface-hover)", borderRadius: "var(--radius-sm)", marginBottom: 8 }} />
          <div style={{ width: 300, height: 16, background: "var(--surface-hover)", borderRadius: "var(--radius-sm)" }} />
        </div>
      </div>
      <div style={{ height: 40, background: "var(--surface-hover)", borderRadius: "var(--radius)", marginBottom: 24 }} />
      <div className="card">
        <div style={{ height: 200, background: "var(--surface-hover)", borderRadius: "var(--radius-sm)" }} />
      </div>
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────────── */

function CompanyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (!id) return;
    fetch(`/api/companies/${id}`, { headers: getAuthHeaders() })
      .then(async (res) => {
        if (res.status === 404) { setNotFound(true); return; }
        const data = await res.json();
        setCompany(data);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  const handleDelete = async () => {
    if (!confirm("Delete this company?")) return;
    await fetch(`/api/companies/${id}`, { method: "DELETE", headers: getAuthHeaders() });
    router.push("/companies");
  };

  const tabs = [
    { key: "overview", label: "Overview" },
    { key: "contacts", label: `Contacts (${company?.contacts?.length ?? 0})` },
    { key: "deals", label: `Deals (${company?.deals?.length ?? 0})` },
  ];

  if (loading) return <LoadingSkeleton />;

  if (notFound || !company) {
    return (
      <div style={{ padding: "40px 0", textAlign: "center" }}>
        <p style={{ color: "var(--text-muted)", marginBottom: 16 }}>Company not found.</p>
        <Link href="/companies" style={{ color: "var(--accent)", textDecoration: "none" }}>
          ← Back to Companies
        </Link>
      </div>
    );
  }

  const initials = company.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div>
      {/* Back Link */}
      <Link
        href="/companies"
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          color: "var(--text-muted)",
          textDecoration: "none",
          fontSize: 14,
          marginBottom: 16,
        }}
      >
        <BackIcon />
        Back to Companies
      </Link>

      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: 24,
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
          {/* Company Avatar */}
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: "var(--radius-lg)",
              background: "var(--accent)",
              color: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {initials}
          </div>

          {/* Name & Badges */}
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, lineHeight: 1.2 }}>
              {company.name}
            </h1>
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6, flexWrap: "wrap" }}>
              {company.domain && (
                <span className="badge badge-info">{company.domain}</span>
              )}
              {company.industry && (
                <span className="badge badge-neutral">{company.industry}</span>
              )}
              {company.size && (
                <span className="badge badge-neutral">{company.size} employees</span>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => router.push(`/companies/${id}/edit`)}
          >
            <EditIcon />
            Edit
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleDelete}
            style={{ color: "var(--error)" }}
          >
            <DeleteIcon />
            Delete
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div
        style={{
          display: "flex",
          gap: 0,
          borderBottom: "2px solid var(--border)",
          marginBottom: 24,
        }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: "12px 20px",
              cursor: "pointer",
              borderBottom: activeTab === tab.key ? "3px solid var(--accent)" : "3px solid transparent",
              color: activeTab === tab.key ? "var(--accent)" : "var(--text-secondary)",
              fontWeight: activeTab === tab.key ? 600 : 400,
              fontSize: 14,
              background: "transparent",
              border: "none",
              transition: "all 150ms ease",
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div>
        {/* Overview Tab */}
        {activeTab === "overview" && (
          <div className="card">
            <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>Company Information</h3>
            <dl style={{ margin: 0, fontSize: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Name</dt>
                <dd style={{ margin: 0 }}>{company.name}</dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Domain</dt>
                <dd style={{ margin: 0 }}>
                  {company.domain ? (
                    <a href={`https://${company.domain}`} target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)", textDecoration: "none" }}>
                      {company.domain}
                    </a>
                  ) : "—"}
                </dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Industry</dt>
                <dd style={{ margin: 0 }}>{company.industry || "—"}</dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>City</dt>
                <dd style={{ margin: 0 }}>{company.city || "—"}</dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Country/Region</dt>
                <dd style={{ margin: 0 }}>{company.countryRegion || "—"}</dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Phone</dt>
                <dd style={{ margin: 0 }}>
                  {company.phoneNumber ? (
                    <a href={`tel:${company.phoneNumber}`} style={{ color: "var(--accent)", textDecoration: "none" }}>
                      {company.phoneNumber}
                    </a>
                  ) : "—"}
                </dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Lifecycle Stage</dt>
                <dd style={{ margin: 0 }}>
                  {company.lifecycleStage ? (
                    <span className="badge" style={{
                      backgroundColor: company.lifecycleStage === 'customer' ? '#e6f9e6' : 
                                      company.lifecycleStage === 'lead' ? '#e5f0ff' : '#f5f6fa',
                      color: company.lifecycleStage === 'customer' ? '#1a7f37' : 
                            company.lifecycleStage === 'lead' ? '#0b5cab' : '#7c98b6',
                    }}>
                      {company.lifecycleStage.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}
                    </span>
                  ) : "—"}
                </dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Lead Status</dt>
                <dd style={{ margin: 0 }}>
                  {company.leadStatus ? (
                    <span className="badge" style={{
                      backgroundColor: company.leadStatus === 'qualified' ? '#e6f9e6' : 
                                      company.leadStatus === 'new' ? '#e5f0ff' : '#f5f6fa',
                      color: company.leadStatus === 'qualified' ? '#1a7f37' : 
                            company.leadStatus === 'new' ? '#0b5cab' : '#7c98b6',
                    }}>
                      {company.leadStatus.replace(/^./, s => s.toUpperCase())}
                    </span>
                  ) : "—"}
                </dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Size</dt>
                <dd style={{ margin: 0 }}>{company.size ? `${company.size} employees` : "—"}</dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Last Contacted</dt>
                <dd style={{ margin: 0 }}>{company.lastContactedAt ? new Date(company.lastContactedAt).toLocaleDateString() : "—"}</dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Created</dt>
                <dd style={{ margin: 0 }}>{new Date(company.createdAt).toLocaleDateString()}</dd>
              </div>
            </dl>
          </div>
        )}

        {/* Contacts Tab */}
        {activeTab === "contacts" && (
          <div className="card">
            <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>
              Contacts ({company.contacts?.length ?? 0})
            </h3>
            {!company.contacts?.length ? (
              <div className="empty-state">
                <div className="empty-state-icon">👥</div>
                <div className="empty-state-title">No contacts</div>
                <div className="empty-state-description">
                  Contacts associated with this company will appear here.
                </div>
              </div>
            ) : (
              <div>
                {company.contacts.map((c, index) => {
                  const name = [c.firstName, c.lastName].filter(Boolean).join(" ") || c.email || "Unknown";
                  return (
                    <div
                      key={c.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "14px 0",
                        borderBottom: index < company.contacts!.length - 1 ? "1px solid var(--border-light)" : "none",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        {/* Contact avatar */}
                        <div
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: "50%",
                            background: "var(--accent-subtle)",
                            color: "var(--accent)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 13,
                            fontWeight: 600,
                            flexShrink: 0,
                          }}
                        >
                          {name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()
                            .slice(0, 2)}
                        </div>
                        <div>
                          <Link
                            href={`/contacts/${c.id}`}
                            style={{
                              color: "var(--accent)",
                              textDecoration: "none",
                              fontWeight: 500,
                              fontSize: 14,
                            }}
                          >
                            {name}
                          </Link>
                          {c.email && (
                            <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>
                              {c.email}
                            </div>
                          )}
                        </div>
                      </div>
                      {c.phone && (
                        <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                          {c.phone}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Deals Tab */}
        {activeTab === "deals" && (
          <div className="card">
            <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>
              Deals ({company.deals?.length ?? 0})
            </h3>
            {!company.deals?.length ? (
              <div className="empty-state">
                <div className="empty-state-icon">💰</div>
                <div className="empty-state-title">No deals</div>
                <div className="empty-state-description">
                  Deals associated with this company will appear here.
                </div>
              </div>
            ) : (
              <div>
                {company.deals.map((deal, index) => (
                  <div
                    key={deal.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "16px 0",
                      borderBottom: index < company.deals!.length - 1 ? "1px solid var(--border-light)" : "none",
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <Link
                        href={`/deals/${deal.id}`}
                        style={{
                          color: "var(--accent)",
                          textDecoration: "none",
                          fontWeight: 500,
                          fontSize: 14,
                        }}
                      >
                        {deal.title}
                      </Link>
                      {deal.stage?.name && (
                        <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4 }}>
                          {deal.stage.name}
                        </div>
                      )}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>
                      {formatCurrency(deal.amount)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Page Export ────────────────────────────────────────────── */

export default function Page() {
  return (
    <ErrorBoundary>
      <AppLayout>
        <CompanyDetailPage />
      </AppLayout>
    </ErrorBoundary>
  );
}