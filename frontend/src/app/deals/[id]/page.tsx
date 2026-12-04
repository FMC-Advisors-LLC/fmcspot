"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";

interface Deal {
  id: string;
  title: string;
  description?: string;
  amount?: string;
  currency?: string;
  stageId: string;
  pipelineId: string;
  createdAt: string;
  closedAt?: string | null;
  stage?: { id: string; name: string; order: number };
  pipeline?: { id: string; name: string; stages?: Array<{ id: string; name: string; order: number }> };
  contact?: { id: string; firstName?: string; lastName?: string; email?: string } | null;
  company?: { id: string; name: string } | null;
}

function DealDetail() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const [deal, setDeal] = useState<Deal | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/deals/${id}`, { headers: getAuthHeaders() })
      .then(async (res) => {
        if (res.status === 404) { setNotFound(true); return; }
        setDeal(await res.json());
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

  const moveToStage = async (stageId: string) => {
    if (!deal) return;
    setSaving(true);
    const res = await fetch(`/api/deals/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ stageId }),
    });
    if (res.ok) {
      const updated = await res.json();
      setDeal((d) => (d ? { ...d, ...updated } : updated));
    }
    setSaving(false);
  };

  const handleDelete = async () => {
    if (!confirm("Delete this deal?")) return;
    await fetch(`/api/deals/${id}`, { method: "DELETE", headers: getAuthHeaders() });
    router.push("/deals");
  };

  if (loading) return <p>Loading...</p>;
  if (notFound || !deal) {
    return (
      <div>
        <p style={{ color: "var(--text-muted)" }}>Deal not found.</p>
        <Link href="/deals" style={{ color: "#ff4800" }}>← Back to Deals</Link>
      </div>
    );
  }

  const stages = deal.pipeline?.stages ?? [];

  return (
    <div>
      <Link href="/deals" style={{ color: "var(--text-muted)", textDecoration: "none", fontSize: 14 }}>← Back to Deals</Link>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", margin: "16px 0 24px" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>{deal.title}</h1>
          <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>
            {deal.pipeline?.name || "Pipeline"} · {deal.stage?.name || "No stage"}
          </p>
        </div>
        <button className="btn-secondary" onClick={handleDelete} style={{ color: "#ef4444" }}>Delete</button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16, marginBottom: 24 }}>
        <div className="card">
          <h3 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 600 }}>Details</h3>
          <dl style={{ margin: 0, fontSize: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
              <dt style={{ color: "var(--text-muted)" }}>Amount</dt>
              <dd style={{ margin: 0, fontWeight: 600 }}>
                {deal.amount ? `${deal.currency === "USD" || !deal.currency ? "$" : ""}${Number(deal.amount).toLocaleString()}` : "—"}
              </dd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
              <dt style={{ color: "var(--text-muted)" }}>Stage</dt>
              <dd style={{ margin: 0 }}>{deal.stage?.name || "—"}</dd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
              <dt style={{ color: "var(--text-muted)" }}>Created</dt>
              <dd style={{ margin: 0 }}>{new Date(deal.createdAt).toLocaleDateString()}</dd>
            </div>
            {deal.closedAt && (
              <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
                <dt style={{ color: "var(--text-muted)" }}>Closed</dt>
                <dd style={{ margin: 0 }}>{new Date(deal.closedAt).toLocaleDateString()}</dd>
              </div>
            )}
          </dl>
        </div>

        <div className="card">
          <h3 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 600 }}>Linked Records</h3>
          <dl style={{ margin: 0, fontSize: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
              <dt style={{ color: "var(--text-muted)" }}>Contact</dt>
              <dd style={{ margin: 0 }}>
                {deal.contact ? (
                  <Link href={`/contacts/${deal.contact.id}`} style={{ color: "#ff4800", textDecoration: "none" }}>
                    {`${deal.contact.firstName ?? ""} ${deal.contact.lastName ?? ""}`.trim() || deal.contact.email}
                  </Link>
                ) : "—"}
              </dd>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
              <dt style={{ color: "var(--text-muted)" }}>Company</dt>
              <dd style={{ margin: 0 }}>
                {deal.company ? (
                  <Link href={`/companies/${deal.company.id}`} style={{ color: "#ff4800", textDecoration: "none" }}>{deal.company.name}</Link>
                ) : "—"}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {stages.length > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 600 }}>Move to Stage</h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {stages.map((s) => (
              <button
                key={s.id}
                onClick={() => moveToStage(s.id)}
                disabled={saving || s.id === deal.stageId}
                className={s.id === deal.stageId ? "btn-primary" : "btn-secondary"}
                style={{ opacity: saving ? 0.6 : 1 }}
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {deal.description && (
        <div className="card">
          <h3 style={{ margin: "0 0 12px", fontSize: 16, fontWeight: 600 }}>Description</h3>
          <p style={{ margin: 0, color: "var(--text-muted)", fontSize: 14, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{deal.description}</p>
        </div>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <ErrorBoundary>
      <AppLayout><DealDetail /></AppLayout>
    </ErrorBoundary>
  );
}
