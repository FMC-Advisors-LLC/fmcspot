"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";
import "./companies.css";

interface Company {
  id: string;
  name: string;
  domain: string | null;
  industry: string | null;
  size: string | null;
  city: string | null;
  countryRegion: string | null;
  phoneNumber: string | null;
  lifecycleStage: string | null;
  leadStatus: string | null;
  ownerId: string | null;
  lastActivityDate: string | null;
  createdAt: string;
  owner?: { id: string; name: string; email: string } | null;
}

const LIFECYCLE_OPTIONS = [
  { value: "", label: "All lifecycle stages" },
  { value: "subscriber", label: "Subscriber" },
  { value: "lead", label: "Lead" },
  { value: "marketingqualifiedlead", label: "Marketing Qualified" },
  { value: "salesqualifiedlead", label: "Sales Qualified" },
  { value: "opportunity", label: "Opportunity" },
  { value: "customer", label: "Customer" },
  { value: "evangelist", label: "Evangelist" },
  { value: "other", label: "Other" },
];

const LEAD_STATUS_OPTIONS = [
  { value: "", label: "All lead statuses" },
  { value: "new", label: "New" },
  { value: "contacting", label: "Contacting" },
  { value: "qualified", label: "Qualified" },
  { value: "unqualified", label: "Unqualified" },
  { value: "other", label: "Other" },
];

const LEAD_STATUS_LABELS: Record<string, string> = {
  new: "New",
  contacting: "Attempting to contact",
  qualified: "Qualified",
  unqualified: "Unqualified",
  other: "Other",
};

const LIFECYCLE_LABELS: Record<string, string> = {
  subscriber: "Subscriber",
  lead: "Lead",
  marketingqualifiedlead: "Marketing Qualified",
  salesqualifiedlead: "Sales Qualified",
  opportunity: "Opportunity",
  customer: "Customer",
  evangelist: "Evangelist",
  other: "Other",
};

type Tab = "all" | "mine";

