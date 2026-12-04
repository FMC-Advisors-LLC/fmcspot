"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";

interface Company { id: string; name: string; domain?: string; industry?: string; size?: string }

function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [error, setError] = useState("");

  useEffect(() => { loadCompanies(); }, [page, search]);

  const loadCompanies = async () => {
    setLoading(true);
    let url = `/api/companies?page=${page}&limit=20`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    const res = await fetch(url, { headers: getAuthHeaders() });
    const data = await res.json();
    setCompanies(data.data || []);
    setTotalPages(data.pagination?.totalPages || 1);
    setLoading(false);
  };

  const handleSave = async (form: any) => {
    setError("");
    const isEdit = Boolean(editingCompany);
    const res = await fetch(isEdit ? `/api/companies/${editingCompany!.id}` : "/api/companies", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Could not save the company");
      return;
    }
    setShowModal(false);
    setEditingCompany(null);
    loadCompanies();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this company?")) return;
    await fetch(`/api/companies/${id}`, { method: "DELETE", headers: getAuthHeaders() });
    loadCompanies();
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>Companies</h1>
        <button className="btn-primary" onClick={() => { setEditingCompany(null); setShowModal(true); }}>+ New Company</button>
      </div>

      {error && <p style={{ color: "#ef4444", marginBottom: 12 }}>{error}</p>}

      <input type="text" placeholder="Search companies..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="input-field" style={{ maxWidth: 300, marginBottom: 16 }} />

      {loading ? <p>Loading...</p> : (
        <div className="card">
          <table className="crm-table">
            <thead><tr><th>NAME</th><th>DOMAIN</th><th>INDUSTRY</th><th>SIZE</th><th></th></tr></thead>
            <tbody>
              {companies.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: "center", padding: 48, color: "var(--text-muted)" }}>No companies found. Create your first company!</td></tr>
              ) : companies.map((c) => (
                <tr key={c.id}>
                  <td><Link href={`/companies/${c.id}`} style={{ color: "#ff4800", textDecoration: "none", fontWeight: 500 }}>{c.name}</Link></td>
                  <td>{c.domain ? <a href={`https://${c.domain}`} target="_blank" rel="noreferrer">{c.domain}</a> : "—"}</td>
                  <td>{c.industry || "—"}</td>
                  <td>{c.size || "—"}</td>
                  <td>
                    <button onClick={() => { setEditingCompany(c); setShowModal(true); }} aria-label="Edit company" style={{ background: "none", border: "none", cursor: "pointer", color: "#6b7280", marginRight: 8 }}>✏️</button>
                    <button onClick={() => handleDelete(c.id)} aria-label="Delete company" style={{ background: "none", border: "none", cursor: "pointer", color: "#ef4444" }}>🗑️</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="pagination">
        <button className="page-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Prev</button>
        <span style={{ padding: "6px 12px", fontSize: 13 }}>Page {page}</span>
        <button className="page-btn" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next →</button>
      </div>

      {showModal && (
        <CompanyModal company={editingCompany} onClose={() => { setShowModal(false); setEditingCompany(null); }} onSave={handleSave} />
      )}
    </div>
  );
}

export default function Page() {
  return (
    <ErrorBoundary>
      <AppLayout><CompaniesPage /></AppLayout>
    </ErrorBoundary>
  );
}

function CompanyModal({ company, onClose, onSave }: { company: any; onClose: () => void; onSave: (data: any) => void }) {
  const [form, setForm] = useState({
    name: company?.name || "",
    domain: company?.domain || "",
    industry: company?.industry || "",
    size: company?.size || "",
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ margin: "0 0 24px", fontSize: 20, fontWeight: 600 }}>{company ? "Edit Company" : "New Company"}</h2>
        <form onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
          <div style={{ marginBottom: 16, textAlign: "left" }}>
            <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Name *</label>
            <input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div style={{ textAlign: "left" }}>
              <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Domain</label>
              <input className="input-field" placeholder="acme.com" value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} />
            </div>
            <div style={{ textAlign: "left" }}>
              <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Industry</label>
              <input className="input-field" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
            </div>
          </div>
          <div style={{ marginBottom: 24, textAlign: "left" }}>
            <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Size</label>
            <select className="input-field" value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })}>
              <option value="">Not set</option>
              <option value="1-10">1-10</option>
              <option value="11-50">11-50</option>
              <option value="51-200">51-200</option>
              <option value="201-500">201-500</option>
              <option value="500+">500+</option>
            </select>
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}
