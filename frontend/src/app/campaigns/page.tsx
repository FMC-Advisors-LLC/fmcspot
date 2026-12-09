"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";
import "./campaigns.css";

interface Campaign {
  id: string;
  name: string;
  type: string | null;
  status: string | null;
  budget: string | null;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  user?: { id: string; name: string; email: string } | null;
  _count?: { contacts: number; deals: number };
}

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "draft", label: "Draft" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Completed" },
];

const TYPE_OPTIONS = [
  { value: "", label: "All types" },
  { value: "email", label: "Email" },
  { value: "social", label: "Social" },
  { value: "paid", label: "Paid" },
  { value: "event", label: "Event" },
  { value: "other", label: "Other" },
];

function formatDate(d: string | null): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function formatCurrency(b: string | null): string {
  if (!b) return "—";
  const n = parseFloat(b);
  return isNaN(n) ? "—" : `$${n.toLocaleString()}`;
}

export default function CampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt:desc");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCampaigns = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit), sort: sortBy });
      if (statusFilter) params.set("status", statusFilter);
      if (typeFilter) params.set("type", typeFilter);
      const res = await fetch(`/api/campaigns?${params}`, { headers: getAuthHeaders(), signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setCampaigns(json.data || []);
      setTotal(json.pagination?.total || 0);
    } catch (err: unknown) {
      if (!signal?.aborted) setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, limit, statusFilter, typeFilter, sortBy]);

  useEffect(() => {
    const c = new AbortController();
    fetchCampaigns(c.signal);
    return () => c.abort();
  }, [fetchCampaigns]);

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <AppLayout>
      <div className="campaigns-workspace">
        <div className="campaigns-header">
          <div className="campaigns-title-row">
            <h1>Campaigns</h1>
            <Link href="/campaigns/new" className="campaigns-add-btn">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Add campaign
            </Link>
          </div>

          <div className="campaigns-toolbar">
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} aria-label="Filter by status">
              {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} aria-label="Filter by type">
              {TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort by">
              <option value="createdAt:desc">Newest first</option>
              <option value="createdAt:asc">Oldest first</option>
              <option value="name:asc">Name A–Z</option>
            </select>
          </div>
        </div>

        {error && <p className="campaigns-error" role="alert">⚠️ {error}</p>}

        {loading ? (
          <p className="campaigns-empty">Loading campaigns…</p>
        ) : campaigns.length === 0 ? (
          <div className="campaigns-empty">
            <h2>No campaigns found</h2>
            <p>Try adjusting filters or <Link href="/campaigns/new">create a campaign</Link>.</p>
          </div>
        ) : (
          <div className="campaigns-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Budget</th>
                  <th>Start</th>
                  <th>End</th>
                  <th>Owner</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/campaigns/${c.id}`} className="campaigns-name-link">{c.name}</Link>
                    </td>
                    <td className="campaigns-muted">{c.type || "—"}</td>
                    <td>
                      <span className="campaigns-status" style={{
                        background: c.status === "active" ? "#d1fae5" : c.status === "draft" ? "#f3f4f6" : c.status === "paused" ? "#fef3c7" : "#dbeafe",
                        color: c.status === "active" ? "#065f46" : c.status === "draft" ? "#374151" : c.status === "paused" ? "#92400e" : "#1d4ed8",
                      }}>
                        {c.status || "—"}
                      </span>
                    </td>
                    <td className="campaigns-muted">{formatCurrency(c.budget)}</td>
                    <td className="campaigns-muted">{formatDate(c.startDate)}</td>
                    <td className="campaigns-muted">{formatDate(c.endDate)}</td>
                    <td className="campaigns-muted">{c.user?.name || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {total > 0 && (
          <div className="campaigns-pagination">
            <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Next</button>
            <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} aria-label="Rows per page">
              <option value={25}>25 per page</option>
              <option value={50}>50 per page</option>
              <option value={100}>100 per page</option>
            </select>
          </div>
        )}

        <div className="campaigns-footer">
          <span className="campaigns-count">{total} campaigns</span>
        </div>
      </div>
    </AppLayout>
  );
}
