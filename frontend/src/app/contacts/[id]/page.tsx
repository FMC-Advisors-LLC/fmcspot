"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";

/* ─── Types ──────────────────────────────────────────────────── */

interface ContactDetail {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  website?: string;
  company?: string;
  status: string;
  lifecycleStage?: string;
  leadStatus?: string;
  preferredChannels?: string;
  favoriteContentTopics?: string;
  createdAt: string;
  updatedAt: string;
}

interface TimelineItem {
  id: string;
  type: string;
  subject: string;
  description?: string;
  contactId?: string;
  companyId?: string;
  dealId?: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

interface Task {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate?: string;
  assignee?: { name: string };
  contact?: ContactDetail;
  company?: { name: string };
}

interface Deal {
  id: string;
  title: string;
  amount?: number | string;
  stage?: { name: string };
}

interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  contact?: { firstName?: string; lastName?: string } | null;
  company?: { name?: string } | null;
  deal?: { title?: string } | null;
}

/* ─── Helpers ────────────────────────────────────────────────── */

const STATUS_BADGE: Record<string, string> = {
  active: "badge-success",
  inactive: "badge-neutral",
  lead: "badge-info",
  customer: "badge-warning",
  churned: "badge-error",
};

function getStatusBadge(status: string): string {
  return STATUS_BADGE[status] || "badge-neutral";
}

function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}

function formatCurrency(amount?: number | string): string {
  if (amount === undefined || amount === null || amount === "") return "—";
  const n = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(n)) return "—";
  return `$${n.toLocaleString()}`;
}

function getActivityIcon(type: string): string {
  const icons: Record<string, string> = {
    activity: "📌",
    task: "✅",
    note: "📝",
    email: "✉️",
    call: "📞",
    meeting: "🤝",
  };
  return icons[type] || "📄";
}

/* ─── Icons ──────────────────────────────────────────────────── */

function BackIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M10 12L6 8l4-4" />
    </svg>
  );
}

function EmailIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="2" y="4" width="12" height="8" rx="1" />
      <path d="M2 5l6 4 6-4" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 3h3l1.5 3-1.5 1.5a7 7 0 003 3L10.5 9l3 1.5v3a1 1 0 01-1 1A11 11 0 012 4a1 1 0 011-1z" />
    </svg>
  );
}

function TaskIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="3" y="3" width="10" height="10" rx="1" />
      <path d="M5 8l2 2 4-4" />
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

/* ─── Loading Skeleton ───────────────────────────────────────── */

