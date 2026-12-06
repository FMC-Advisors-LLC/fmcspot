"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";

/* ─── Types ─────────────────────────────────────────────────────── */

interface Deal {
  id: string;
  title: string;
  amount?: number;
  currency?: string;
  closeDate?: string;
  closedAt?: string;
  createdAt: string;
  stage: { id: string; name: string };
  pipeline: { id: string; name: string };
  contact?: { id: string; firstName?: string; lastName?: string; email: string };
  company?: { id: string; name: string };
}

interface Pipeline {
  id: string;
  name: string;
  stages: Array<{ id: string; name: string }>;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

/* ─── Stage colors ──────────────────────────────────────────────── */

const STAGE_COLORS: Record<string, { bg: string; text: string }> = {
  appointment: { bg: "#e5f0ff", text: "#0b5cab" },
  qualified: { bg: "#e0f5f0", text: "#00a389" },
  presenting: { bg: "#fff3e0", text: "#d46b08" },
  decisionmaker: { bg: "#fff0e6", text: "#c45a00" },
  contract: { bg: "#f3e8ff", text: "#7c3aed" },
  closedwon: { bg: "#e6f9e6", text: "#1a7f37" },
  closedlost: { bg: "#fdecea", text: "#d93025" },
};

function StageBadge({ name }: { name: string }) {
  const key = name.toLowerCase().replace(/\s+/g, "");
  const style = STAGE_COLORS[key] || { bg: "#f5f6fa", text: "#7c98b6" };
  return (
    <span style={{
      display: "inline-block",
      padding: "2px 8px",
      borderRadius: 12,
      fontSize: 12,
      fontWeight: 500,
      backgroundColor: style.bg,
      color: style.text,
      whiteSpace: "nowrap",
    }}>
      {name}
    </span>
  );
}

/* ─── Sort options ──────────────────────────────────────────────── */

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "amount:desc", label: "Amount high→low" },
  { value: "amount:asc", label: "Amount low→high" },
  { value: "closeDate:asc", label: "Close date soonest" },
];

/* ─── Main Component ────────────────────────────────────────────── */

