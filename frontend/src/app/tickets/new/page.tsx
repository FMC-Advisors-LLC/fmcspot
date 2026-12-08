"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";

export default function NewTicketPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState("open");
  const [priority, setPriority] = useState("medium");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ title, description: description || null, status, priority }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      router.push("/tickets");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create ticket");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div style={{ maxWidth: 600, margin: "40px auto", padding: "0 24px" }}>
        <Link href="/tickets" style={{ color: "#316ba2", fontSize: 13 }}>← Back to Tickets</Link>
        <h1 style={{ fontSize: 24, fontWeight: 600, margin: "16px 0 24px" }}>New Ticket</h1>

        {error && <p style={{ color: "#dc2626", marginBottom: 16 }}>⚠️ {error}</p>}

        <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 500 }}>Title *</span>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required style={{ padding: "8px 12px", border: "1px solid #e3e7ec", borderRadius: 8, fontSize: 14 }} />
          </label>

          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 500 }}>Description</span>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} style={{ padding: "8px 12px", border: "1px solid #e3e7ec", borderRadius: 8, fontSize: 14, resize: "vertical" }} />
          </label>

          <div style={{ display: "flex", gap: 16 }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>Status</span>
              <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ padding: "8px 12px", border: "1px solid #e3e7ec", borderRadius: 8, fontSize: 14 }}>
                <option value="open">Open</option>
                <option value="pending">Pending</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>Priority</span>
              <select value={priority} onChange={(e) => setPriority(e.target.value)} style={{ padding: "8px 12px", border: "1px solid #e3e7ec", borderRadius: 8, fontSize: 14 }}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>
          </div>

          <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
            <button type="submit" disabled={saving} style={{ padding: "10px 24px", background: "#316ba2", color: "#fff", border: "none", borderRadius: 8, fontSize: 14, fontWeight: 500, cursor: "pointer" }}>
              {saving ? "Saving…" : "Create Ticket"}
            </button>
            <Link href="/tickets" style={{ padding: "10px 24px", background: "#f3f4f6", color: "#34404b", borderRadius: 8, fontSize: 14, fontWeight: 500, textDecoration: "none", display: "inline-flex", alignItems: "center" }}>
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
