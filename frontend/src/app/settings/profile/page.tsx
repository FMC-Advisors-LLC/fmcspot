"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";

interface Profile {
  id: string;
  email: string;
  name?: string;
  role?: string;
  avatarUrl?: string | null;
  isEmailVerified?: boolean;
  createdAt?: string;
}

function ProfileSettings() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState({ name: "", avatarUrl: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me", { headers: getAuthHeaders() })
      .then(async (res) => {
        if (res.ok) {
          const data: Profile = await res.json();
          setProfile(data);
          setForm({ name: data.name || "", avatarUrl: data.avatarUrl || "" });
        }
      })
      .catch(() => setError("Could not load your profile"))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    const res = await fetch("/api/auth/me", {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ name: form.name, avatarUrl: form.avatarUrl }),
    });
    setSaving(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Could not save your profile");
      return;
    }
    const updated: Profile = await res.json();
    setProfile(updated);
    setMessage("Profile saved.");
  };

  if (loading) return <p>Loading...</p>;
  if (!profile) {
    return <p style={{ color: "var(--text-muted)" }}>{error || "Could not load your profile."}</p>;
  }

  return (
    <div style={{ maxWidth: 560 }}>
      <h1 style={{ margin: "0 0 24px", fontSize: 28, fontWeight: 700 }}>Profile Settings</h1>

      {message && <p style={{ color: "#10b981", marginBottom: 12 }}>{message}</p>}
      {error && <p style={{ color: "#ef4444", marginBottom: 12 }}>{error}</p>}

      <form onSubmit={handleSubmit} className="card">
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Name</label>
          <input className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Email</label>
          <input className="input-field" value={profile.email} disabled style={{ opacity: 0.6, cursor: "not-allowed" }} />
          <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--text-muted)" }}>
            {profile.isEmailVerified ? "✓ Verified" : "Not verified — check your inbox for the verification link."}
          </p>
        </div>

        <div style={{ marginBottom: 24 }}>
          <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Avatar URL</label>
          <input className="input-field" placeholder="https://…" value={form.avatarUrl} onChange={(e) => setForm({ ...form, avatarUrl: e.target.value })} />
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
            {profile.role ? `Role: ${profile.role}` : ""}
          </span>
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Save Changes"}</button>
        </div>
      </form>
    </div>
  );
}

export default function Page() {
  return (
    <ErrorBoundary>
      <AppLayout><ProfileSettings /></AppLayout>
    </ErrorBoundary>
  );
}
