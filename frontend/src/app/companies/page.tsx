"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";

interface Company { id: string; name: string; domain?: string; industry?: string; size?: string }

function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => { loadCompanies(); }, [page, search]);

  const loadCompanies = async () => {
    setLoading(true);
    let url = `/api/companies?page=${page}&limit=20`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    const res = await fetch(url);
    const data = await res.json();
    setCompanies(data.data || []);
    setTotalPages(data.pagination?.totalPages || 1);
    setLoading(false);
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>Companies</h1>
        <button className="btn-primary" onClick={() => alert("Coming soon — company creation form")}>+ New Company</button>
      </div>

      <input type="text" placeholder="Search companies..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="input-field" style={{ maxWidth: 300, marginBottom: 16 }} />

      {loading ? <p>Loading...</p> : (
        <div className="card">
          <table className="crm-table">
            <thead><tr><th>NAME</th><th>DOMAIN</th><th>INDUSTRY</th><th>SIZE</th></tr></thead>
            <tbody>
              {companies.length === 0 ? (
                <tr><td colSpan={4} style={{ textAlign: "center", padding: 48, color: "var(--text-muted)" }}>No companies found.</td></tr>
              ) : companies.map((c) => (
                <tr key={c.id}>
                  <td><Link href={`/companies/${c.id}`} style={{ color: "#ff4800", textDecoration: "none", fontWeight: 500 }}>{c.name}</Link></td>
                  <td>{c.domain ? <a href={`https://${c.domain}`} target="_blank" rel="noreferrer">{c.domain}</a> : "—"}</td>
                  <td>{c.industry || "—"}</td>
                  <td>{c.size || "—"}</td>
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
