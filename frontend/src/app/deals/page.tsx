"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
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
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>
            Deals
          </h1>
          <p style={{ fontSize: 15, color: "var(--text-secondary)" }}>
            Track your sales pipeline
          </p>
        </div>
        {currentPipeline && (
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M8 3v10M3 8h10" />
            </svg>
            New Deal
          </button>
        )}
      </div>

      {pipelines.length === 0 ? (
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
          <div className="card mb-6">
            <div className="flex gap-3 items-center">
              <label style={{ fontSize: 14, fontWeight: 500, color: "var(--text)" }}>
                Pipeline:
              </label>
              <select
                className="input-field"
                value={selectedPipeline}
                onChange={(e) => setSelectedPipeline(e.target.value)}
                style={{ width: 240 }}
              >
                {pipelines.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {currentPipeline && (
            <div className="kanban-board">
              {currentPipeline.stages.map((stage) => {
                const deals = dealsByStage[stage.name] || [];
                return (
                  <div key={stage.id} className="kanban-column">
                    <div className="kanban-column-header">
                      <div className="kanban-column-title">{stage.name}</div>
                      <div className="kanban-column-count">{deals.length}</div>
                    </div>
                    <div className="kanban-column-body">
                      {deals.length === 0 ? (
                        <div
                          style={{
                            padding: 24,
                            textAlign: "center",
                            color: "var(--text-muted)",
                            fontSize: 13,
                          }}
                        >
                          No deals
                        </div>
                      ) : (
                        deals.map((deal) => (
                          <Link
                            key={deal.id}
                            href={`/deals/${deal.id}`}
                            style={{ textDecoration: "none" }}
                          >
                            <div className="kanban-card">
                              <div style={{ fontWeight: 600, color: "var(--text)", marginBottom: 8 }}>
                                {deal.title}
                              </div>
                              {deal.amount && (
                                <div style={{ fontSize: 14, color: "var(--text-secondary)" }}>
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
        <h2 style={{ margin: "0 0 24px", fontSize: 20, fontWeight: 600 }}>New Deal</h2>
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
              >
                {pipeline.stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-3" style={{ justifyContent: "flex-end", marginTop: 24 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save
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