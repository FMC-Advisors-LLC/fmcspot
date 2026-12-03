"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";

interface Pipeline { id: string; name: string; stages: Array<{ id: string; name: string }> }
interface Deal { id: string; title: string; amount?: number | bigint; stage: { name: string } }

function DealsPage() {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [selectedPipeline, setSelectedPipeline] = useState<string>("");
  const [dealsByStage, setDealsByStage] = useState<Record<string, Deal[]>>({});
  const [stages, setStages] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadPipelines(); }, []);

  useEffect(() => {
    if (!selectedPipeline) return;
    setLoading(true);
    fetch(`/api/deals?pipelineId=${selectedPipeline}`, { headers: getAuthHeaders() })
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

  const loadPipelines = async () => {
    const res = await fetch("/api/pipelines", { headers: getAuthHeaders() });
    if (!res.ok) return;
    const data = await res.json();
    setPipelines(data);
    if (data.length > 0) setSelectedPipeline(data[0].id);
  };

  const selected = pipelines.find((p) => p.id === selectedPipeline);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>Deals</h1>
        <button className="btn-primary" onClick={() => alert("Coming soon — deal creation form")}>+ New Deal</button>
      </div>

      {/* Pipeline selector */}
      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        {pipelines.map((p) => (
          <button key={p.id} onClick={() => setSelectedPipeline(p.id)} style={{
            padding: "8px 16px", borderRadius: 8, border: selectedPipeline === p.id ? "2px solid #ff4800" : "1px solid var(--border)",
            cursor: "pointer", fontWeight: selectedPipeline === p.id ? 600 : 400, fontSize: 13,
            background: selectedPipeline === p.id ? "#fff3ed" : "var(--card-bg)", color: selectedPipeline === p.id ? "#ff4800" : "var(--foreground)",
          }}>{p.name}</button>
        ))}
      </div>

      {loading ? <p>Loading...</p> : selected && stages.length > 0 ? (
        <div className="kanban-board">
          {selected.stages.map((stage) => (
            <div key={stage.id} className="kanban-column">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{stage.name}</h3>
                <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{(dealsByStage[stage.name] || []).length}</span>
              </div>
              {(dealsByStage[stage.name] || []).map((deal) => (
                <Link key={deal.id} href={`/deals/${deal.id}`} style={{
                  display: "block", padding: 12, borderRadius: 8, marginBottom: 8, background: "var(--sidebar-bg)",
                  border: "1px solid var(--border)", textDecoration: "none", color: "inherit",
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = "#ff4800"}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = "var(--border)"}
                >
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{deal.title}</div>
                  {deal.amount && (
                    <div style={{ fontSize: 12, color: "#10b981", marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
                      ${Number(deal.amount) / 100}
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

export default function Page() {
  return (
    <ErrorBoundary>
      <AppLayout><DealsPage /></AppLayout>
    </ErrorBoundary>
  );
}
