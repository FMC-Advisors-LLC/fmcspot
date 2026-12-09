"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";
import "./tickets.css";

interface Ticket {
  id: string;
  title: string;
  description: string | null;
  status: string | null;
  priority: string | null;
  createdAt: string;
  contact?: { id: string; firstName?: string; lastName?: string } | null;
  company?: { id: string; name: string } | null;
  deal?: { id: string; title: string } | null;
  user?: { id: string; name: string; email: string } | null;
}

const STATUS_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "open", label: "Open" },
  { value: "pending", label: "Pending" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const PRIORITY_OPTIONS = [
  { value: "", label: "All priorities" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" },
];

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric", month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit", timeZoneName: "short",
  });
}

function priorityColor(p: string | null): string {
  const map: Record<string, string> = { low: "#10b981", medium: "#f59e0b", high: "#ef4444", urgent: "#dc2626" };
  return p ? map[p] || "#647180" : "#647180";
}

export default function TicketsPage() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt:desc");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTickets = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit), sort: sortBy });
      if (statusFilter) params.set("status", statusFilter);
      if (priorityFilter) params.set("priority", priorityFilter);
      const res = await fetch(`/api/tickets?${params}`, { headers: getAuthHeaders(), signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setTickets(json.data || []);
      setTotal(json.pagination?.total || 0);
    } catch (err: unknown) {
      if (!signal?.aborted) setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, limit, statusFilter, priorityFilter, sortBy]);

  useEffect(() => {
    const c = new AbortController();
    fetchTickets(c.signal);
    return () => c.abort();
  }, [fetchTickets]);

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <AppLayout>
      <div className="tickets-workspace">
        <div className="tickets-header">
          <div className="tickets-title-row">
            <h1>Tickets</h1>
            <Link href="/tickets/new" className="tickets-add-btn">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Add ticket
            </Link>
          </div>

          <div className="tickets-toolbar">
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} aria-label="Filter by status">
              {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select value={priorityFilter} onChange={(e) => { setPriorityFilter(e.target.value); setPage(1); }} aria-label="Filter by priority">
              {PRIORITY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort by">
              <option value="createdAt:desc">Newest first</option>
              <option value="createdAt:asc">Oldest first</option>
              <option value="priority:desc">Priority</option>
            </select>
          </div>
        </div>

        {error && <p className="tickets-error" role="alert">⚠️ {error}</p>}

        {loading ? (
          <p className="tickets-empty">Loading tickets…</p>
        ) : tickets.length === 0 ? (
          <div className="tickets-empty">
            <h2>No tickets found</h2>
            <p>Try adjusting filters or <Link href="/tickets/new">create a ticket</Link>.</p>
          </div>
        ) : (
          <div className="tickets-table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Contact</th>
                  <th>Company</th>
                  <th>Owner</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <Link href={`/tickets/${t.id}`} className="tickets-title-link">{t.title}</Link>
                    </td>
                    <td>
                      <span className="tickets-status" style={{ background: t.status === "open" ? "#dbeafe" : t.status === "resolved" ? "#d1fae5" : t.status === "closed" ? "#f3f4f6" : "#fef3c7", color: t.status === "open" ? "#1d4ed8" : t.status === "resolved" ? "#065f46" : t.status === "closed" ? "#374151" : "#92400e" }}>
                        {t.status || "—"}
                      </span>
                    </td>
                    <td>
                      <span className="tickets-priority" style={{ color: priorityColor(t.priority) }}>
                        {t.priority || "—"}
                      </span>
                    </td>
                    <td className="tickets-muted">{t.contact ? [t.contact.firstName, t.contact.lastName].filter(Boolean).join(" ") : "—"}</td>
                    <td className="tickets-muted">{t.company?.name || "—"}</td>
                    <td className="tickets-muted">{t.user?.name || "—"}</td>
                    <td className="tickets-muted">{formatDate(t.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {total > 0 && (
          <div className="tickets-pagination">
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

        <div className="tickets-footer">
          <span className="tickets-count">{total} tickets</span>
        </div>
      </div>
    </AppLayout>
  );
}
