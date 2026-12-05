"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";

/* ─── Types ──────────────────────────────────────────────────── */

interface Deal {
  id: string;
  title: string;
  description?: string;
  amount?: string;
  currency?: string;
  stageId: string;
  pipelineId: string;
  createdAt: string;
  closedAt?: string | null;
  stage?: { id: string; name: string; order: number };
  pipeline?: { id: string; name: string; stages?: Array<{ id: string; name: string; order: number }> };
  contact?: { id: string; firstName?: string; lastName?: string; email?: string; phone?: string } | null;
  company?: { id: string; name: string } | null;
}

interface TimelineItem {
  id: string;
  type: string;
  subject: string;
  description?: string;
  createdAt: string;
}

/* ─── Helpers ────────────────────────────────────────────────── */

function formatCurrency(amount?: string): string {
  if (!amount) return "—";
  const n = parseFloat(amount);
  if (isNaN(n)) return "—";
  return `$${n.toLocaleString()}`;
}

function getActivityIcon(type: string): string {
  const icons: Record<string, string> = {
    email: "✉️",
    call: "📞",
    note: "📝",
    meeting: "🤝",
    task: "✅",
    activity: "📌",
  };
  return icons[type] || "📄";
}

function getStageBadgeClass(stageName: string): string {
  const lower = stageName.toLowerCase();
  if (lower.includes("won") || lower.includes("closed")) return "badge-success";
  if (lower.includes("lost")) return "badge-error";
  if (lower.includes("proposal") || lower.includes("negotiation")) return "badge-warning";
  if (lower.includes("qualified")) return "badge-info";
  return "badge-neutral";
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

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 4h8M5 4V3a1 1 0 011-1h2a1 1 0 011 1v1M6 6.5v3M8 6.5v3M4 4l.5 7a1 1 0 001 1h3a1 1 0 001-1L10 4" />
    </svg>
  );
}

function ContactIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="8" cy="5" r="3" />
      <path d="M2 14c0-3 2.5-5 6-5s6 2 6 5" />
    </svg>
  );
}

function EmailIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="3" width="10" height="8" rx="1" />
      <path d="M2 4l5 3.5L12 4" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M2.5 2.5h2.5l1.25 2.5-1.25 1.25a6 6 0 002.5 2.5L8.75 7.5l2.5 1.25v2.5a.75.75 0 01-.75.75A9 9 0 011.75 3.25.75.75 0 012.5 2.5z" />
    </svg>
  );
}

/* ─── Loading Skeleton ───────────────────────────────────────── */