function formatDate(d: string | null): string {
  if (!d) return "—";
  const dt = new Date(d);
  return dt.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function CompanyIcon({ name }: { name: string }) {
  const colors = ["#3b82f6", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#06b6d4", "#ef4444"];
  const idx = name.charCodeAt(0) % colors.length;
  return (
    <span
      className="companies-avatar"
      style={{ background: colors[idx] }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [search, setSearch] = useState("");
  const [lifecycleFilter, setLifecycleFilter] = useState("");
  const [leadStatusFilter, setLeadStatusFilter] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt:desc");
  const [tab, setTab] = useState<Tab>("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showFilters, setShowFilters] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [cloning, setCloning] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const fetchCompanies = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(limit),
          sort: sortBy,
        });
        if (search) params.set("search", search);
        if (lifecycleFilter) params.set("lifecycleStage", lifecycleFilter);
        if (leadStatusFilter) params.set("leadStatus", leadStatusFilter);
        if (ownerFilter) params.set("ownerId", ownerFilter);
        if (tab === "mine") params.set("ownerId", "me");
        const res = await fetch(`/api/companies?${params}`, {
          headers: getAuthHeaders(),
          signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        const json = await res.json();
        setCompanies(json.data || []);
        setTotal(json.pagination?.total || 0);
      } catch (err: unknown) {
        if (!signal?.aborted) setError(err instanceof Error ? err.message : "Failed to load companies");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [page, limit, search, lifecycleFilter, leadStatusFilter, ownerFilter, sortBy, tab]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchCompanies(controller.signal);
    return () => controller.abort();
  }, [fetchCompanies]);

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const totalPages = Math.ceil(total / limit) || 1;

  const pageNumbers = useMemo(() => {
    const pages: (number | "...")[] = [];
    const range = 2;
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= page - range && i <= page + range)) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== "...") {
        pages.push("...");
      }
    }
    return pages;
  }, [page, totalPages]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === companies.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(companies.map((c) => c.id)));
    }
  };

  const deleteCompanies = async (ids: string[]) => {
    if (ids.length === 0) return;
    setDeleting(true);
    try {
      for (const id of ids) {
        const res = await fetch(`/api/companies/${id}`, {
          method: "DELETE",
          headers: getAuthHeaders(),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || `Failed to delete company`);
        }
      }
      setSelectedIds(new Set());
      fetchCompanies();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete companies");
    } finally {
      setDeleting(false);
    }
  };

  const cloneCompanies = async () => {
    if (selectedIds.size === 0) {
      alert("Select at least one company to clone");
      return;
    }
    setCloning(true);
    try {
      for (const id of selectedIds) {
        const res = await fetch(`/api/companies/${id}`, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error(`Could not fetch company: HTTP ${res.status}`);
        const company = await res.json();
        const { id: _id, createdAt: _c, updatedAt: _u, userId: _y, owner: _o, ...rest } = company;
        const res2 = await fetch("/api/companies", {
          method: "POST",
          headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
          body: JSON.stringify({ ...rest, name: `${company.name} (Copy)` }),
        });
        if (!res2.ok) throw new Error(`Could not clone ${company.name}: HTTP ${res2.status}`);
      }
      setSelectedIds(new Set());
      fetchCompanies();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to clone companies");
    } finally {
      setCloning(false);
    }
  };

  const exportCSV = () => {
    const headers = ["Name", "Domain", "Industry", "Size", "Phone", "City", "Lead Status", "Lifecycle", "Owner", "Created"];
    const rows = companies.map((c) => [
      c.name,
      c.domain || "",
      c.industry || "",
      c.size || "",
      c.phoneNumber || "",
      c.city || "",
      LEAD_STATUS_LABELS[c.leadStatus || ""] || c.leadStatus || "",
      LIFECYCLE_LABELS[c.lifecycleStage || ""] || c.lifecycleStage || "",
      c.owner?.name || "",
      formatDate(c.createdAt),
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `companies-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const allSelected = companies.length > 0 && selectedIds.size === companies.length;

  return (
    <AppLayout>
      <div className="companies-workspace">
        {/* Header */}
        <div className="companies-header">
          <div className="companies-title-row">
            <h1 className="companies-title">
              Companies
              <button
                className="companies-title-chevron"
                aria-label="Companies menu"
                onClick={() => alert("Company views menu")}
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <path d="M3 5l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </h1>
            <Link href="/companies/new" className="companies-add-btn">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Add companies
            </Link>
          </div>

          {/* Tabs */}
          <div className="companies-tabs" role="tablist">
            <button
              role="tab"
              aria-selected={tab === "all"}
              className={`companies-tab ${tab === "all" ? "active" : ""}`}
              onClick={() => { setTab("all"); setPage(1); }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <rect x="1" y="1" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1" />
                <rect x="8" y="1" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1" />
                <rect x="1" y="8" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1" />
                <rect x="8" y="8" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1" />
              </svg>
              All companies
            </button>
            <button
              role="tab"
              aria-selected={tab === "mine"}
              className={`companies-tab ${tab === "mine" ? "active" : ""}`}
              onClick={() => { setTab("mine"); setPage(1); }}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <circle cx="7" cy="5" r="3" stroke="currentColor" strokeWidth="1" />
                <path d="M2 13c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="currentColor" strokeWidth="1" />
              </svg>
              My companies
            </button>
            <button
              className="companies-tab-add"
              aria-label="Add view"
              onClick={() => alert("Create a saved view")}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>

          {/* Toolbar */}
          <div className="companies-toolbar">
            <div className="companies-search">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.2" />
                <path d="M9.5 9.5L13 13" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              <input
                ref={searchRef}
                type="text"
                placeholder="Search (/)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search companies"
              />
            </div>

            <button
              className={`companies-filter-btn ${showFilters ? "active" : ""}`}
              onClick={() => setShowFilters(!showFilters)}
              aria-expanded={showFilters}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M1 3h12M3 7h8M5 11h4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              Filter
            </button>

            <div className="companies-sort">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M3 3v8M3 3l-1.5 1.5M3 3l1.5 1.5M11 11V3M11 11l-1.5-1.5M11 11l1.5-1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort by"
              >
                <option value="createdAt:desc">Newest first</option>
                <option value="createdAt:asc">Oldest first</option>
                <option value="name:asc">Name A–Z</option>
                <option value="name:desc">Name Z–A</option>
                <option value="lastActivityDate:desc">Most recent activity</option>
              </select>
            </div>

            <div className="companies-view-controls">
              <button aria-label="List view" className="active">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M1 3h12M1 7h12M1 11h12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              </button>
              <button aria-label="Card view" onClick={() => alert("Card view coming soon")}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <rect x="1" y="1" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1" />
                  <rect x="8" y="1" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1" />
                  <rect x="1" y="8" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1" />
                  <rect x="8" y="8" width="5" height="5" rx="1" stroke="currentColor" strokeWidth="1" />
                </svg>
              </button>
              <button aria-label="More options" onClick={() => alert("More options")}>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <circle cx="3" cy="7" r="1" fill="currentColor" />
                  <circle cx="7" cy="7" r="1" fill="currentColor" />
                  <circle cx="11" cy="7" r="1" fill="currentColor" />
                </svg>
              </button>
            </div>
          </div>

          {/* Filters panel */}
          {showFilters && (
            <div className="companies-filters" role="group" aria-label="Filters">
              <label className="companies-filter-field">
                <span>Lifecycle stage</span>
                <select
                  value={lifecycleFilter}
                  onChange={(e) => { setLifecycleFilter(e.target.value); setPage(1); }}
                >
                  {LIFECYCLE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>

              <label className="companies-filter-field">
                <span>Lead status</span>
                <select
                  value={leadStatusFilter}
                  onChange={(e) => { setLeadStatusFilter(e.target.value); setPage(1); }}
                >
                  {LEAD_STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>

              <button
                className="companies-filter-clear"
                onClick={() => {
                  setLifecycleFilter("");
                  setLeadStatusFilter("");
                  setOwnerFilter("");
                  setPage(1);
                }}
              >
                Clear all
              </button>
            </div>
          )}

          {/* Selection bar */}
          {selectedIds.size > 0 && (
            <div className="companies-options">
              <span>{selectedIds.size} selected</span>
              <button disabled={deleting || loading} onClick={() => void deleteCompanies([...selectedIds])}>
                Delete selected
              </button>
              <button onClick={() => setSelectedIds(new Set())}>Cancel</button>
            </div>
          )}

          {/* Error */}
          {error && (
            <p className="companies-error" role="alert">
              ⚠️ {error}
            </p>
          )}

          {/* Table */}
          {loading ? (
            <p className="companies-empty" role="status">Loading companies…</p>
          ) : companies.length === 0 ? (
            <div className="companies-empty">
              <h2>No companies found</h2>
              <p>Try adjusting your filters or <Link href="/companies/new">create a company</Link>.</p>
            </div>
          ) : (
            <div className="companies-table-scroll" tabIndex={0} aria-label="Companies table">
              <table>
                <thead>
                  <tr>
                    <th className="companies-col-check">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleSelectAll}
                        aria-label="Select all companies"
                      />
                    </th>
                    <th>Company name</th>
                    <th>Company owner</th>
                    <th>Last activity date</th>
                    <th>Lead status</th>
                    <th>Create Date</th>
                    <th>Phone Number</th>
                  </tr>
                </thead>
                <tbody>
                  {companies.map((company) => (
                    <tr key={company.id} className={selectedIds.has(company.id) ? "selected" : ""}>
                      <td className="companies-col-check">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(company.id)}
                          onChange={() => toggleSelect(company.id)}
                          aria-label={`Select ${company.name}`}
                        />
                      </td>
                      <td>
                        <Link href={`/companies/${company.id}`} className="companies-name-cell">
                          <CompanyIcon name={company.name} />
                          <span className="companies-name-text">{company.name}</span>
                        </Link>
                      </td>
                      <td className="companies-muted">
                        {company.owner?.name || "No owner"}
                      </td>
                      <td className="companies-muted">
                        {formatDate(company.lastActivityDate)}
                      </td>
                      <td>
                        {company.leadStatus
                          ? LEAD_STATUS_LABELS[company.leadStatus] || company.leadStatus
                          : "—"}
                      </td>
                      <td className="companies-muted">
                        {formatDate(company.createdAt)}
                      </td>
                      <td>
                        {company.phoneNumber ? (
                          <a href={`tel:${company.phoneNumber}`} className="companies-phone">
                            {company.phoneNumber}
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {total > 0 && (
            <div className="companies-pagination">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="companies-page-btn"
              >
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <path d="M7.5 3L4.5 6l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Prev
              </button>
              {pageNumbers.map((n, i) =>
                n === "..." ? (
                  <span key={`dots-${i}`} className="companies-page-dots">…</span>
                ) : (
                  <button
                    key={n}
                    className={`companies-page-num ${n === page ? "active" : ""}`}
                    onClick={() => setPage(n)}
                  >
                    {n}
                  </button>
                )
              )}
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="companies-page-btn"
              >
                Next
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <path d="M4.5 3l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <select
                value={limit}
                onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                className="companies-page-size"
                aria-label="Rows per page"
              >
                <option value={25}>25 per page</option>
                <option value={50}>50 per page</option>
                <option value={100}>100 per page</option>
              </select>
            </div>
          )}

          {/* Footer */}
          <div className="companies-footer">
            <div className="companies-footer-left">
              <span className="companies-count-pill">{total} companies</span>
            </div>
            <div className="companies-footer-center">
              <div className="companies-ask">
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <path d="M7 1l1.5 3.5L12 6l-3.5 1.5L7 11 5.5 7.5 2 6l3.5-1.5L7 1z" fill="#f59e0b" />
                </svg>
                <input
                  type="text"
                  placeholder="Ask anything"
                  aria-label="Ask anything about companies"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const val = (e.target as HTMLInputElement).value.trim();
                      if (val) { setSearch(val); setPage(1); }
                    }
                  }}
                />
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                  <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1" />
                  <path d="M7 4v3l2 2" stroke="currentColor" strokeWidth="1" strokeLinecap="round" />
                </svg>
              </div>
            </div>
            <div className="companies-footer-right">
              <button
                className="companies-footer-btn"
                onClick={() => fetchCompanies()}
                aria-label="Refresh companies"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M13 8a5 5 0 11-1.5-3.5M13 2v3h-3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button className="companies-footer-btn" onClick={exportCSV}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M8 2v8M5 7l3 3 3-3M3 13h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Export
              </button>
              <button
                className="companies-footer-btn"
                onClick={() => void cloneCompanies()}
                disabled={cloning || selectedIds.size === 0}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <rect x="5" y="5" width="8" height="8" rx="1" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M3 11V3h8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Clone
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
