"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";

interface Company {
  id: string;
  name: string;
  domain?: string;
  industry?: string;
  size?: string;
  description?: string;
  createdAt: string;
  contacts?: Array<{ id: string; firstName?: string; lastName?: string; email?: string }>;
  deals?: Array<{ id: string; title: string; amount?: string; stage?: { name: string } }>;
}

function CompanyDetail() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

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

  if (loading) return <p>Loading...</p>;
  if (notFound || !company) {
    return (
      <div>
        <p style={{ color: "var(--text-muted)" }}>Company not found.</p>
        <Link href="/companies" style={{ color: "#ff4800" }}>← Back to Companies</Link>
      </div>
    );
  }

  return (
    <div>
      <Link href="/companies" style={{ color: "var(--text-muted)", textDecoration: "none", fontSize: 14 }}>← Back to Companies</Link>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", margin: "16px 0 24px" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>{company.name}</h1>
          <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>
            {company.industry || "No industry"}
            {company.size ? ` · ${company.size} employees` : ""}
          </p>
        </div>
        <button className="btn-secondary" onClick={handleDelete} style={{ color: "#ef4444" }}>Delete</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16, marginBottom: 24 }}>
        <div className="card">
          <h3 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 600 }}>Details</h3>
          <dl style={{ margin: 0, fontSize: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
              <dt style={{ color: "var(--text-muted)" }}>Domain</dt>
              <dd style={{ margin: 0 }}>{company.domain || "—"}</dd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
              <dt style={{ color: "var(--text-muted)" }}>Industry</dt>
              <dd style={{ margin: 0 }}>{company.industry || "—"}</dd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
              <dt style={{ color: "var(--text-muted)" }}>Size</dt>
              <dd style={{ margin: 0 }}>{company.size || "—"}</dd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
              <dt style={{ color: "var(--text-muted)" }}>Created</dt>
              <dd style={{ margin: 0 }}>{new Date(company.createdAt).toLocaleDateString()}</dd>
            </div>
          </dl>
        </div>

        <div className="card">
          <h3 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 600 }}>Contacts ({company.contacts?.length ?? 0})</h3>
          {!company.contacts?.length ? (
            <p style={{ color: "var(--text-muted)", fontSize: 14 }}>No contacts linked</p>
          ) : (
            <ul style={{ listStyle: "none", padding: 0, margin: 0, fontSize: 14 }}>
              {company.contacts.map((c) => (
                <li key={c.id} style={{ padding: "6px 0", borderBottom: "1px solid var(--border)" }}>
                  <Link href={`/contacts/${c.id}`} style={{ color: "#ff4800", textDecoration: "none" }}>
                    {`${c.firstName ?? ""} ${c.lastName ?? ""}`.trim() || c.email}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card">
        <h3 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 600 }}>Deals ({company.deals?.length ?? 0})</h3>
        {!company.deals?.length ? (
          <p style={{ color: "var(--text-muted)", fontSize: 14 }}>No deals linked</p>
        ) : (
          <table className="crm-table">
            <thead><tr><th>TITLE</th><th>STAGE</th><th>AMOUNT</th></tr></thead>
            <tbody>
              {company.deals.map((d) => (
                <tr key={d.id}>
                  <td><Link href={`/deals/${d.id}`} style={{ color: "#ff4800", textDecoration: "none" }}>{d.title}</Link></td>
                  <td>{d.stage?.name || "—"}</td>
                  <td>{d.amount ? `$${Number(d.amount).toLocaleString()}` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <ErrorBoundary>
      <AppLayout><CompanyDetail /></AppLayout>
    </ErrorBoundary>
  );
}