function LoadingSkeleton() {
  return (
    <div>
      <div style={{ display: "flex", gap: 16, marginBottom: 24 }}>
        <div style={{ width: 64, height: 64, borderRadius: "50%", background: "var(--surface-hover)" }} />
        <div style={{ flex: 1 }}>
          <div style={{ width: 200, height: 24, background: "var(--surface-hover)", borderRadius: "var(--radius-sm)", marginBottom: 8 }} />
          <div style={{ width: 280, height: 16, background: "var(--surface-hover)", borderRadius: "var(--radius-sm)" }} />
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

function ContactDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;

  const [contact, setContact] = useState<ContactDetail | null>(null);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");

  useEffect(() => {
    if (!id) return;
    loadData();
  }, [id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        router.push("/login");
        return;
      }
      const headers = getAuthHeaders();

      // Fetch contact
      const contactRes = await fetch(`/api/contacts/${id}`, { headers });
      if (contactRes.ok) {
        const contactData = await contactRes.json();
        setContact(contactData);
      }

      // Fetch activities
      const activityRes = await fetch(`/api/contacts/${id}/activities`, { headers });
      if (activityRes.ok) {
        const data = await activityRes.json();
        setTimeline(data.activities || []);
      }

      // Fetch tasks
      const taskRes = await fetch(`/api/tasks?contactId=${id}`, { headers });
      if (taskRes.ok) {
        const data = await taskRes.json();
        setTasks(data.data || []);
      }

      // Fetch deals (filter by contact)
      const dealRes = await fetch(`/api/deals`, { headers });
      if (dealRes.ok) {
        const data = await dealRes.json();
        const allDeals = data.data || [];
        // Filter deals that belong to this contact
        const contactDeals = allDeals.filter((d: Deal & { contact?: { id: string } }) => 
          d.contact?.id === id
        );
        setDeals(contactDeals);
      }

      // Fetch notes (filter by contact)
      const noteRes = await fetch(`/api/notes`, { headers });
      if (noteRes.ok) {
        const data = await noteRes.json();
        const allNotes = data.data || [];
        // Filter notes that belong to this contact
        const contactNotes = allNotes.filter((n: Note) => 
          n.contact && (n.contact as any).id === id
        );
        setNotes(contactNotes);
      }
    } catch (error) {
      console.error("Failed to load contact data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNote = async () => {
    if (!noteTitle.trim()) return;
    const res = await fetch(`/api/contacts/${id}/notes`, {
      method: "POST",
      headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ title: noteTitle, content: noteContent }),
    });
    if (res.ok) {
      setShowNoteModal(false);
      setNoteTitle("");
      setNoteContent("");
      loadData();
    }
  };

  const displayName = contact
    ? [contact.firstName, contact.lastName].filter(Boolean).join(" ") || contact.email
    : "";

  const initials = displayName
    ? displayName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "?";

  if (loading) {
    return <LoadingSkeleton />;
  }

  if (!contact) {
    return (
      <div style={{ padding: "40px 0", textAlign: "center" }}>
        <p style={{ color: "var(--text-muted)", marginBottom: 16 }}>Contact not found.</p>
        <Link href="/contacts" style={{ color: "var(--accent)", textDecoration: "none" }}>
          ← Back to Contacts
        </Link>
      </div>
    );
  }

  const tabs = [
    { key: "overview", label: "Overview" },
    { key: "activity", label: "Activity" },
    { key: "deals", label: "Deals" },
    { key: "notes", label: "Notes" },
  ];

  return (
    <div>
      {/* Back Link */}
      <Link
        href="/contacts"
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
        Back to Contacts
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
          {/* Avatar */}
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: "50%",
              background: "var(--accent)",
              color: "white",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 24,
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {initials}
          </div>

          {/* Name & Info */}
          <div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, lineHeight: 1.2 }}>
              {displayName}
            </h1>
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4, flexWrap: "wrap" }}>
              <span style={{ fontSize: 14, color: "var(--text-secondary)" }}>{contact.email}</span>
              {contact.company && (
                <>
                  <span style={{ color: "var(--text-muted)" }}>·</span>
                  <span style={{ fontSize: 14, color: "var(--text-secondary)" }}>{contact.company}</span>
                </>
              )}
              <span className={`badge ${getStatusBadge(contact.status)}`}>
                {capitalize(contact.status)}
              </span>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn btn-secondary btn-sm" onClick={() => {/* TODO: email action */}}>
            <EmailIcon />
            Email
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => {/* TODO: call action */}}>
            <PhoneIcon />
            Call
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setShowNoteModal(true)}
          >
            <TaskIcon />
            Add Task
          </button>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => router.push(`/contacts/${id}/edit`)}
          >
            <EditIcon />
            Edit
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
            <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>Contact Information</h3>
            <dl style={{ margin: 0, fontSize: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Email</dt>
                <dd style={{ margin: 0 }}>
                  <a href={`mailto:${contact.email}`} style={{ color: "var(--accent)", textDecoration: "none" }}>
                    {contact.email}
                  </a>
                </dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Phone</dt>
                <dd style={{ margin: 0 }}>
                  {contact.phone ? (
                    <a href={`tel:${contact.phone}`} style={{ color: "var(--accent)", textDecoration: "none" }}>
                      {contact.phone}
                    </a>
                  ) : "—"}
                </dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Company</dt>
                <dd style={{ margin: 0 }}>{contact.company || "—"}</dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Lifecycle Stage</dt>
                <dd style={{ margin: 0 }}>
                  {contact.lifecycleStage ? (
                    <span className="badge" style={{
                      backgroundColor: contact.lifecycleStage === 'customer' ? '#e6f9e6' : 
                                      contact.lifecycleStage === 'lead' ? '#e5f0ff' : '#f5f6fa',
                      color: contact.lifecycleStage === 'customer' ? '#1a7f37' : 
                            contact.lifecycleStage === 'lead' ? '#0b5cab' : '#7c98b6',
                    }}>
                      {capitalize(contact.lifecycleStage.replace(/([A-Z])/g, ' $1'))}
                    </span>
                  ) : "—"}
                </dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Lead Status</dt>
                <dd style={{ margin: 0 }}>
                  {contact.leadStatus ? (
                    <span className="badge" style={{
                      backgroundColor: contact.leadStatus === 'qualified' ? '#e6f9e6' : 
                                      contact.leadStatus === 'new' ? '#e5f0ff' : '#f5f6fa',
                      color: contact.leadStatus === 'qualified' ? '#1a7f37' : 
                            contact.leadStatus === 'new' ? '#0b5cab' : '#7c98b6',
                    }}>
                      {capitalize(contact.leadStatus)}
                    </span>
                  ) : "—"}
                </dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Preferred Channels</dt>
                <dd style={{ margin: 0 }}>{contact.preferredChannels || "—"}</dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border-light)" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Status</dt>
                <dd style={{ margin: 0 }}>
                  <span className={`badge ${getStatusBadge(contact.status)}`}>
                    {capitalize(contact.status)}
                  </span>
                </dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", padding: "12px 0" }}>
                <dt style={{ color: "var(--text-muted)", fontWeight: 500 }}>Created</dt>
                <dd style={{ margin: 0 }}>{new Date(contact.createdAt).toLocaleDateString()}</dd>
              </div>
            </dl>
          </div>
        )}

        {/* Activity Tab */}
        {activeTab === "activity" && (
          <div className="card">
            <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>Activity Timeline</h3>
            {timeline.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📋</div>
                <div className="empty-state-title">No activity yet</div>
                <div className="empty-state-description">
                  Interactions with this contact will appear here.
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

        {/* Deals Tab */}
        {activeTab === "deals" && (
          <div className="card">
            <h3 style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 600 }}>Deals ({deals.length})</h3>
            {deals.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">💰</div>
                <div className="empty-state-title">No deals</div>
                <div className="empty-state-description">
                  Deals associated with this contact will appear here.
                </div>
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
                      padding: "16px 0",
                      borderBottom: index < deals.length - 1 ? "1px solid var(--border-light)" : "none",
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

        {/* Notes Tab */}
        {activeTab === "notes" && (
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Notes ({notes.length})</h3>
              <button className="btn btn-primary btn-sm" onClick={() => setShowNoteModal(true)}>
                Add Note
              </button>
            </div>
            {notes.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📝</div>
                <div className="empty-state-title">No notes</div>
                <div className="empty-state-description">
                  Notes about this contact will appear here.
                </div>
              </div>
            ) : (
              <div>
                {notes.map((note, index) => (
                  <div
                    key={note.id}
                    style={{
                      padding: "16px 0",
                      borderBottom: index < notes.length - 1 ? "1px solid var(--border-light)" : "none",
                    }}
                  >
                    <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 4 }}>{note.title}</div>
                    <div
                      style={{
                        fontSize: 13,
                        color: "var(--text-secondary)",
                        marginBottom: 8,
                        lineHeight: 1.5,
                      }}
                    >
                      {note.content.length > 150 ? `${note.content.substring(0, 150)}...` : note.content}
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {new Date(note.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Note Modal */}
      {showNoteModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowNoteModal(false)}
        >
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 16px", fontSize: 18, fontWeight: 600 }}>Add Note</h3>
            <div className="form-group">
              <label className="form-label">Title</label>
              <input
                type="text"
                className="input-field"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note title"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Content</label>
              <textarea
                className="input-field"
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Note content"
                rows={4}
              />
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button className="btn btn-secondary" onClick={() => setShowNoteModal(false)}>
                Cancel
              </button>
              <button className="btn btn-primary" onClick={handleSaveNote}>
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Page Export ────────────────────────────────────────────── */

export default function Page() {
  return (
    <ErrorBoundary>
      <AppLayout>
        <ContactDetailPage />
      </AppLayout>
    </ErrorBoundary>
  );
}