"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";
import ErrorBoundary from "@/components/ui/ErrorBoundary";

interface Contact { id: string; email: string; firstName?: string; lastName?: string; phone?: string; company?: string; status: string }

function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);

  useEffect(() => { loadContacts(); }, [page, search, statusFilter]);

  const loadContacts = async () => {
    setLoading(true);
    let url = `/api/contacts?page=${page}&limit=20`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    if (statusFilter) url += `&status=${statusFilter}`;

    const res = await fetch(url, { headers: getAuthHeaders() });
    const data = await res.json();
    setContacts(data.data || []);
    setTotalPages(data.pagination?.totalPages || 1);
    setLoading(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this contact?")) return;
    await fetch(`/api/contacts/${id}`, { method: "DELETE", headers: getAuthHeaders() });
    loadContacts();
  };

  const handleSave = async (data: any) => {
    const url = editingContact ? `/api/contacts/${editingContact.id}` : "/api/contacts";
    const method = editingContact ? "PUT" : "POST";
    const res = await fetch(url, { method, headers: { ...getAuthHeaders(), "Content-Type": "application/json" }, body: JSON.stringify(data) });

    if (res.ok) {
      setShowModal(false);
      setEditingContact(null);
      loadContacts();
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>Contacts</h1>
        <button className="btn-primary" onClick={() => { setEditingContact(null); setShowModal(true); }}>+ New Contact</button>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <input type="text" placeholder="Search contacts..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="input-field" style={{ maxWidth: 300 }} />
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="input-field" style={{ maxWidth: 160 }}>
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="lead">Lead</option>
          <option value="customer">Customer</option>
        </select>
      </div>

      {/* Table */}
      {loading ? <p>Loading...</p> : (
        <div style={{ background: "var(--card-bg)", borderRadius: 12, border: "1px solid var(--border)", overflow: "hidden" }}>
          <table className="crm-table">
            <thead><tr><th>NAME</th><th>EMAIL</th><th>PHONE</th><th>COMPANY</th><th>STATUS</th><th></th></tr></thead>
            <tbody>
              {contacts.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: "center", padding: 48, color: "var(--text-muted)" }}>No contacts found. Create your first contact!</td></tr>
              ) : contacts.map((c) => (
                <tr key={c.id}>
                  <td><Link href={`/contacts/${c.id}`} style={{ color: "#ff4800", textDecoration: "none", fontWeight: 500 }}>{c.firstName && c.lastName ? `${c.firstName} ${c.lastName}` : c.email || "—"}</Link></td>
                  <td style={{ color: "var(--text-muted)" }}>{c.email || "—"}</td>
                  <td style={{ color: "var(--text-muted)" }}>{c.phone || "—"}</td>
                  <td style={{ color: "var(--text-muted)" }}>{c.company || "—"}</td>
                  <td><span className={`badge-${c.status}`} style={{ display: "inline-block", padding: "2px 8px", borderRadius: 99, fontSize: 11, fontWeight: 500 }}>{c.status}</span></td>
                  <td>
                    <button onClick={() => { setEditingContact(c); setShowModal(true); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#6b7280", marginRight: 8 }}>✏️</button>
                    <button onClick={() => handleDelete(c.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#ef4444" }}>🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      <div className="pagination">
        <button className="page-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Prev</button>
        <span style={{ padding: "6px 12px", fontSize: 13 }}>Page {page}</span>
        <button className="page-btn" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next →</button>
      </div>

      {/* Modal */}
      {showModal && (
        <ContactModal contact={editingContact} onClose={() => setShowModal(false)} onSave={handleSave} />
      )}
    </div>
  );
}

export default function Page() {
  return (
    <ErrorBoundary>
      <AppLayout><ContactsPage /></AppLayout>
    </ErrorBoundary>
  );
}

function ContactModal({ contact, onClose, onSave }: { contact: any; onClose: () => void; onSave: (data: any) => void }) {
  const [form, setForm] = useState({ firstName: contact?.firstName || "", lastName: contact?.lastName || "", email: contact?.email || "", phone: contact?.phone || "", company: contact?.company || "", status: contact?.status || "active" });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ margin: "0 0 24px", fontSize: 20, fontWeight: 600 }}>{contact ? "Edit Contact" : "New Contact"}</h2>
        <form onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div style={{ textAlign: "left" }}><label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>First Name</label><input className="input-field" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></div>
            <div style={{ textAlign: "left" }}><label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Last Name</label><input className="input-field" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></div>
          </div>
          <div style={{ marginBottom: 16, textAlign: "left" }}><label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Email *</label><input type="email" required className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div style={{ textAlign: "left" }}><label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Phone</label><input className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div style={{ textAlign: "left" }}><label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Company</label><input className="input-field" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></div>
          </div>
          <div style={{ marginBottom: 24, textAlign: "left" }}><label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Status</label><select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}><option value="active">Active</option><option value="inactive">Inactive</option><option value="lead">Lead</option><option value="customer">Customer</option></select></div>
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}