function LoadingSkeleton() {
  return (
    <div>
      <div style={{ display: "flex", gap: 16, marginBottom: 24 }}>
        <div style={{ width: 48, height: 48, borderRadius: "var(--radius)", background: "var(--surface-hover)" }} />
        <div style={{ flex: 1 }}>
          <div style={{ width: 220, height: 24, background: "var(--surface-hover)", borderRadius: "var(--radius-sm)", marginBottom: 8 }} />
          <div style={{ width: 160, height: 16, background: "var(--surface-hover)", borderRadius: "var(--radius-sm)" }} />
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

function DealDetail() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [deal, setDeal] = useState<Deal | null>(null);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (!id) return;
    loadData();
  }, [id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const headers = getAuthHeaders();

      // Fetch deal
      const dealRes = await fetch(`/api/deals/${id}`, { headers });
      if (dealRes.status === 404) {
        setNotFound(true);
        return;
      }
      if (dealRes.ok) {
        const dealData = await dealRes.json();
        setDeal(dealData);
      }

      // Fetch timeline activities for this deal
      const activityRes = await fetch(`/api/deals/${id}/activities`, { headers });
      if (activityRes.ok) {
        const data = await activityRes.json();
        setTimeline(data.activities || []);
      }
    } catch {
      // If activities endpoint doesn't exist, that's fine — timeline stays empty
    } finally {
      setLoading(false);
    }
  };

  const moveToStage = async (stageId: string) => {
    if (!deal) return;
    setSaving(true);
    const res = await fetch(`/api/deals/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ stageId }),
    });
    if (res.ok) {
      const updated = await res.json();
      setDeal((d) => (d ? { ...d, ...updated } : updated));
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!confirm("Delete this deal?")) return;
    await fetch(`/api/deals/${id}`, { method: "DELETE", headers: getAuthHeaders() });
    router.push("/deals");
  };

  if (loading) return <LoadingSkeleton />;

  if (notFound || !deal) {
    return (
      <div style={{ padding: "40px 0", textAlign: "center" }}>
        <p style={{ color: "var(--text-muted)", marginBottom: 16 }}>Deal not found.</p>
        <Link href="/deals" style={{ color: "var(--accent)", textDecoration: "none" }}>
          ← Back to Deals
        </Link>
      </div>
    );
  }

  const stages = deal.pipeline?.stages ?? [];
  const contactName: string = deal.contact
    ? ([deal.contact.firstName, deal.contact.lastName].filter(Boolean).join(" ") || deal.contact.email || "")
    : "";

  const tabs = [
    { key: "overview", label: "Overview" },
    { key: "timeline", label: "Timeline" },
    { key: "contact", label: "Contact" },
  ];

  return (
    <div>
      {/* Back Link */}
      <Link
        href="/deals"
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
        Back to Deals
      </Link>

      {/* Page Header */}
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
          {/* Deal Icon */}
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: "var(--radius)",
              background: "var(--accent-light)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 22,
              flexShrink: 0,
            }}
          >
            💰
          </div>

          {/* Title & Amount */}
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, lineHeight: 1.2 }}>
              {deal.title}
            </h1>
            <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 6, flexWrap: "wrap" }}>
              <span style={{ fontSize: 20, fontWeight: 700, color: "var(--accent)" }}>
                {formatCurrency(deal.amount)}
              </span>
              {deal.stage && (
                <span className={`badge ${getStageBadgeClass(deal.stage.name)}`}>
                  {deal.stage.name}
                </span>
              )}
              {deal.pipeline && (
                <span style={{ fontSize: 13, color: "var(--text-muted)" }}>
                  {deal.pipeline.name}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => router.push(`/deals/${id}/edit`)}
          >
            <EditIcon />
            Edit
          </button>
          <button
            className="btn btn-sm"
            onClick={handleDelete}
            style={{
              background: "var(--error-bg)",
              color: "var(--error)",
              border: "1px solid transparent",
            }}
          >
            <TrashIcon />
            Delete
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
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
        {/* ─── Overview Tab ─────────────────────────────────── */}
        {activeTab === "overview" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
            {/* Deal Information */}
            <div className="card">
              <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>Deal Information</h3>
              <dl style={{ margin: 0, fontSize: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                  <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Title</dt>
                  <dd style={{ margin: 0, fontWeight: 500 }}>{deal.title}</dd>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                  <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Amount</dt>
                  <dd style={{ margin: 0, fontWeight: 700, color: "var(--accent)" }}>
                    {formatCurrency(deal.amount)}
                  </dd>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                  <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Stage</dt>
                  <dd style={{ margin: 0 }}>
                    {deal.stage ? (
                      <span className={`badge ${getStageBadgeClass(deal.stage.name)}`}>
                        {deal.stage.name}
                      </span>
                    ) : "—"}
                  </dd>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                  <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Pipeline</dt>
                  <dd style={{ margin: 0 }}>{deal.pipeline?.name || "—"}</dd>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                  <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Created</dt>
                  <dd style={{ margin: 0 }}>{new Date(deal.createdAt).toLocaleDateString()}</dd>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0" }}>
                  <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Close Date</dt>
                  <dd style={{ margin: 0 }}>
                    {deal.closedAt ? new Date(deal.closedAt).toLocaleDateString() : "—"}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Stage Pipeline */}
            {stages.length > 0 && (
              <div className="card">
                <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>Move to Stage</h3>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {stages.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => moveToStage(s.id)}
                      disabled={saving || s.id === deal.stageId}
                      className={s.id === deal.stageId ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm"}
                      style={{ opacity: saving ? 0.6 : 1 }}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>

                {deal.description && (
                  <div style={{ marginTop: 24 }}>
                    <h4 style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 600, color: "var(--text-secondary)" }}>
                      Description
                    </h4>
                    <p style={{
                      margin: 0,
                      color: "var(--text-secondary)",
                      fontSize: 14,
                      lineHeight: 1.6,
                      whiteSpace: "pre-wrap",
                    }}>
                      {deal.description}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ─── Timeline Tab ─────────────────────────────────── */}
        {activeTab === "timeline" && (
          <div className="card">
            <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>Activity Timeline</h3>
            {timeline.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📋</div>
                <div className="empty-state-title">No activity yet</div>
                <div className="empty-state-description">
                  Emails, calls, and notes related to this deal will appear here.
                </div>
              </div>
            ) : (
              <div style={{ position: "relative" }}>
                {/* Vertical line */}
                <div
                  style={{
                    position: "absolute",
                    left: 16,
                    top: 8,
                    bottom: 8,
                    width: 2,
                    background: "var(--border)",
                  }}
                />

                {timeline.map((item, index) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      gap: 16,
                      padding: "16px 0",
                      position: "relative",
                      borderBottom: index < timeline.length - 1 ? "1px solid var(--border-light)" : "none",
                    }}
                  >
                    {/* Icon */}
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: "50%",
                        background: "var(--surface)",
                        border: "2px solid var(--border)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 14,
                        flexShrink: 0,
                        zIndex: 1,
                      }}
                    >
                      {getActivityIcon(item.type)}
                    </div>

                    {/* Content */}
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 4 }}>{item.subject}</div>
                      {item.description && (
                        <div style={{ fontSize: 13, color: "var(--text-secondary)", marginBottom: 4 }}>
                          {item.description}
                        </div>
                      )}
                      <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                        {new Date(item.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── Contact Tab ──────────────────────────────────── */}
        {activeTab === "contact" && (
          <div className="card">
            <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>Related Contact</h3>
            {deal.contact ? (
              <div>
                {/* Contact Header */}
                <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 24 }}>
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: "50%",
                      background: "var(--accent)",
                      color: "white",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 20,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {contactName
                      ? contactName.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
                      : "?"}
                  </div>
                  <div>
                    <div style={{ fontSize: 18, fontWeight: 600 }}>{contactName}</div>
                    {deal.company && (
                      <div style={{ fontSize: 14, color: "var(--text-secondary)", marginTop: 2 }}>
                        {deal.company.name}
                      </div>
                    )}
                  </div>
                </div>

                {/* Contact Details */}
                <dl style={{ margin: 0, fontSize: 14 }}>
                  {deal.contact.email && (
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                      <dt style={{ color: "var(--text-muted)", fontWeight: 500, display: "flex", alignItems: "center", gap: 6 }}>
                        <EmailIcon />
                        Email
                      </dt>
                      <dd style={{ margin: 0 }}>
                        <a href={`mailto:${deal.contact.email}`} style={{ color: "var(--accent)", textDecoration: "none" }}>
                          {deal.contact.email}
                        </a>
                      </dd>
                    </div>
                  )}
                  {deal.contact.phone && (
                    <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                      <dt style={{ color: "var(--text-muted)", fontWeight: 500, display: "flex", alignItems: "center", gap: 6 }}>
                        <PhoneIcon />
                        Phone
                      </dt>
                      <dd style={{ margin: 0 }}>
                        <a href={`tel:${deal.contact.phone}`} style={{ color: "var(--accent)", textDecoration: "none" }}>
                          {deal.contact.phone}
                        </a>
                      </dd>
                    </div>
                  )}
                </dl>

                {/* View Contact Link */}
                <div style={{ marginTop: 24 }}>
                  <Link
                    href={`/contacts/${deal.contact.id}`}
                    className="btn btn-secondary btn-sm"
                    style={{ textDecoration: "none" }}
                  >
                    <ContactIcon />
                    View Full Contact
                  </Link>
                </div>
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">👤</div>
                <div className="empty-state-title">No contact linked</div>
                <div className="empty-state-description">
                  This deal is not associated with any contact.
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <ErrorBoundary>
      <AppLayout><DealDetail /></AppLayout>
    </ErrorBoundary>
  );
}