"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";
import "./company-detail.css";

/* ─── Types ──────────────────────────────────────────────────── */

interface CompanyDetail {
  id: string;
  name: string;
  domain?: string | null;
  industry?: string | null;
  size?: string | null;
  city?: string | null;
  countryRegion?: string | null;
  phoneNumber?: string | null;
  lifecycleStage?: string | null;
  leadStatus?: string | null;
  ownerId?: string | null;
  lastActivityDate?: string | null;
  createdAt: string;
  updatedAt: string;
  properties?: Record<string, unknown>;
  owner?: { id: string; name: string; email: string } | null;
  contacts?: { id: string; isPrimary: boolean; role?: string; contact: { id: string; firstName?: string; lastName?: string; email: string } }[];
  deals?: { id: string; title: string; amount?: number | string; stage?: { name: string } }[];
  activities?: { id: string; type: string; subject: string; description?: string; createdAt: string }[];
  notes?: { id: string; title: string; content: string; createdAt: string }[];
}

/* ─── Helpers ────────────────────────────────────────────────── */

function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}

function formatCurrency(amount?: number | string): string {
  if (amount === undefined || amount === null || amount === "") return "—";
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(n)) return "—";
  return `$${n.toLocaleString()}`;
}

function formatDate(d: string | null | undefined): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/* ─── Icons ──────────────────────────────────────────────────── */

function BackIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      <path d="M10 12L6 8l4-4" />
    </svg>
  );
}

function GlobeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <circle cx="8" cy="8" r="6" />
      <path d="M2 8h12M8 2c2 2 2 10 0 12M8 2c-2 2-2 10 0 12" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <path d="M3 3h3l1.5 3-1.5 1.5a7 7 0 003 3L10.5 9l3 1.5v3a1 1 0 01-1 1A11 11 0 012 4a1 1 0 011-1z" />
    </svg>
  );
}

function NoteIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <rect x="3" y="2" width="10" height="12" rx="1" />
      <path d="M6 6h4M6 9h4M6 12h2" />
    </svg>
  );
}

function TaskIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
      <rect x="3" y="3" width="10" height="10" rx="1" />
      <path d="M5 8l2 2 4-4" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <circle cx="4" cy="8" r="1.2" />
      <circle cx="8" cy="8" r="1.2" />
      <circle cx="12" cy="8" r="1.2" />
    </svg>
  );
}

/* ─── Main Component ─────────────────────────────────────────── */

