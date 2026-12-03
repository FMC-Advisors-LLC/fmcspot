"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Contact {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  company?: string;
  status: string;
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/contacts?page=${page}&limit=20&search=${encodeURIComponent(search)}`)
      .then((r) => r.json())
      .then((data) => { setContacts(data.data || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [page, search]);

  return (
    <div style={{ padding: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>Contacts</h1>
        <Link href="/contacts/new" style={{
          background: "#ff7a59", color: "#fff", padding: "10px 20px", borderRadius: 8,
          textDecoration: "none", fontWeight: 500, fontSize: 14,
        }}>+ New Contact</Link>
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="Search contacts..."
        value={search}
        onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        style={{
          width: "100%", padding: 12, borderRadius: 8, border: "1px solid var(--border)",
          background: "var(--card-bg)", color: "var(--foreground)", fontSize: 14, marginBottom: 16,
        }}
      />

      {loading ? (
        <p>Loading...</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid var(--border)" }}>
              <th style={{ textAlign: "left", padding: "12px 8px", fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>NAME</th>
              <th style={{ textAlign: "left", padding: "12px 8px", fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>EMAIL</th>
              <th style={{ textAlign: "left", padding: "12px 8px", fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>PHONE</th>
              <th style={{ textAlign: "left", padding: "12px 8px", fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>COMPANY</th>
              <th style={{ textAlign: "left", padding: "12px 8px", fontSize: 12, color: "var(--text-muted)", fontWeight: 600 }}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((c) => (
              <tr key={c.id} style={{ borderBottom: "1px solid var(--border)" }}>
                <td style={{ padding: "12px 8px" }}>
                  <Link href={`/contacts/${c.id}`} style={{ color: "#ff7a59", textDecoration: "none", fontWeight: 500 }}>
                    {c.firstName && c.lastName ? `${c.firstName} ${c.lastName}` : c.email || "—"}
                  </Link>
                </td>
                <td style={{ padding: "12px 8px", color: "var(--text-muted)" }}>{c.email || "—"}</td>
                <td style={{ padding: "12px 8px", color: "var(--text-muted)" }}>{c.phone || "—"}</td>
                <td style={{ padding: "12px 8px", color: "var(--text-muted)" }}>{c.company || "—"}</td>
                <td style={{ padding: "12px 8px" }}>
                  <span style={{
                    display: "inline-block", padding: "2px 8px", borderRadius: 99, fontSize: 11, fontWeight: 500,
                    background: c.status === "active" ? "#dcfce7" : "#f3f4f6",
                    color: c.status === "active" ? "#166534" : "var(--text-muted)",
                  }}>{c.status}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Pagination */}
      <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 24 }}>
        <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} style={{ padding: "6px 12px" }}>← Prev</button>
        <span style={{ padding: "6px 12px" }}>Page {page}</span>
        <button onClick={() => setPage((p) => p + 1)} style={{ padding: "6px 12px" }}>Next →</button>
      </div>
    </div>
  );
}
