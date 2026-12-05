"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { FormSection, FormField, FormGrid, FormActions, FormError, FormSuccess } from "@/components/forms";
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
    <div style={{ padding: 24, maxWidth: 800 }}>
      <Link href={`/contacts/${id}`} style={{ color: "#6b7280", textDecoration: "none", fontSize: 14, display: "inline-flex", alignItems: "center", gap: 4, marginBottom: 16 }}>
        ← Back to Contact
      </Link>
      <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 8, color: "#111827" }}>Edit Contact</h1>
      <p style={{ fontSize: 14, color: "#6b7280", marginBottom: 24 }}>Update contact information</p>

      {error && <FormError message={error} onDismiss={() => setError("")} />}

      <form onSubmit={handleSubmit}>
        <FormSection title="Personal Information" description="Basic contact details">
          <FormGrid columns={2}>
            <FormField
              label="First Name"
              name="firstName"
              type="text"
              value={form.firstName || ""}
              onChange={(value) => setForm({ ...form, firstName: value })}
              placeholder="Enter first name"
            />
            <FormField
              label="Last Name"
              name="lastName"
              type="text"
              value={form.lastName || ""}
              onChange={(value) => setForm({ ...form, lastName: value })}
              placeholder="Enter last name"
            />
          </FormGrid>
        </FormSection>

        <FormSection title="Contact Details" description="Email, phone, and company information">
          <FormGrid columns={1}>
            <FormField
              label="Email Address"
              name="email"
              type="email"
              value={form.email || ""}
              onChange={(value) => setForm({ ...form, email: value })}
              placeholder="contact@example.com"
              required
              helpText="Primary email address for this contact"
            />
          </FormGrid>
          <FormGrid columns={2}>
            <FormField
              label="Phone Number"
              name="phone"
              type="tel"
              value={form.phone || ""}
              onChange={(value) => setForm({ ...form, phone: value })}
              placeholder="+1 (555) 123-4567"
            />
            <FormField
              label="Company"
              name="company"
              type="text"
              value={form.company || ""}
              onChange={(value) => setForm({ ...form, company: value })}
              placeholder="Company name"
            />
          </FormGrid>
        </FormSection>

        <FormSection title="Status" description="Current contact status">
          <FormGrid columns={1}>
            <FormField
              label="Status"
              name="status"
              type="select"
              value={form.status || "active"}
              onChange={(value) => setForm({ ...form, status: value })}
              options={[
                { value: "active", label: "Active" },
                { value: "inactive", label: "Inactive" },
                { value: "lead", label: "Lead" },
                { value: "customer", label: "Customer" },
              ]}
            />
          </FormGrid>
        </FormSection>

        <FormActions>
          <Link href={`/contacts/${id}`} className="btn btn-secondary" style={{ textDecoration: "none" }}>
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary" disabled={saving} style={{ opacity: saving ? 0.7 : 1 }}>
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </FormActions>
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
