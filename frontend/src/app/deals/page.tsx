"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Pipeline {
  id: string;
  name: string;
  stages: Array<{ id: string; name: string; order: number }>;
}

interface Deal {
  id: string;
  title: string;
  amount?: number;
  stage: { name: string };
}

export default function DealsPage() {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [selectedPipeline, setSelectedPipeline] = useState<string | null>(null);
  const [dealsByStage, setDealsByStage] = useState<Record<string, Deal[]>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/pipelines")
      .then((r) => r.json())
      .then((data) => {
        setPipelines(data);
        if (data.length > 0) setSelectedPipeline(data[0].id);
      })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedPipeline) return;
    setLoading(true);
    fetch(`/api/deals?pipelineId=${selectedPipeline}`)
      .then((r) => r.json())
      .then((data: any) => {
        const grouped: Record<string, Deal[]> = {};
        (data.data || []).forEach((deal: Deal) => {
          if (!grouped[deal.stage.name]) grouped[deal.stage.name] = [];
          grouped[deal.stage.name].push(deal);
        });
        setDealsByStage(grouped);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [selectedPipeline]);

  const selected = pipelines.find((p) => p.id === selectedPipeline);

  return (
    <div style={{ padding: 32 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>Deals</h1>
        <Link href="/deals/new" style={{
          background: "#ff7a59", color: "#fff", padding: "10px 20px", borderRadius: 8,
          textDecoration: "none", fontWeight: 500, fontSize: 14,
        }}>+ New Deal</Link>
      </div>

      {/* Pipeline selector */}
      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        {pipelines.map((p) => (
          <button key={p.id} onClick={() => setSelectedPipeline(p.id)} style={{
            padding: "8px 16px", borderRadius: 8, border: "none", cursor: "pointer", fontWeight: 500, fontSize: 13,
            background: selectedPipeline === p.id ? "#ff7a59" : "var(--border)",
            color: selectedPipeline === p.id ? "#fff" : "var(--foreground)",
          }}>{p.name}</button>
        ))}
      </div>

      {loading ? (
        <p>Loading...</p>
      ) : selected && selected.stages.length > 0 ? (
        <div style={{ display: "flex", gap: 16, overflowX: "auto", paddingBottom: 16 }}>
          {selected.stages.map((stage) => (
            <div key={stage.id} style={{
              minWidth: 280, flex: 1, background: "var(--card-bg)", border: "1px solid var(--border)",
              borderRadius: 12, padding: 16,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{stage.name}</h3>
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                  {(dealsByStage[stage.name] || []).length}
                </span>
              </div>
              {dealsByStage[stage.name]?.map((deal) => (
                <Link key={deal.id} href={`/deals/${deal.id}`} style={{
                  display: "block", padding: 12, borderRadius: 8, marginBottom: 8,
                  background: "var(--sidebar-bg)", border: "1px solid var(--border)",
                  textDecoration: "none", color: "inherit",
                }}>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{deal.title}</div>
                  {deal.amount && (
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
                      ${((deal.amount) / 100).toLocaleString()}
                    </div>
                  )}
                </Link>
              ))}
              {(!dealsByStage[stage.name] || dealsByStage[stage.name].length === 0) && (
                <div style={{ padding: 24, textAlign: "center", color: "var(--text-muted)", fontSize: 13 }}>No deals</div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p style={{ color: "var(--text-muted)" }}>No pipelines yet. Create your first pipeline!</p>
      )}
    </div>
  );
}
