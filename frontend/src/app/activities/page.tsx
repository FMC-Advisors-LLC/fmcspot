"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";
import "./activities.css";

interface Activity {
  id: string;
  type: string;
  direction: string | null;
  subject: string;
  description: string | null;
  contactId: string | null;
  companyId: string | null;
  dealId: string | null;
  createdAt: string;
  contact?: { id: string; firstName?: string; lastName?: string } | null;
  company?: { id: string; name: string } | null;
  deal?: { id: string; title: string } | null;
}

const TYPE_OPTIONS = [
  { value: "", label: "All types" },
  { value: "call", label: "Call" },
  { value: "email", label: "Email" },
  { value: "meeting", label: "Meeting" },
  { value: "note", label: "Note" },
  { value: "task", label: "Task" },
  { value: "ticket", label: "Ticket" },
  { value: "other", label: "Other" },
];

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric", month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit", timeZoneName: "short",
  });
}

function typeIcon(type: string): string {
  const map: Record<string, string> = {
    call: "📞", email: "📧", meeting: "📅",
    note: "📝", task: "✅", ticket: "🎫", other: "📌",
  };
  return map[type] || "📌";
}

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [typeFilter, setTypeFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt:desc");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActivities = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page), limit: String(limit), sort: sortBy,
      });
      if (typeFilter) params.set("type", typeFilter);
      const res = await fetch(`/api/activities?${params}`, { headers: getAuthHeaders(), signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setActivities(json.data || []);
      setTotal(json.pagination?.total || 0);
    } catch (err: unknown) {
      if (!signal?.aborted) setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, limit, typeFilter, sortBy]);

  useEffect(() => {
    const c = new AbortController();
    fetchActivities(c.signal);
    return () => c.abort();
  }, [fetchActivities]);

  const totalPages = Math.ceil(total / limit) || 1;

  return (
    <AppLayout>
      <div className="activities-workspace">
        <div className="activities-header">
          <div className="activities-title-row">
            <h1>Activities</h1>
            <Link href="/activities/new" className="activities-add-btn">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Add activity
            </Link>
          </div>

          <div className="activities-toolbar">
            <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} aria-label="Filter by type">
              {TYPE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} aria-label="Sort by">
              <option value="createdAt:desc">Newest first</option>
              <option value="createdAt:asc">Oldest first</option>
            </select>
          </div>
        </div>

        {error && <p className="activities-error" role="alert">⚠️ {error}</p>}

        {loading ? (
          <p className="activities-empty">Loading activities…</p>
        ) : activities.length === 0 ? (
          <div className="activities-empty">
            <h2>No activities found</h2>
            <p>Try adjusting filters or <Link href="/activities/new">create an activity</Link>.</p>
          </div>
        ) : (
          <div className="activities-list">
            {activities.map((a) => (
              <Link key={a.id} href={`/activities/${a.id}`} className="activities-item">
                <span className="activities-icon" aria-hidden="true">{typeIcon(a.type)}</span>
                <div className="activities-item-body">
                  <strong>{a.subject}</strong>
                  {a.description && <p>{a.description}</p>}
                  <div className="activities-meta">
                    <span>{a.type}</span>
                    {a.contact && <span>{[a.contact.firstName, a.contact.lastName].filter(Boolean).join(" ")}</span>}
                    {a.company && <span>{a.company.name}</span>}
                    {a.deal && <span>{a.deal.title}</span>}
                  </div>
                </div>
                <time>{formatDate(a.createdAt)}</time>
              </Link>
            ))}
          </div>
        )}

        {total > 0 && (
          <div className="activities-pagination">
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

        <div className="activities-footer">
          <span className="activities-count">{total} activities</span>
        </div>
      </div>
    </AppLayout>
  );
}
