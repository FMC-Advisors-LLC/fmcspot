"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";

/* ─── Types ─────────────────────────────────────────────────────── */

interface Contact {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  company?: string;
  status: string;
  lifecycleStage?: string;
  leadStatus?: string;
  preferredChannels?: string;
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/* ─── Badge helpers ─────────────────────────────────────────────── */

const LIFECYCLE_COLORS: Record<string, { bg: string; text: string }> = {
  subscriber: { bg: "#eaf0f6", text: "#7c98b6" },
  lead: { bg: "#e5f0ff", text: "#0b5cab" },
  marketingqualifiedlead: { bg: "#e0f5f0", text: "#00a389" },
  salesqualifiedlead: { bg: "#fff3e0", text: "#d46b08" },
  opportunity: { bg: "#fff0e6", text: "#c45a00" },
  customer: { bg: "#e6f9e6", text: "#1a7f37" },
  evangelist: { bg: "#f3e8ff", text: "#7c3aed" },
  other: { bg: "#f5f6fa", text: "#7c98b6" },
};

const LEAD_STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  new: { bg: "#e5f0ff", text: "#0b5cab" },
  contacting: { bg: "#fff8e1", text: "#b45309" },
  qualified: { bg: "#e6f9e6", text: "#1a7f37" },
  unqualified: { bg: "#f5f6fa", text: "#7c98b6" },
  other: { bg: "#f5f6fa", text: "#7c98b6" },
};

function Badge({ value, colors }: { value?: string; colors: Record<string, { bg: string; text: string }> }) {
  if (!value) return <span style={{ color: "var(--text-muted, #7c98b6)" }}>—</span>;
  const style = colors[value] || { bg: "#f5f6fa", text: "#7c98b6" };
  const label = value.replace(/([A-Z])/g, " $1").replace(/^./, s => s.toUpperCase());
  return (
    <span style={{
      display: "inline-block",
      padding: "2px 8px",
      borderRadius: 12,
      fontSize: 12,
      fontWeight: 500,
      backgroundColor: style.bg,
      color: style.text,
      whiteSpace: "nowrap",
    }}>
      {label}
    </span>
  );
}

/* ─── Filter options ────────────────────────────────────────────── */

const LIFECYCLE_OPTIONS = [
  { value: "", label: "All Lifecycle Stages" },
  { value: "subscriber", label: "Subscriber" },
  { value: "lead", label: "Lead" },
  { value: "marketingqualifiedlead", label: "Marketing Qualified Lead" },
  { value: "salesqualifiedlead", label: "Sales Qualified Lead" },
  { value: "opportunity", label: "Opportunity" },
  { value: "customer", label: "Customer" },
  { value: "evangelist", label: "Evangelist" },
  { value: "other", label: "Other" },
];

const LEAD_STATUS_OPTIONS = [
  { value: "", label: "All Lead Statuses" },
  { value: "new", label: "New" },
  { value: "contacting", label: "Contacting" },
  { value: "qualified", label: "Qualified" },
  { value: "unqualified", label: "Unqualified" },
  { value: "other", label: "Other" },
];

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "firstName:asc", label: "Name A→Z" },
  { value: "firstName:desc", label: "Name Z→A" },
];

