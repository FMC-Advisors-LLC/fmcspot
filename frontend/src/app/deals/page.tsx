"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { FormSection, FormField, FormGrid, FormActions, FormError } from "@/components/forms";
import { getAuthHeaders } from "@/lib/api";

interface Pipeline {
  id: string;
  name: string;
  stages: Array<{ id: string; name: string }>;
}

interface Deal {
  id: string;
  title: string;
  amount?: number | bigint;
  stage: { name: string };
}

function DealsPage() {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [selectedPipeline, setSelectedPipeline] = useState<string>("");
  const [dealsByStage, setDealsByStage] = useState<Record<string, Deal[]>>({});
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadPipelines();
  }, []);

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
      })
      .finally(() => setLoading(false));
  }, [selectedPipeline]);

  const loadPipelines = async () => {
    const res = await fetch("/api/pipelines", { headers: getAuthHeaders() });
    const data = await res.json();
    setPipelines(data.data || []);
    if (data.data?.length > 0) {
      setSelectedPipeline(data.data[0].id);
    }
    setLoading(false);
  };

  const handleSave = async (formData: any) => {
    await fetch("/api/deals", {
      method: "POST",
      headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });
    setShowModal(false);
    if (selectedPipeline) {
      fetch(`/api/deals?pipelineId=${selectedPipeline}`, { headers: getAuthHeaders() })
        .then((r) => r.json())
        .then((data: any) => {
          const grouped: Record<string, Deal[]> = {};
          (data.data || []).forEach((deal: Deal) => {
            if (!grouped[deal.stage.name]) grouped[deal.stage.name] = [];
            grouped[deal.stage.name].push(deal);
          });
          setDealsByStage(grouped);
        });
    }
  };

  const currentPipeline = pipelines.find((p) => p.id === selectedPipeline);

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "var(--text-secondary)" }}>
        Loading deals...
      </div>
    );
  }

  return (
    <div>
      {/* ── Page Header ─────────────────────────────────────── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: "var(--text)", marginBottom: 4, lineHeight: 1.2 }}>
            Deals
          </h1>
          <p style={{ fontSize: 15, color: "var(--text-secondary)", margin: 0 }}>
            Track your sales pipeline
          </p>
        </div>
        {currentPipeline && (
          <button
            className="btn btn-primary"
            onClick={() => setShowModal(true)}
            style={{ display: "flex", alignItems: "center", gap: 6 }}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M8 3v10M3 8h10" />
            </svg>
            New Deal
          </button>
        )}
      </div>

      {pipelines.length === 0 ? (
        /* ── Empty State: No Pipelines ──────────────────────── */
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">💼</div>
            <div className="empty-state-title">No pipelines yet</div>
            <div className="empty-state-description">
              Create your first pipeline to start tracking deals.
            </div>
            <Link href="/settings/pipelines" className="btn btn-primary">
              Create Pipeline
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* ── Pipeline Selector ────────────────────────────── */}
          <div className="card" style={{ marginBottom: 24, padding: "16px 20px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <label style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", whiteSpace: "nowrap" }}>
                Pipeline:
              </label>
              <select
                className="input-field"
                value={selectedPipeline}
                onChange={(e) => setSelectedPipeline(e.target.value)}
                style={{ width: 260, cursor: "pointer" }}
              >
                {pipelines.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* ── Kanban Board ─────────────────────────────────── */}
          {currentPipeline && (
            <div className="kanban-board">
              {currentPipeline.stages.map((stage, stageIndex) => {
                const deals = dealsByStage[stage.name] || [];
                const stageColors = [
                  "var(--info)",
                  "var(--accent)",
                  "var(--warning)",
                  "var(--success)",
                  "#8b5cf6",
                  "#ec4899",
                ];
                const stageColor = stageColors[stageIndex % stageColors.length];

                return (
                  <div key={stage.id} className="kanban-column">
                    {/* Column Header */}
                    <div className="kanban-column-header">
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: "50%",
                            background: stageColor,
                            flexShrink: 0,
                          }}
                        />
                        <div className="kanban-column-title">{stage.name}</div>
                      </div>
                      <div className="kanban-column-count">{deals.length}</div>
                    </div>

                    {/* Column Body */}
                    <div className="kanban-column-body">
                      {deals.length === 0 ? (
                        <div
                          style={{
                            padding: "32px 16px",
                            textAlign: "center",
                            color: "var(--text-muted)",
                            fontSize: 13,
                          }}
                        >
                          <div style={{ fontSize: 24, marginBottom: 8, opacity: 0.4 }}>📋</div>
                          No deals
                        </div>
                      ) : (
                        deals.map((deal) => (
                          <Link
                            key={deal.id}
                            href={`/deals/${deal.id}`}
                            style={{ textDecoration: "none", display: "block" }}
                          >
                            <div
                              className="kanban-card"
                              style={{
                                borderLeft: `3px solid ${stageColor}`,
                              }}
                            >
                              <div
                                style={{
                                  fontWeight: 600,
                                  color: "var(--text)",
                                  fontSize: 14,
                                  marginBottom: 8,
                                  lineHeight: 1.4,
                                }}
                              >
                                {deal.title}
                              </div>
                              {deal.amount != null && Number(deal.amount) > 0 && (
                                <div
                                  style={{
                                    fontSize: 15,
                                    fontWeight: 600,
                                    color: "var(--accent)",
                                  }}
                                >
                                  ${Number(deal.amount).toLocaleString()}
                                </div>
                              )}
                            </div>
                          </Link>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ── New Deal Modal ─────────────────────────────────── */}
      {showModal && currentPipeline && (
        <DealModal
          pipeline={currentPipeline}
          onClose={() => setShowModal(false)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

function DealModal({
  pipeline,
  onClose,
  onSave,
}: {
  pipeline: Pipeline;
  onClose: () => void;
  onSave: (data: any) => void;
}) {
  const [form, setForm] = useState({
    title: "",
    amount: "",
    stageId: pipeline.stages[0]?.id || "",
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600, color: "var(--text)" }}>
            New Deal
          </h2>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-muted)",
              padding: 4,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "var(--radius-sm)",
            }}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M15 5L5 15M5 5l10 10" />
            </svg>
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave({
              ...form,
              amount: form.amount === "" ? null : Number(form.amount),
            });
          }}
        >
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input
              required
              className="input-field"
              placeholder="e.g. Website Redesign Project"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div className="form-group">
              <label className="form-label">Amount</label>
              <input
                type="number"
                min="0"
                step="0.01"
                className="input-field"
                placeholder="0.00"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Stage</label>
              <select
                className="input-field"
                value={form.stageId}
                onChange={(e) => setForm({ ...form, stageId: e.target.value })}
                style={{ cursor: "pointer" }}
              >
                {pipeline.stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 24 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Deal
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <AppLayout>
      <ErrorBoundary>
        <DealsPage />
      </ErrorBoundary>
    </AppLayout>
  );
}