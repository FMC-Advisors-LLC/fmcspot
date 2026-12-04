"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";

interface Contact {
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  company?: string;
  status?: string;
}

function EditContact() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const [form, setForm] = useState<Contact | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    fetch(`/api/contacts/${id}`, { headers: getAuthHeaders() })
      .then(async (res) => {
        if (res.ok) setForm(await res.json());
        else setError("Contact not found");
      })
      .catch(() => setError("Could not load the contact"))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError("");
    const res = await fetch(`/api/contacts/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({
        email: form.email,
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone,
        company: form.company,
        status: form.status,
      }),
    });
    setSaving(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Could not save the contact");
      return;
    }
    router.push(`/contacts/${id}`);
  };

  if (loading) return <p>Loading...</p>;
  if (!form) {
    return (
      <div>
        <p style={{ color: "var(--text-muted)" }}>{error || "Contact not found."}</p>
        <Link href="/contacts" style={{ color: "#ff4800" }}>← Back to Contacts</Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 560 }}>
      <Link href={`/contacts/${id}`} style={{ color: "var(--text-muted)", textDecoration: "none", fontSize: 14 }}>← Back to Contact</Link>
      <h1 style={{ margin: "16px 0 24px", fontSize: 28, fontWeight: 700 }}>Edit Contact</h1>

      {error && <p style={{ color: "#ef4444", marginBottom: 12 }}>{error}</p>}

      <form onSubmit={handleSubmit} className="card">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
          <div>
            <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>First Name</label>
            <input className="input-field" value={form.firstName || ""} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
          </div>
          <div>
            <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Last Name</label>
            <input className="input-field" value={form.lastName || ""} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Email *</label>
          <input required type="email" className="input-field" value={form.email || ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
          <div>
            <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Phone</label>
            <input className="input-field" value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Company</label>
            <input className="input-field" value={form.company || ""} onChange={(e) => setForm({ ...form, company: e.target.value })} />
          </div>
        </div>

        <div style={{ marginBottom: 24 }}>
          <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Status</label>
          <select className="input-field" value={form.status || "active"} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="lead">Lead</option>
            <option value="customer">Customer</option>
          </select>
        </div>

        <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
          <Link href={`/contacts/${id}`} className="btn-secondary" style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}>Cancel</Link>
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </div>
  );
}

export default function Page() {
  return (
    <ErrorBoundary>
      <AppLayout><EditContact /></AppLayout>
    </ErrorBoundary>
  );
}
