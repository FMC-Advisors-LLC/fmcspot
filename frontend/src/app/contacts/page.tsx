"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";
import ErrorBoundary from "@/components/ui/ErrorBoundary";

interface Contact {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  company?: string;
  status: string;
}

/* ─── Status helpers ──────────────────────────────────────────── */

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "lead", label: "Lead" },
  { value: "customer", label: "Customer" },
];

function getStatusBadge(status: string): string {
  const map: Record<string, string> = {
    active: "badge-success",
    inactive: "badge-neutral",
    lead: "badge-info",
    customer: "badge-warning",
  };
  return map[status] || "badge-neutral";
}

function capitalize(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
}

/* ─── Icons ───────────────────────────────────────────────────── */

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M8 3v10M3 8h10" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ flexShrink: 0 }}>
      <circle cx="7" cy="7" r="4.5" />
      <path d="M10.5 10.5L14 14" />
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
      <path d="M3 4h8M5 4V3a1 1 0 011-1h2a1 1 0 011 1v1M4 4v7a1 1 0 001 1h4a1 1 0 001-1V4" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

/* ─── Loading skeleton ────────────────────────────────────────── */

function LoadingSkeleton() {
  return (
    <div>
      {/* Header skeleton */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div style={{ width: 180, height: 28, background: "var(--surface-hover)", borderRadius: "var(--radius-sm)", marginBottom: 8 }} />
          <div style={{ width: 260, height: 16, background: "var(--surface-hover)", borderRadius: "var(--radius-sm)" }} />
        </div>
        <div style={{ width: 140, height: 36, background: "var(--surface-hover)", borderRadius: "var(--radius)" }} />
      </div>
      {/* Filters skeleton */}
      <div className="card mb-6">
        <div style={{ height: 36, background: "var(--surface-hover)", borderRadius: "var(--radius)" }} />
      </div>
      {/* Table skeleton */}
      <div className="table-container">
        <div style={{ padding: "var(--space-4)" }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                gap: 16,
                padding: "var(--space-4) 0",
                borderBottom: i < 4 ? "1px solid var(--border-light)" : "none",
              }}
            >
              {Array.from({ length: 5 }).map((_, j) => (
                <div
                  key={j}
                  style={{
                    flex: j === 0 ? 2 : 1,
                    height: 16,
                    background: "var(--surface-hover)",
                    borderRadius: "var(--radius-sm)",
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Main page component ─────────────────────────────────────── */

function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const loadContacts = useCallback(async () => {
    setLoading(true);
    setError(null);
    let url = `/api/contacts?page=${page}&limit=20`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (statusFilter) url += `&status=${statusFilter}`;

    try {
      const res = await fetch(url, { headers: getAuthHeaders() });
      
      // Handle 401 Unauthorized - user not logged in
      if (res.status === 401) {
        console.error("Unauthorized - please log in");
        setError("Please log in to view your contacts");
        setContacts([]);
        setTotalPages(1);
        setTotalCount(0);
        setLoading(false);
        
        // Redirect to login after 3 seconds
        setTimeout(() => {
          window.location.href = "/login";
        }, 3000);
        return;
      }
      
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }
      
      const data = await res.json();
      setContacts(data.data || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalCount(data.pagination?.total || data.data?.length || 0);
    } catch (error: any) {
      console.error("Failed to load contacts:", error);
      setError(error.message || "Failed to load contacts");
      setContacts([]);
      setTotalPages(1);
      setTotalCount(0);
    }
    setLoading(false);
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadContacts();
  }, [loadContacts]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [search, statusFilter]);

  const handleSave = async (formData: Record<string, string>) => {
    const method = editingContact ? "PUT" : "POST";
    const url = editingContact ? `/api/contacts/${editingContact.id}` : "/api/contacts";

    await fetch(url, {
      method,
      headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    setShowModal(false);
    setEditingContact(null);
    loadContacts();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this contact?")) return;
    await fetch(`/api/contacts/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    loadContacts();
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Delete ${selectedIds.size} contact${selectedIds.size > 1 ? "s" : ""}?`)) return;
    await Promise.all(
      Array.from(selectedIds).map((id) =>
        fetch(`/api/contacts/${id}`, { method: "DELETE", headers: getAuthHeaders() })
      )
    );
    setSelectedIds(new Set());
    loadContacts();
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === contacts.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(contacts.map((c) => c.id)));
    }
  };

  const allSelected = contacts.length > 0 && selectedIds.size === contacts.length;

  /* ── Loading ──────────────────────────────────────────────── */
  if (loading) {
    return <LoadingSkeleton />;
  }

  /* ── Render ───────────────────────────────────────────────── */
  const startItem = totalCount === 0 ? 0 : (page - 1) * 20 + 1;
  const endItem = Math.min(page * 20, totalCount);

  return (
    <div>
      {/* ─── Page Header ──────────────────────────────────── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: "var(--text)", marginBottom: 8, lineHeight: 1.2 }}>
            Contacts
          </h1>
          <p style={{ fontSize: 15, color: "var(--text-secondary)", margin: 0 }}>
            Manage your contacts and relationships
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditingContact(null);
            setShowModal(true);
          }}
        >
          <PlusIcon />
          Add Contact
        </button>
      </div>

      {/* ─── Search & Filters ─────────────────────────────── */}
      <div className="card mb-6" style={{ padding: "var(--space-4) var(--space-6)" }}>
        <div className="flex gap-3 items-center" style={{ flexWrap: "wrap" }}>
          {/* Search input with icon */}
          <div
            style={{
              flex: 1,
              minWidth: 200,
              position: "relative",
              display: "flex",
              alignItems: "center",
            }}
          >
            <span
              style={{
                position: "absolute",
                left: 12,
                color: "var(--text-muted)",
                display: "flex",
                alignItems: "center",
                pointerEvents: "none",
              }}
            >
              <SearchIcon />
            </span>
            <input
              type="search"
              className="input-field"
              placeholder="Search contacts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 36 }}
            />
          </div>

          {/* Status filter */}
          <select
            className="input-field"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 160, flexShrink: 0 }}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ─── Bulk Actions Bar ─────────────────────────────── */}
      {selectedIds.size > 0 && (
        <div
          className="card"
          style={{
            padding: "var(--space-3) var(--space-6)",
            marginBottom: "var(--space-4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "var(--accent-light)",
            borderColor: "var(--accent)",
          }}
        >
          <span style={{ fontSize: 14, fontWeight: 500, color: "var(--text)" }}>
            {selectedIds.size} contact{selectedIds.size > 1 ? "s" : ""} selected
          </span>
          <div className="flex gap-2">
            <button
              className="btn btn-sm"
              style={{
                background: "var(--error)",
                color: "white",
                border: "none",
              }}
              onClick={handleBulkDelete}
            >
              <TrashIcon />
              Delete
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setSelectedIds(new Set())}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* ─── Error Message ────────────────────────────────── */}
      {error && (
        <div className="card" style={{ marginBottom: 16, borderColor: "#ef4444", backgroundColor: "#fef2f2" }}>
          <div style={{ padding: 16 }}>
            <div style={{ color: "#dc2626", fontWeight: 600, marginBottom: 8 }}>
              ⚠️ Error
            </div>
            <div style={{ color: "#7f1d1d", marginBottom: 12 }}>
              {error}
            </div>
            {error.includes("log in") && (
              <button
                className="btn btn-primary"
                onClick={() => {
                  window.location.href = "/login";
                }}
              >
                Go to Login
              </button>
            )}
          </div>
        </div>
      )}

      {/* ─── Table / Empty State ──────────────────────────── */}
      {contacts.length === 0 && !error ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <div className="empty-state-title">No contacts yet</div>
            <div className="empty-state-description">
              Add your first contact to start building your CRM.
            </div>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditingContact(null);
                setShowModal(true);
              }}
            >
              <PlusIcon />
              Add Contact
            </button>
          </div>
        </div>
      ) : (
        <div className="table-container" style={{ overflowX: "auto" }}>
          <table className="table" style={{ minWidth: 700 }}>
            <thead>
              <tr>
                <th style={{ width: 40, padding: "var(--space-3) var(--space-2)" }}>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    style={{ width: 16, height: 16, cursor: "pointer", accentColor: "var(--accent)" }}
                    aria-label="Select all contacts"
                  />
                </th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Company</th>
                <th>Status</th>
                <th style={{ width: 100, textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((contact) => (
                <tr
                  key={contact.id}
                  style={{
                    height: 48,
                    background: selectedIds.has(contact.id) ? "var(--accent-subtle)" : undefined,
                  }}
                >
                  <td style={{ padding: "var(--space-3) var(--space-2)" }}>
                    <input
                      type="checkbox"
                      checked={selectedIds.has(contact.id)}
                      onChange={() => toggleSelect(contact.id)}
                      style={{ width: 16, height: 16, cursor: "pointer", accentColor: "var(--accent)" }}
                      aria-label={`Select ${contact.firstName || ""} ${contact.lastName || ""}`}
                    />
                  </td>
                  <td>
                    <Link
                      href={`/contacts/${contact.id}`}
                      style={{
                        color: "var(--text)",
                        textDecoration: "none",
                        fontWeight: 500,
                        display: "flex",
                        alignItems: "center",
                        gap: "var(--space-3)",
                      }}
                    >
                      {/* Avatar initials */}
                      <span
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: "50%",
                          background: "var(--accent-subtle)",
                          color: "var(--accent)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 12,
                          fontWeight: 600,
                          flexShrink: 0,
                        }}
                      >
                        {(contact.firstName?.[0] || "") + (contact.lastName?.[0] || "")}
                      </span>
                      {contact.firstName} {contact.lastName}
                    </Link>
                  </td>
                  <td style={{ color: "var(--text-secondary)" }}>{contact.email}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{contact.phone || "—"}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{contact.company || "—"}</td>
                  <td>
                    <span className={`badge ${getStatusBadge(contact.status)}`}>
                      {capitalize(contact.status)}
                    </span>
                  </td>
                  <td style={{ textAlign: "right" }}>
                    <div className="flex gap-2" style={{ justifyContent: "flex-end" }}>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setEditingContact(contact);
                          setShowModal(true);
                        }}
                        aria-label="Edit contact"
                        style={{ padding: "var(--space-1) var(--space-2)" }}
                      >
                        <EditIcon />
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleDelete(contact.id)}
                        aria-label="Delete contact"
                        style={{ color: "var(--error)", padding: "var(--space-1) var(--space-2)" }}
                      >
                        <TrashIcon />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ─── Pagination ───────────────────────────────────── */}
      {totalPages > 1 && (
        <div className="pagination">
          <button
            className="page-btn"
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            ← Previous
          </button>
          <span
            style={{
              padding: "8px 16px",
              color: "var(--text-secondary)",
              fontSize: 13,
              display: "flex",
              alignItems: "center",
            }}
          >
            Page {page} of {totalPages}
            {totalCount > 0 && (
              <span style={{ marginLeft: 8, color: "var(--text-muted)" }}>
                ({startItem}–{endItem} of {totalCount})
              </span>
            )}
          </span>
          <button
            className="page-btn"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Next →
          </button>
        </div>
      )}

      {/* ─── Modal ────────────────────────────────────────── */}
      {showModal && (
        <ContactModal
          contact={editingContact}
          onClose={() => {
            setShowModal(false);
            setEditingContact(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

/* ─── Contact Modal ───────────────────────────────────────────── */

function ContactModal({
  contact,
  onClose,
  onSave,
}: {
  contact: Contact | null;
  onClose: () => void;
  onSave: (data: Record<string, string>) => void;
}) {
  const [form, setForm] = useState({
    firstName: contact?.firstName || "",
    lastName: contact?.lastName || "",
    email: contact?.email || "",
    phone: contact?.phone || "",
    company: contact?.company || "",
    status: contact?.status || "active",
  });

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {/* Modal header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 24,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600, color: "var(--text)" }}>
            {contact ? "Edit Contact" : "New Contact"}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-muted)",
              padding: 4,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "var(--radius-sm)",
              transition: "all var(--duration) var(--ease)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "var(--surface-hover)";
              e.currentTarget.style.color = "var(--text)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "none";
              e.currentTarget.style.color = "var(--text-muted)";
            }}
          >
            <CloseIcon />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave(form);
          }}
        >
          {/* Name fields — 2 column grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 16,
              marginBottom: 0,
            }}
          >
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label">First Name</label>
              <input
                className="input-field"
                value={form.firstName}
                onChange={(e) => updateField("firstName", e.target.value)}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label">Last Name</label>
              <input
                className="input-field"
                value={form.lastName}
                onChange={(e) => updateField("lastName", e.target.value)}
              />
            </div>
          </div>

          {/* Email — full width */}
          <div className="form-group">
            <label className="form-label">Email *</label>
            <input
              type="email"
              required
              className="input-field"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
            />
          </div>

          {/* Phone & Company — 2 column grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 16,
              marginBottom: 0,
            }}
          >
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label">Phone</label>
              <input
                className="input-field"
                value={form.phone}
                onChange={(e) => updateField("phone", e.target.value)}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 16 }}>
              <label className="form-label">Company</label>
              <input
                className="input-field"
                value={form.company}
                onChange={(e) => updateField("company", e.target.value)}
              />
            </div>
          </div>

          {/* Status */}
          <div className="form-group">
            <label className="form-label">Status</label>
            <select
              className="input-field"
              value={form.status}
              onChange={(e) => updateField("status", e.target.value)}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="lead">Lead</option>
              <option value="customer">Customer</option>
            </select>
          </div>

          {/* Actions */}
          <div
            className="flex gap-3"
            style={{ justifyContent: "flex-end", marginTop: 24, paddingTop: 16, borderTop: "1px solid var(--border)" }}
          >
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {contact ? "Save Changes" : "Create Contact"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ─── Page export ─────────────────────────────────────────────── */

export default function Page() {
  return (
    <AppLayout>
      <ErrorBoundary>
        <ContactsPage />
      </ErrorBoundary>
    </AppLayout>
  );
}