/* ─── Main Component ────────────────────────────────────────────── */

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 25, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [lifecycleFilter, setLifecycleFilter] = useState("");
  const [leadStatusFilter, setLeadStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt:desc");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);

  const fetchContacts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pagination.limit),
        sort: sortBy,
      });
      if (search) params.set("search", search);
      if (lifecycleFilter) params.set("lifecycleStage", lifecycleFilter);
      if (leadStatusFilter) params.set("leadStatus", leadStatusFilter);

      const res = await fetch(`/api/contacts?${params}`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data = await res.json();
      setContacts(data.data || []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err: any) {
      console.error("Failed to load contacts:", err);
      setError(err.message || "Failed to load contacts");
    } finally {
      setLoading(false);
    }
  }, [page, pagination.limit, search, lifecycleFilter, leadStatusFilter, sortBy]);

  useEffect(() => { fetchContacts(); }, [fetchContacts]);

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [search, lifecycleFilter, leadStatusFilter, sortBy]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === contacts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(contacts.map(c => c.id)));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this contact?")) return;
    try {
      const res = await fetch(`/api/contacts/${id}`, { method: "DELETE", headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Failed to delete");
      setContacts(prev => prev.filter(c => c.id !== id));
      setSelectedIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleBulkDelete = async () => {
    if (!confirm(`Delete ${selectedIds.size} contacts?`)) return;
    for (const id of selectedIds) {
      await fetch(`/api/contacts/${id}`, { method: "DELETE", headers: getAuthHeaders() });
    }
    setSelectedIds(new Set());
    fetchContacts();
  };

  const formatDate = (d: string) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const fullName = (c: Contact) => [c.firstName, c.lastName].filter(Boolean).join(" ") || c.email;

  return (
    <AppLayout>
      <div style={{ padding: "24px", maxWidth: 1400, margin: "0 auto" }}>
        {/* ─── Header ─────────────────────────────────────────── */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "#33475b", margin: 0 }}>Contacts</h1>
          <Link
            href="/contacts/new"
            style={{
              padding: "8px 16px",
              backgroundColor: "#ff7a59",
              color: "#fff",
              borderRadius: 6,
              textDecoration: "none",
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            + Add contact
          </Link>
        </div>

        {/* ─── Toolbar ────────────────────────────────────────── */}
        <div style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
          marginBottom: 16,
          padding: "12px 16px",
          backgroundColor: "#fff",
          borderRadius: 8,
          border: "1px solid #eaf0f6",
        }}>
          {/* Search */}
          <div style={{ position: "relative", flex: "1 1 200px", minWidth: 180 }}>
            <input
              type="text"
              placeholder="Search contacts..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px 8px 36px",
                border: "1px solid #cbd6e2",
                borderRadius: 6,
                fontSize: 14,
                outline: "none",
              }}
            />
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ position: "absolute", left: 10, top: 10 }}>
              <circle cx="7" cy="7" r="4.5" stroke="#7c98b6" strokeWidth="1.5" />
              <path d="M10.5 10.5L14 14" stroke="#7c98b6" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>

          {/* Lifecycle filter */}
          <select
            value={lifecycleFilter}
            onChange={e => setLifecycleFilter(e.target.value)}
            style={{ padding: "8px 12px", border: "1px solid #cbd6e2", borderRadius: 6, fontSize: 14, color: "#33475b", backgroundColor: "#fff" }}
          >
            {LIFECYCLE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>

          {/* Lead status filter */}
          <select
            value={leadStatusFilter}
            onChange={e => setLeadStatusFilter(e.target.value)}
            style={{ padding: "8px 12px", border: "1px solid #cbd6e2", borderRadius: 6, fontSize: 14, color: "#33475b", backgroundColor: "#fff" }}
          >
            {LEAD_STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            style={{ padding: "8px 12px", border: "1px solid #cbd6e2", borderRadius: 6, fontSize: 14, color: "#33475b", backgroundColor: "#fff" }}
          >
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>

          {/* Clear filters */}
          {(search || lifecycleFilter || leadStatusFilter) && (
            <button
              onClick={() => { setSearch(""); setLifecycleFilter(""); setLeadStatusFilter(""); }}
              style={{ padding: "8px 12px", border: "none", borderRadius: 6, fontSize: 13, color: "#ff7a59", cursor: "pointer", backgroundColor: "transparent" }}
            >
              Clear filters
            </button>
          )}
        </div>

        {/* ─── Bulk actions bar ───────────────────────────────── */}
        {selectedIds.size > 0 && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "10px 16px",
            backgroundColor: "#fff3e0",
            borderRadius: 8,
            marginBottom: 12,
            border: "1px solid #ffcc80",
          }}>
            <span style={{ fontSize: 14, fontWeight: 600, color: "#33475b" }}>
              {selectedIds.size} selected
            </span>
            <button
              onClick={handleBulkDelete}
              style={{ padding: "6px 12px", backgroundColor: "#d93025", color: "#fff", border: "none", borderRadius: 6, fontSize: 13, cursor: "pointer" }}
            >
              Delete
            </button>
            <button
              onClick={() => setSelectedIds(new Set())}
              style={{ padding: "6px 12px", backgroundColor: "transparent", color: "#33475b", border: "1px solid #cbd6e2", borderRadius: 6, fontSize: 13, cursor: "pointer" }}
            >
              Cancel
            </button>
          </div>
        )}

        {/* ─── Error ──────────────────────────────────────────── */}
        {error && (
          <div style={{ padding: "12px 16px", backgroundColor: "#fdecea", borderRadius: 8, marginBottom: 16, border: "1px solid #f5c6cb", color: "#721c24" }}>
            ⚠️ {error}
          </div>
        )}

        {/* ─── Table ──────────────────────────────────────────── */}
        <div style={{ backgroundColor: "#fff", borderRadius: 8, border: "1px solid #eaf0f6", overflow: "hidden" }}>
          {loading ? (
            <div style={{ padding: 40, textAlign: "center", color: "#7c98b6" }}>Loading contacts...</div>
          ) : contacts.length === 0 ? (
            <div style={{ padding: 60, textAlign: "center" }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>👥</div>
              <h3 style={{ fontSize: 18, fontWeight: 600, color: "#33475b", marginBottom: 8 }}>No contacts found</h3>
              <p style={{ color: "#7c98b6", marginBottom: 16 }}>
                {search || lifecycleFilter || leadStatusFilter
                  ? "Try adjusting your filters"
                  : "Get started by adding your first contact"}
              </p>
              {!search && !lifecycleFilter && !leadStatusFilter && (
                <Link href="/contacts/new" style={{
                  padding: "10px 20px", backgroundColor: "#ff7a59", color: "#fff",
                  borderRadius: 6, textDecoration: "none", fontWeight: 600,
                }}>
                  + Add contact
                </Link>
              )}
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                <thead>
                  <tr style={{ backgroundColor: "#f5f6fa", borderBottom: "1px solid #eaf0f6" }}>
                    <th style={{ padding: "10px 12px", width: 40 }}>
                      <input
                        type="checkbox"
                        checked={selectedIds.size === contacts.length && contacts.length > 0}
                        onChange={toggleSelectAll}
                        style={{ cursor: "pointer" }}
                      />
                    </th>
                    <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600, color: "#33475b", whiteSpace: "nowrap" }}>Name</th>
                    <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600, color: "#33475b", whiteSpace: "nowrap" }}>Email</th>
                    <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600, color: "#33475b", whiteSpace: "nowrap" }}>Phone</th>
                    <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600, color: "#33475b", whiteSpace: "nowrap" }}>Lead Status</th>
                    <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600, color: "#33475b", whiteSpace: "nowrap" }}>Lifecycle Stage</th>
                    <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600, color: "#33475b", whiteSpace: "nowrap" }}>Company</th>
                    <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600, color: "#33475b", whiteSpace: "nowrap" }}>Create Date</th>
                    <th style={{ padding: "10px 12px", width: 60, textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {contacts.map(contact => (
                    <tr
                      key={contact.id}
                      style={{
                        borderBottom: "1px solid #eaf0f6",
                        backgroundColor: selectedIds.has(contact.id) ? "#fff8f0" : "transparent",
                        transition: "background-color 0.15s",
                      }}
                      onMouseEnter={e => { if (!selectedIds.has(contact.id)) (e.currentTarget as HTMLElement).style.backgroundColor = "#fafbfc"; }}
                      onMouseLeave={e => { if (!selectedIds.has(contact.id)) (e.currentTarget as HTMLElement).style.backgroundColor = "transparent"; }}
                    >
                      <td style={{ padding: "10px 12px" }}>
                        <input
                          type="checkbox"
                          checked={selectedIds.has(contact.id)}
                          onChange={() => toggleSelect(contact.id)}
                          style={{ cursor: "pointer" }}
                        />
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <Link href={`/contacts/${contact.id}`} style={{ color: "#0b5cab", textDecoration: "none", fontWeight: 500 }}>
                          {fullName(contact)}
                        </Link>
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <a href={`mailto:${contact.email}`} style={{ color: "#0b5cab", textDecoration: "none" }}>
                          {contact.email}
                        </a>
                      </td>
                      <td style={{ padding: "10px 12px", color: "#33475b" }}>
                        {contact.phone ? (
                          <a href={`tel:${contact.phone}`} style={{ color: "#33475b", textDecoration: "none" }}>{contact.phone}</a>
                        ) : "—"}
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <Badge value={contact.leadStatus} colors={LEAD_STATUS_COLORS} />
                      </td>
                      <td style={{ padding: "10px 12px" }}>
                        <Badge value={contact.lifecycleStage} colors={LIFECYCLE_COLORS} />
                      </td>
                      <td style={{ padding: "10px 12px", color: "#33475b" }}>{contact.company || "—"}</td>
                      <td style={{ padding: "10px 12px", color: "#7c98b6", whiteSpace: "nowrap" }}>{formatDate(contact.createdAt)}</td>
                      <td style={{ padding: "10px 12px", textAlign: "right" }}>
                        <button
                          onClick={() => handleDelete(contact.id)}
                          aria-label="Delete contact"
                          style={{ background: "none", border: "none", cursor: "pointer", color: "#d93025", padding: "4px 8px", fontSize: 16 }}
                          title="Delete"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ─── Pagination ─────────────────────────────────────── */}
        {!loading && contacts.length > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16, padding: "12px 0" }}>
            <span style={{ fontSize: 13, color: "#7c98b6" }}>
              Showing {((page - 1) * pagination.limit) + 1}–{Math.min(page * pagination.limit, pagination.total)} of {pagination.total}
            </span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                style={{
                  padding: "6px 12px", border: "1px solid #cbd6e2", borderRadius: 6,
                  backgroundColor: page <= 1 ? "#f5f6fa" : "#fff", cursor: page <= 1 ? "default" : "pointer",
                  fontSize: 13, color: "#33475b",
                }}
              >
                ← Prev
              </button>
              <span style={{ fontSize: 13, color: "#33475b", padding: "0 8px" }}>
                Page {page} of {pagination.totalPages || 1}
              </span>
              <button
                onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                disabled={page >= pagination.totalPages}
                style={{
                  padding: "6px 12px", border: "1px solid #cbd6e2", borderRadius: 6,
                  backgroundColor: page >= pagination.totalPages ? "#f5f6fa" : "#fff",
                  cursor: page >= pagination.totalPages ? "default" : "pointer",
                  fontSize: 13, color: "#33475b",
                }}
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}