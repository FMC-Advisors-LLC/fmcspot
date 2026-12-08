"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";

export default function NewCampaignPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [type, setType] = useState("email");
  const [status, setStatus] = useState("draft");
  const [budget, setBudget] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/campaigns", {
        method: "POST",
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({
          name, type, status,
          budget: budget || null,
          startDate: startDate || null,
          endDate: endDate || null,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      router.push("/campaigns");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create campaign");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div style={{ maxWidth: 600, margin: "40px auto", padding: "0 24px" }}>
        <Link href="/campaigns" style={{ color: "#316ba2", fontSize: 13 }}>← Back to Campaigns</Link>
        <h1 style={{ fontSize: 24, fontWeight: 600, margin: "16px 0 24px" }}>New Campaign</h1>

        {error && <p style={{ color: "#dc2626", marginBottom: 16 }}>⚠️ {error}</p>}

        <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 500 }}>Name *</span>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required style={{ padding: "8px 12px", border: "1px solid #e3e7ec", borderRadius: 8, fontSize: 14 }} />
          </label>

          <div style={{ display: "flex", gap: 16 }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>Type</span>
              <select value={type} onChange={(e) => setType(e.target.value)} style={{ padding: "8px 12px", border: "1px solid #e3e7ec", borderRadius: 8, fontSize: 14 }}>
                <option value="email">Email</option>
                <option value="social">Social</option>
                <option value="paid">Paid</option>
                <option value="event">Event</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>Status</span>
              <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ padding: "8px 12px", border: "1px solid #e3e7ec", borderRadius: 8, fontSize: 14 }}>
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="completed">Completed</option>
              </select>
            </label>
          </div>

          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: 13, fontWeight: 500 }}>Budget</span>
            <input type="number" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="0" style={{ padding: "8px 12px", border: "1px solid #e3e7ec", borderRadius: 8, fontSize: 14 }} />
          </label>

          <div style={{ display: "flex", gap: 16 }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>Start Date</span>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ padding: "8px 12px", border: "1px solid #e3e7ec", borderRadius: 8, fontSize: 14 }} />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>End Date</span>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ padding: "8px 12px", border: "1px solid #e3e7ec", borderRadius: 8, fontSize: 14 }} />
            </label>
          </div>

          <div style={{ display: "flex", gap: 12, marginTop: 8 }}>
            <button type="submit" disabled={saving} style={{ padding: "10px 24px", background: "#316ba2", color: "#fff", border: "none", borderRadius: 8, fontSize: 14, fontWeight: 500, cursor: "pointer" }}>
              {saving ? "Saving…" : "Create Campaign"}
            </button>
            <Link href="/campaigns" style={{ padding: "10px 24px", background: "#f3f4f6", color: "#34404b", borderRadius: 8, fontSize: 14, fontWeight: 500, textDecoration: "none", display: "inline-flex", alignItems: "center" }}>
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}