export default function CompanyDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [company, setCompany] = useState<CompanyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "about" | "activity" | "deals" | "notes">("overview");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/companies/${id}`, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) setCompany(data);
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load company");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) {
    return (
      <AppLayout>
        <div className="company-detail">
          <p style={{ padding: 40, color: "var(--text-muted)" }}>Loading company…</p>
        </div>
      </AppLayout>
    );
  }

  if (error || !company) {
    return (
      <AppLayout>
        <div className="company-detail">
          <p style={{ padding: 40, color: "var(--text-muted)" }}>
            {error || "Company not found."}
          </p>
          <Link href="/companies" style={{ color: "var(--accent)" }}>
            ← Back to Companies
          </Link>
        </div>
      </AppLayout>
    );
  }

  const editUrl = `/companies/${id}/edit`;
  const contacts = company.contacts || [];
  const deals = company.deals || [];
  const activities = company.activities || [];
  const notes = company.notes || [];

  const fields = [
    ["Domain", company.domain],
    ["Industry", company.industry],
    ["Company size", company.size],
    ["Phone", company.phoneNumber],
    ["City", company.city],
    ["Country/Region", company.countryRegion],
    ["Lead status", company.leadStatus],
    ["Lifecycle stage", company.lifecycleStage],
    ["Created", formatDate(company.createdAt)],
  ];

  const activityMenu = (
    <details className="cd-menu">
      <summary>Create activity</summary>
      <div>
        <button onClick={() => router.push(`/companies/${id}/notes/new`)}>Add note</button>
        <button onClick={() => router.push(`/companies/${id}/tasks/new`)}>Create task</button>
      </div>
    </details>
  );

  return (
    <AppLayout>
      <div className="company-detail">
        {/* ── Left Column ── */}
        <aside className="cd-left">
          <section className="card cd-profile">
            <div className="cd-card-heading">
              <Link href="/companies">
                <BackIcon /> Companies
              </Link>
              <details className="cd-menu">
                <summary>Actions</summary>
                <div>
                  <Link href={editUrl}>Edit company</Link>
                  <button onClick={() => router.push(`/companies/${id}/notes/new`)}>Add note</button>
                </div>
              </details>
            </div>
            <div className="cd-avatar">{getInitials(company.name)}</div>
            <h1>{company.name}</h1>
            {company.domain && (
              <p className="cd-subtitle">
                <a href={`https://${company.domain}`} target="_blank" rel="noopener noreferrer">
                  {company.domain}
                </a>
              </p>
            )}
            {company.owner && (
              <p className="cd-subtitle">Owner: {company.owner.name}</p>
            )}
            <div className="cd-quick">
              <button onClick={() => router.push(`/companies/${id}/notes/new`)}>
                <span><NoteIcon /></span>Note
              </button>
              {company.phoneNumber ? (
                <a href={`tel:${company.phoneNumber}`}>
                  <span><PhoneIcon /></span>Call
                </a>
              ) : (
                <button disabled title="No phone recorded">
                  <span><PhoneIcon /></span>Call
                </button>
              )}
              <button onClick={() => router.push(`/companies/${id}/tasks/new`)}>
                <span><TaskIcon /></span>Task
              </button>
              <details className="cd-menu">
                <summary><span><MoreIcon /></span>More</summary>
                <div>
                  <Link href={editUrl}>Edit company</Link>
                  <button onClick={() => setActiveTab("activity")}>View activity</button>
                </div>
              </details>
            </div>
          </section>

          <section className="card">
            <div className="cd-card-heading">
              <h2>Key information</h2>
              <Link href={editUrl}>Edit</Link>
            </div>
            <dl className="cd-fields">
              {fields.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>
                    {label === "Domain" && value ? (
                      <a href={`https://${value}`} target="_blank" rel="noopener noreferrer">
                        {value}
                      </a>
                    ) : label === "Phone" && value ? (
                      <a href={`tel:${value}`}>{value}</a>
                    ) : (
                      value || "Not recorded"
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        </aside>

        {/* ── Middle Column ── */}
        <main className="cd-middle">
          <nav className="cd-tabs" aria-label="Company views">
            <button aria-current={activeTab === "overview" ? "page" : undefined} onClick={() => setActiveTab("overview")}>
              Catch-up
            </button>
            <button aria-current={activeTab === "about" ? "page" : undefined} onClick={() => setActiveTab("about")}>
              About
            </button>
            <details className="cd-menu">
              <summary>More ▾</summary>
              <div>
                {(["activity", "deals", "notes"] as const).map((tab) => (
                  <button key={tab} onClick={() => setActiveTab(tab)}>
                    {capitalize(tab)}
                  </button>
                ))}
              </div>
            </details>
          </nav>

          {message && <p role="status">{message}</p>}

          {/* Overview Tab */}
          {activeTab === "overview" && (
            <>
              <h2 className="cd-overview-title">Overview</h2>
              <section className="card cd-insights">
                <h2>Company insights</h2>
                <p>
                  {company.name}{company.industry ? ` is in the ${company.industry} industry` : ""}.
                  {company.owner ? ` Owned by ${company.owner.name}.` : " No owner assigned."}
                </p>
                <p>
                  {contacts.length} associated contacts · {deals.length} deals · {activities.length} activities.
                </p>
                <p className="cd-muted">
                  Summary of saved company data · Updated {formatDate(company.updatedAt)}
                </p>
              </section>

              <section className="card">
                <div className="cd-card-heading">
                  <h2>Recent interactions</h2>
                  {activityMenu}
                </div>
                {activities.length ? (
                  <ol className="cd-timeline">
                    {activities.slice(0, 8).map((item) => (
                      <li key={item.id}>
                        <span aria-hidden="true">📌</span>
                        <div>
                          <strong>{item.subject}</strong>
                          {item.description && <p>{item.description}</p>}
                          <time>{formatDate(item.createdAt)}</time>
                        </div>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="cd-empty">
                    <svg width="72" height="64" viewBox="0 0 72 64" fill="none" aria-hidden="true">
                      <rect x="15" y="8" width="42" height="48" rx="7" fill="#edf3fa" stroke="#9fb5cf" />
                      <path d="M25 23h22M25 32h22M25 41h12" stroke="#9fb5cf" strokeWidth="2" />
                    </svg>
                    <h3>No interactions yet</h3>
                    <p>Saved notes, tasks and recorded activity will appear here.</p>
                  </div>
                )}
              </section>
            </>
          )}

          {/* About Tab */}
          {activeTab === "about" && (
            <div className="card">
              <div className="cd-card-heading">
                <h2>Company Information</h2>
                <Link href={editUrl}>Edit properties</Link>
              </div>
              <dl className="cd-fields">
                {fields.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>
                      {label === "Domain" && value ? (
                        <a href={`https://${value}`} target="_blank" rel="noopener noreferrer">
                          {value}
                        </a>
                      ) : label === "Phone" && value ? (
                        <a href={`tel:${value}`}>{value}</a>
                      ) : (
                        value || "Not recorded"
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Activity Tab */}
          {activeTab === "activity" && (
            <div className="card">
              <div className="cd-card-heading">
                <h2>Activity Timeline</h2>
                {activityMenu}
              </div>
              {activities.length ? (
                <ol className="cd-timeline">
                  {activities.map((item) => (
                    <li key={item.id}>
                      <span aria-hidden="true">📌</span>
                      <div>
                        <strong>{item.subject}</strong>
                        {item.description && <p>{item.description}</p>}
                        <time>{formatDate(item.createdAt)}</time>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="cd-empty">
                  <svg width="72" height="64" viewBox="0 0 72 64" fill="none" aria-hidden="true">
                    <rect x="15" y="8" width="42" height="48" rx="7" fill="#edf3fa" stroke="#9fb5cf" />
                    <path d="M25 23h22M25 32h22M25 41h12" stroke="#9fb5cf" strokeWidth="2" />
                  </svg>
                  <h3>No activity yet</h3>
                  <p>Interactions with this company will appear here.</p>
                </div>
              )}
            </div>
          )}

          {/* Deals Tab */}
          {activeTab === "deals" && (
            <div className="card">
              <div className="cd-card-heading">
                <h2>Deals ({deals.length})</h2>
                <button onClick={() => router.push(`/deals/new?companyId=${id}`)}>+ Add deal</button>
              </div>
              {!deals.length ? (
                <div className="cd-empty">
                  <svg width="72" height="64" viewBox="0 0 72 64" fill="none" aria-hidden="true">
                    <circle cx="36" cy="32" r="24" fill="#edf3fa" stroke="#9fb5cf" />
                    <text x="36" y="38" textAnchor="middle" fontSize="18" fill="#9fb5cf">$</text>
                  </svg>
                  <h3>No deals</h3>
                  <p>Deals associated with this company will appear here.</p>
                </div>
              ) : (
                <div>
                  {deals.map((deal, index) => (
                    <div
                      key={deal.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "12px 0",
                        borderBottom: index < deals.length - 1 ? "1px solid var(--border-light)" : "none",
                      }}
                    >
                      <Link href={`/deals/${deal.id}`} style={{ color: "var(--accent)", fontWeight: 500, textDecoration: "none" }}>
                        {deal.title}
                      </Link>
                      <span style={{ fontWeight: 600 }}>{formatCurrency(deal.amount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Notes Tab */}
          {activeTab === "notes" && (
            <div className="card">
              <div className="cd-card-heading">
                <h2>Notes ({notes.length})</h2>
                <button onClick={() => router.push(`/companies/${id}/notes/new`)}>+ Add note</button>
              </div>
              {!notes.length ? (
                <div className="cd-empty">
                  <h3>No notes</h3>
                  <p>Notes about this company will appear here.</p>
                </div>
              ) : (
                <div>
                  {notes.map((note, index) => (
                    <div
                      key={note.id}
                      style={{
                        padding: "12px 0",
                        borderBottom: index < notes.length - 1 ? "1px solid var(--border-light)" : "none",
                      }}
                    >
                      <strong>{note.title}</strong>
                      <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>{note.content}</p>
                      <time style={{ fontSize: 11, color: "var(--text-muted)" }}>{formatDate(note.createdAt)}</time>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>

        {/* ── Right Column ── */}
        <aside className="cd-right">
          {/* Associated Contacts */}
          <section className="card">
            <div className="cd-card-heading">
              <h2>Contacts ({contacts.length})</h2>
              <button onClick={() => router.push(`/contacts/new?companyId=${id}`)}>+ Add</button>
            </div>
            {!contacts.length ? (
              <p className="cd-muted">No contacts associated with this company.</p>
            ) : (
              <div>
                {contacts.map((cc) => (
                  <div key={cc.id} className="cd-association">
                    <Link href={`/contacts/${cc.contact.id}`}>
                      {[cc.contact.firstName, cc.contact.lastName].filter(Boolean).join(" ") || cc.contact.email}
                    </Link>
                    {cc.isPrimary && <span className="cd-badge">Primary</span>}
                    {cc.role && <span className="cd-badge">{cc.role}</span>}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Lead Stage */}
          <section className="card">
            <div className="cd-card-heading">
              <h2>Lead stage</h2>
              <Link href={editUrl}>Edit</Link>
            </div>
            {company.leadStatus ? (
              <ul className="cd-stage">
                <li>
                  <strong>{capitalize(company.leadStatus)}</strong>
                  <span>Current status</span>
                </li>
              </ul>
            ) : (
              <p className="cd-muted">No lead stage set.</p>
            )}
          </section>

          {/* Deals */}
          <section className="card">
            <div className="cd-card-heading">
              <h2>Deals ({deals.length})</h2>
              <button onClick={() => router.push(`/deals/new?companyId=${id}`)}>+ Add</button>
            </div>
            {!deals.length ? (
              <p className="cd-muted">No deals associated with this company.</p>
            ) : (
              <div>
                {deals.map((deal) => (
                  <div key={deal.id} className="cd-association">
                    <Link href={`/deals/${deal.id}`}>{deal.title}</Link>
                    <span className="cd-badge">{formatCurrency(deal.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Campaigns */}
          <section className="card">
            <div className="cd-card-heading">
              <h2>Campaigns (0)</h2>
              <button disabled title="Campaigns not yet connected">+ Add</button>
            </div>
            <p className="cd-muted">This company has not been influenced by a campaign.</p>
          </section>
        </aside>
      </div>
    </AppLayout>
  );
}
