"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";

interface PipelineDetail {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  stages?: { id: string; name: string; order: number }[];
  deals?: { id: string; title: string; amount?: number | string; stage?: { name: string } }[];
}

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function formatCurrency(a?: number | string): string {
  if (!a) return "—";
  const n = typeof a === "string" ? parseFloat(a) : a;
  return isNaN(n) ? "—" : `$${n.toLocaleString()}`;
}

export default function PipelineDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [pipeline, setPipeline] = useState<PipelineDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/pipelines/${id}`, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) setPipeline(data);
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <AppLayout><p style={{ padding: 40 }}>Loading…</p></AppLayout>;
  if (error || !pipeline) return <AppLayout><p style={{ padding: 40 }}>{error || "Not found"}</p><Link href="/pipelines">← Back</Link></AppLayout>;

  const stages = pipeline.stages || [];
  const deals = pipeline.deals || [];

  return (
    <AppLayout>
      <div style={{ maxWidth: 800, margin: "40px auto", padding: "0 24px" }}>
        <Link href="/pipelines" style={{ color: "#316ba2", fontSize: 13 }}>← Back to Pipelines</Link>
        <h1 style={{ fontSize: 24, fontWeight: 600, margin: "16px 0 8px" }}>{pipeline.name}</h1>
        <p style={{ color: "#647180", fontSize: 13, marginBottom: 24 }}>
          {pipeline.isActive ? "Active" : "Inactive"} · Created {formatDate(pipeline.createdAt)}
        </p>

        {pipeline.description && (
          <div style={{ background: "#fff", border: "1px solid #e3e7ec", borderRadius: 12, padding: 20, marginBottom: 16 }}>
            <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Description</h2>
            <p style={{ color: "#596674", fontSize: 14, whiteSpace: "pre-wrap" }}>{pipeline.description}</p>
          </div>
        )}

        <div style={{ background: "#fff", border: "1px solid #e3e7ec", borderRadius: 12, padding: 20, marginBottom: 16 }}>
          <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>Stages ({stages.length})</h2>
          {stages.length === 0 ? (
            <p style={{ color: "#647180", fontSize: 13 }}>No stages defined.</p>
          ) : (
            <div style={{ display: "flex", gap: 12, overflowX: "auto", paddingBottom: 8 }}>
              {stages.map((stage) => (
                <div key={stage.id} style={{ minWidth: 120, padding: "12px 16px", background: "#f7f8fa", borderRadius: 8, textAlign: "center" }}>
                  <strong style={{ fontSize: 13 }}>{stage.name}</strong>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ background: "#fff", border: "1px solid #e3e7ec", borderRadius: 12, padding: 20 }}>
          <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>Deals ({deals.length})</h2>
          {deals.length === 0 ? (
            <p style={{ color: "#647180", fontSize: 13 }}>No deals in this pipeline.</p>
          ) : (
            <div>
              {deals.map((deal) => (
                <div key={deal.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #edf0f3" }}>
                  <Link href={`/deals/${deal.id}`} style={{ color: "#316ba2", fontWeight: 500 }}>{deal.title}</Link>
                  <span style={{ fontWeight: 600 }}>{formatCurrency(deal.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
