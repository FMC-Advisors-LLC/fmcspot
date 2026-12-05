"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { FormSection, FormField, FormGrid, FormActions, FormError, FormSuccess } from "@/components/forms";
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
    <div style={{ padding: 24, maxWidth: 800 }}>
      <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 8, color: "#111827" }}>Profile Settings</h1>
      <p style={{ fontSize: 14, color: "#6b7280", marginBottom: 24 }}>Manage your account information and preferences</p>

      {error && <FormError message={error} onDismiss={() => setError("")} />}
      {message && <FormSuccess message={message} onDismiss={() => setMessage("")} />}

      <form onSubmit={handleSubmit}>
        <FormSection title="Personal Information" description="Update your name and profile picture">
          <FormGrid columns={1}>
            <FormField
              label="Full Name"
              name="name"
              type="text"
              value={form.name}
              onChange={(value) => setForm({ ...form, name: value })}
              placeholder="Enter your full name"
              helpText="This name will be displayed to other users"
            />
            <FormField
              label="Avatar URL"
              name="avatarUrl"
              type="url"
              value={form.avatarUrl}
              onChange={(value) => setForm({ ...form, avatarUrl: value })}
              placeholder="https://example.com/avatar.jpg"
              helpText="Enter a URL to your profile picture"
            />
          </FormGrid>
        </FormSection>

        <FormSection title="Account Information" description="Your account details and verification status">
          <FormGrid columns={1}>
            <FormField
              label="Email Address"
              name="email"
              type="email"
              value={profile.email}
              onChange={() => {}}
              disabled
              helpText={profile.isEmailVerified ? "✓ Verified" : "Not verified — check your inbox for the verification link."}
            />
          </FormGrid>
        </FormSection>

        <FormActions>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving}
            style={{ opacity: saving ? 0.7 : 1 }}
          >
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </FormActions>

        {profile.role && (
          <div style={{ marginTop: 16, fontSize: 12, color: "#6b7280" }}>
            Role: {profile.role}
          </div>
        )}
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
