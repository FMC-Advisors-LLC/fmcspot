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
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState("");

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

  const handleCreate = async (form: any) => {
    setError("");
    const res = await fetch("/api/deals", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Could not create the deal");
      return;
    }
    setShowModal(false);
    // Re-fetch the board so the new deal appears in its column.
    setSelectedPipeline((p) => p);
    const r = await fetch(`/api/deals?pipelineId=${form.pipelineId}`, { headers: getAuthHeaders() });
    const data = await r.json();
    const grouped: Record<string, Deal[]> = {};
    (data.data || []).forEach((deal: Deal) => {
      if (!grouped[deal.stage.name]) grouped[deal.stage.name] = [];
      grouped[deal.stage.name].push(deal);
    });
    setDealsByStage(grouped);
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>Deals</h1>
        <button className="btn-primary" onClick={() => setShowModal(true)} disabled={!selected}>+ New Deal</button>
      </div>

      {error && <p style={{ color: "#ef4444", marginBottom: 12 }}>{error}</p>}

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

      {loading ? <p>Loading...</p> : selected && selected.stages.length > 0 ? (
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

      {showModal && selected && (
        <DealModal
          pipeline={selected}
          onClose={() => setShowModal(false)}
          onSave={handleCreate}
        />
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

function DealModal({ pipeline, onClose, onSave }: { pipeline: Pipeline; onClose: () => void; onSave: (data: any) => void }) {
  const [form, setForm] = useState({
    title: "",
    amount: "",
    stageId: pipeline.stages[0]?.id || "",
    pipelineId: pipeline.id,
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ margin: "0 0 24px", fontSize: 20, fontWeight: 600 }}>New Deal</h2>
        <form onSubmit={(e) => { e.preventDefault(); onSave({ ...form, amount: form.amount === "" ? null : Number(form.amount) }); }}>
          <div style={{ marginBottom: 16, textAlign: "left" }}>
            <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Title *</label>
            <input required className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
            <div style={{ textAlign: "left" }}>
              <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Amount</label>
              <input type="number" min="0" step="0.01" className="input-field" placeholder="0.00" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div style={{ textAlign: "left" }}>
              <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Stage</label>
              <select className="input-field" value={form.stageId} onChange={(e) => setForm({ ...form, stageId: e.target.value })}>
                {pipeline.stages.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}