export default function DealsPage() {
  const [deals, setDeals] = useState<Deal[]>([]);
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [selectedPipeline, setSelectedPipeline] = useState("");
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 25, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("createdAt:desc");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<"table" | "board">("table");

  const fetchPipelines = useCallback(async () => {
    try {
      const res = await fetch("/api/pipelines", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        setPipelines(data.data || []);
        if ((data.data || []).length > 0 && !selectedPipeline) {
          setSelectedPipeline(data.data[0].id);
        }
      }
    } catch (err) {
      console.error("Failed to load pipelines:", err);
    }
  }, [selectedPipeline]);

  const fetchDeals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(pagination.limit),
        sort: sortBy,
      });
      if (selectedPipeline) params.set("pipelineId", selectedPipeline);
      if (search) params.set("search", search);

      const res = await fetch(`/api/deals?${params}`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data = await res.json();
      setDeals(data.data || []);
      if (data.pagination) setPagination(data.pagination);
    } catch (err: any) {
      console.error("Failed to load deals:", err);
      setError(err.message || "Failed to load deals");
    } finally {
      setLoading(false);
    }
  }, [page, pagination.limit, selectedPipeline, search, sortBy]);

  useEffect(() => { fetchPipelines(); }, [fetchPipelines]);
  useEffect(() => { fetchDeals(); }, [fetchDeals]);
  useEffect(() => { setPage(1); }, [selectedPipeline, search, sortBy]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === deals.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(deals.map(d => d.id)));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this deal?")) return;
    try {
      const res = await fetch(`/api/deals/${id}`, { method: "DELETE", headers: getAuthHeaders() });
      if (!res.ok) throw new Error("Failed to delete");
      setDeals(prev => prev.filter(d => d.id !== id));
      setSelectedIds(prev => { const n = new Set(prev); n.delete(id); return n; });
    } catch (err: any) {
      alert(err.message);
    }
  };

  const formatAmount = (amount?: number, currency?: string) => {
    if (amount == null) return "—";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (d?: string) => {
    if (!d) return "—";
    return new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  };

  const contactName = (d: Deal) => {
    if (!d.contact) return "—";
    return [d.contact.firstName, d.contact.lastName].filter(Boolean).join(" ") || d.contact.email;
  };

  // Group deals by stage for board view
  const dealsByStage = deals.reduce((acc, deal) => {
    const stageName = deal.stage?.name || "Unknown";
    if (!acc[stageName]) acc[stageName] = [];
    acc[stageName].push(deal);
    return acc;
  }, {} as Record<string, Deal[]>);

  return (
    <AppLayout>
      <div style={{ padding: "24px", maxWidth: 1400, margin: "0 auto" }}>
        {/* ─── Header ─────────────────────────────────────────── */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h1 style={{ fontSize: 24, fontWeight: 700, color: "#33475b", margin: 0 }}>Deals</h1>
          <Link
            href="/deals/new"
            style={{
              padding: "8px 16px",
              backgroundColor: "#ff7a59",
              color: "#fff",
              borderRadius: 6,
              textDecoration: "none",
              fontWeight: 600,
              fontSize: 14,
            }}
          >
            + Create deal
          </Link>
        </div>

        {/* ─── Toolbar ────────────────────────────────────────── */}
        <div style={{
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
          marginBottom: 16,
          padding: "12px 16px",
          backgroundColor: "#fff",
          borderRadius: 8,
          border: "1px solid #eaf0f6",
        }}>
          {/* Search */}
          <div style={{ position: "relative", flex: "1 1 200px", minWidth: 180 }}>
            <input
              type="text"
              placeholder="Search deals..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px 8px 36px",
                border: "1px solid #cbd6e2",
                borderRadius: 6,
                fontSize: 14,
                outline: "none",
              }}
            />
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ position: "absolute", left: 10, top: 10 }}>
              <circle cx="7" cy="7" r="4.5" stroke="#7c98b6" strokeWidth="1.5" />
              <path d="M10.5 10.5L14 14" stroke="#7c98b6" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>

          {/* Pipeline filter */}
          <select
            value={selectedPipeline}
            onChange={e => setSelectedPipeline(e.target.value)}
            style={{ padding: "8px 12px", border: "1px solid #cbd6e2", borderRadius: 6, fontSize: 14, color: "#33475b", backgroundColor: "#fff" }}
          >
            <option value="">All Pipelines</option>
            {pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>

          {/* Sort */}
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            style={{ padding: "8px 12px", border: "1px solid #cbd6e2", borderRadius: 6, fontSize: 14, color: "#33475b", backgroundColor: "#fff" }}
          >
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>

          {/* View toggle */}
          <div style={{ display: "flex", gap: 4, border: "1px solid #cbd6e2", borderRadius: 6, overflow: "hidden" }}>
            <button
              onClick={() => setViewMode("table")}
              style={{
                padding: "6px 12px",
                border: "none",
                backgroundColor: viewMode === "table" ? "#ff7a59" : "#fff",
                color: viewMode === "table" ? "#fff" : "#33475b",
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              Table
            </button>
            <button
              onClick={() => setViewMode("board")}
              style={{
                padding: "6px 12px",
                border: "none",
                backgroundColor: viewMode === "board" ? "#ff7a59" : "#fff",
                color: viewMode === "board" ? "#fff" : "#33475b",
                cursor: "pointer",
                fontSize: 13,
              }}
            >
              Board
            </button>
          </div>

          {/* Clear filters */}
          {(search || selectedPipeline) && (
            <button
              onClick={() => { setSearch(""); setSelectedPipeline(""); }}
              style={{ padding: "8px 12px", border: "none", borderRadius: 6, fontSize: 13, color: "#ff7a59", cursor: "pointer", backgroundColor: "transparent" }}
            >
              Clear filters
            </button>
          )}
        </div>

        {/* ─── Bulk actions bar ───────────────────────────────── */}
        {selectedIds.size > 0 && (
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "10px 16px",
            backgroundColor: "#fff3e0",
            borderRadius: 8,
            marginBottom: 12,
            border: "1px solid #ffcc80",
          }}>
            <span style={{ fontSize: 14, fontWeight: 600, color: "#33475b" }}>
              {selectedIds.size} selected
            </span>
            <button
              onClick={() => setSelectedIds(new Set())}
              style={{ padding: "6px 12px", backgroundColor: "transparent", color: "#33475b", border: "1px solid #cbd6e2", borderRadius: 6, fontSize: 13, cursor: "pointer" }}
            >
              Cancel
            </button>
          </div>
        )}

        {/* ─── Error ──────────────────────────────────────────── */}
        {error && (
          <div style={{ padding: "12px 16px", backgroundColor: "#fdecea", borderRadius: 8, marginBottom: 16, border: "1px solid #f5c6cb", color: "#721c24" }}>
            ⚠️ {error}
          </div>
        )}

        {/* ─── Table View ─────────────────────────────────────── */}
        {viewMode === "table" && (
          <div style={{ backgroundColor: "#fff", borderRadius: 8, border: "1px solid #eaf0f6", overflow: "hidden" }}>
            {loading ? (
              <div style={{ padding: 40, textAlign: "center", color: "#7c98b6" }}>Loading deals...</div>
            ) : deals.length === 0 ? (
              <div style={{ padding: 60, textAlign: "center" }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>💰</div>
                <h3 style={{ fontSize: 18, fontWeight: 600, color: "#33475b", marginBottom: 8 }}>No deals found</h3>
                <p style={{ color: "#7c98b6", marginBottom: 16 }}>
                  {search || selectedPipeline ? "Try adjusting your filters" : "Get started by creating your first deal"}
                </p>
                {!search && !selectedPipeline && (
                  <Link href="/deals/new" style={{
                    padding: "10px 20px", backgroundColor: "#ff7a59", color: "#fff",
                    borderRadius: 6, textDecoration: "none", fontWeight: 600,
                  }}>
                    + Create deal
                  </Link>
                )}
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
                  <thead>
                    <tr style={{ backgroundColor: "#f5f6fa", borderBottom: "1px solid #eaf0f6" }}>
                      <th style={{ padding: "10px 12px", width: 40 }}>
                        <input
                          type="checkbox"
                          checked={selectedIds.size === deals.length && deals.length > 0}
                          onChange={toggleSelectAll}
                          style={{ cursor: "pointer" }}
                        />
                      </th>
                      <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600, color: "#33475b", whiteSpace: "nowrap" }}>Deal Name</th>
                      <th style={{ padding: "10px 12px", textAlign: "right", fontWeight: 600, color: "#33475b", whiteSpace: "nowrap" }}>Amount</th>
                      <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600, color: "#33475b", whiteSpace: "nowrap" }}>Stage</th>
                      <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600, color: "#33475b", whiteSpace: "nowrap" }}>Close Date</th>
                      <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600, color: "#33475b", whiteSpace: "nowrap" }}>Contact</th>
                      <th style={{ padding: "10px 12px", textAlign: "left", fontWeight: 600, color: "#33475b", whiteSpace: "nowrap" }}>Company</th>
                      <th style={{ padding: "10px 12px", width: 60, textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deals.map(deal => (
                      <tr
                        key={deal.id}
                        style={{
                          borderBottom: "1px solid #eaf0f6",
                          backgroundColor: selectedIds.has(deal.id) ? "#fff8f0" : "transparent",
                          transition: "background-color 0.15s",
                        }}
                        onMouseEnter={e => { if (!selectedIds.has(deal.id)) (e.currentTarget as HTMLElement).style.backgroundColor = "#fafbfc"; }}
                        onMouseLeave={e => { if (!selectedIds.has(deal.id)) (e.currentTarget as HTMLElement).style.backgroundColor = "transparent"; }}
                      >
                        <td style={{ padding: "10px 12px" }}>
                          <input
                            type="checkbox"
                            checked={selectedIds.has(deal.id)}
                            onChange={() => toggleSelect(deal.id)}
                            style={{ cursor: "pointer" }}
                          />
                        </td>
                        <td style={{ padding: "10px 12px" }}>
                          <Link href={`/deals/${deal.id}`} style={{ color: "#0b5cab", textDecoration: "none", fontWeight: 500 }}>
                            {deal.title}
                          </Link>
                        </td>
                        <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 600, color: "#33475b" }}>
                          {formatAmount(deal.amount, deal.currency)}
                        </td>
                        <td style={{ padding: "10px 12px" }}>
                          <StageBadge name={deal.stage?.name || "Unknown"} />
                        </td>
                        <td style={{ padding: "10px 12px", color: "#7c98b6", whiteSpace: "nowrap" }}>{formatDate(deal.closeDate)}</td>
                        <td style={{ padding: "10px 12px", color: "#33475b" }}>{contactName(deal)}</td>
                        <td style={{ padding: "10px 12px", color: "#33475b" }}>{deal.company?.name || "—"}</td>
                        <td style={{ padding: "10px 12px", textAlign: "right" }}>
                          <button
                            onClick={() => handleDelete(deal.id)}
                            aria-label="Delete deal"
                            style={{ background: "none", border: "none", cursor: "pointer", color: "#d93025", padding: "4px 8px", fontSize: 16 }}
                            title="Delete"
                          >
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ─── Board View ─────────────────────────────────────── */}
        {viewMode === "board" && (
          <div style={{ display: "flex", gap: 16, overflowX: "auto", paddingBottom: 16 }}>
            {Object.entries(dealsByStage).map(([stageName, stageDeals]) => (
              <div key={stageName} style={{ minWidth: 280, flex: "0 0 auto" }}>
                <div style={{
                  padding: "12px 16px",
                  backgroundColor: "#f5f6fa",
                  borderRadius: "8px 8px 0 0",
                  borderBottom: "2px solid #eaf0f6",
                  fontWeight: 600,
                  fontSize: 14,
                  color: "#33475b",
                }}>
                  {stageName} ({stageDeals.length})
                </div>
                <div style={{
                  padding: 12,
                  backgroundColor: "#fafbfc",
                  borderRadius: "0 0 8px 8px",
                  border: "1px solid #eaf0f6",
                  borderTop: "none",
                  minHeight: 200,
                }}>
                  {stageDeals.map(deal => (
                    <Link
                      key={deal.id}
                      href={`/deals/${deal.id}`}
                      style={{
                        display: "block",
                        padding: 12,
                        marginBottom: 8,
                        backgroundColor: "#fff",
                        borderRadius: 6,
                        border: "1px solid #eaf0f6",
                        textDecoration: "none",
                        boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: 14, color: "#33475b", marginBottom: 4 }}>
                        {deal.title}
                      </div>
                      <div style={{ fontSize: 13, color: "#7c98b6" }}>
                        {formatAmount(deal.amount, deal.currency)}
                      </div>
                      {deal.contact && (
                        <div style={{ fontSize: 12, color: "#7c98b6", marginTop: 4 }}>
                          {contactName(deal)}
                        </div>
                      )}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            {Object.keys(dealsByStage).length === 0 && !loading && (
              <div style={{ padding: 60, textAlign: "center", color: "#7c98b6" }}>
                No deals to display
              </div>
            )}
          </div>
        )}

        {/* ─── Pagination ─────────────────────────────────────── */}
        {!loading && deals.length > 0 && viewMode === "table" && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16, padding: "12px 0" }}>
            <span style={{ fontSize: 13, color: "#7c98b6" }}>
              Showing {((page - 1) * pagination.limit) + 1}–{Math.min(page * pagination.limit, pagination.total)} of {pagination.total}
            </span>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                style={{
                  padding: "6px 12px", border: "1px solid #cbd6e2", borderRadius: 6,
                  backgroundColor: page <= 1 ? "#f5f6fa" : "#fff", cursor: page <= 1 ? "default" : "pointer",
                  fontSize: 13, color: "#33475b",
                }}
              >
                ← Prev
              </button>
              <span style={{ fontSize: 13, color: "#33475b", padding: "0 8px" }}>
                Page {page} of {pagination.totalPages || 1}
              </span>
              <button
                onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                disabled={page >= pagination.totalPages}
                style={{
                  padding: "6px 12px", border: "1px solid #cbd6e2", borderRadius: 6,
                  backgroundColor: page >= pagination.totalPages ? "#f5f6fa" : "#fff",
                  cursor: page >= pagination.totalPages ? "default" : "pointer",
                  fontSize: 13, color: "#33475b",
                }}
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}