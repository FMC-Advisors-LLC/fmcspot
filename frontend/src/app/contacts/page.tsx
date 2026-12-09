"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";
import "./contacts.css";

interface Contact {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  company?: string;
  companyLogo?: string;
  status: string;
  lifecycleStage?: string;
  leadStatus?: string;
  preferredChannels?: string;
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const LIFECYCLE_OPTIONS = [
  { value: "", label: "All Lifecycle Stages" },
  { value: "subscriber", label: "Subscriber" },
  { value: "lead", label: "Lead" },
  { value: "marketingqualifiedlead", label: "Marketing Qualified Lead" },
  { value: "salesqualifiedlead", label: "Sales Qualified Lead" },
  { value: "opportunity", label: "Opportunity" },
  { value: "customer", label: "Customer" },
  { value: "evangelist", label: "Evangelist" },
  { value: "other", label: "Other" },
];

const LEAD_STATUS_OPTIONS = [
  { value: "", label: "All Lead Statuses" },
  { value: "new", label: "New" },
  { value: "contacting", label: "Contacting" },
  { value: "qualified", label: "Qualified" },
  { value: "unqualified", label: "Unqualified" },
  { value: "other", label: "Other" },
];

const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "firstName:asc", label: "Name A→Z" },
  { value: "firstName:desc", label: "Name Z→A" },
];

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 25, total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [search, setSearch] = useState("");
  const [footerSearch, setFooterSearch] = useState("");
  const [cloning, setCloning] = useState(false);
  const [lifecycleFilter, setLifecycleFilter] = useState("");
  const [leadStatusFilter, setLeadStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt:desc");
  const [tab, setTab] = useState("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [routesOpen, setRoutesOpen] = useState(false);
  const routesButton = useRef<HTMLButtonElement>(null);
  const filtersButton = useRef<HTMLButtonElement>(null);
  const columnsButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (columnsOpen) columnsButton.current?.focus();
      else if (filtersOpen) filtersButton.current?.focus();
      else if (routesOpen) routesButton.current?.focus();
      setColumnsOpen(false); setFiltersOpen(false); setRoutesOpen(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [columnsOpen, filtersOpen, routesOpen]);
  const [showCompany, setShowCompany] = useState(false);
  const [showDate, setShowDate] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fetchContacts = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit), sort: sortBy });
      if (search) params.set("search", search);
      const lifecycle = tab === "customer" ? tab : lifecycleFilter;
      if (lifecycle) params.set("lifecycleStage", lifecycle);
      if (tab === "unsubscribed") params.set("status", "unsubscribed");
      if (leadStatusFilter) params.set("leadStatus", leadStatusFilter);
      const res = await fetch(`/api/contacts?${params}`, { headers: getAuthHeaders(), signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data = await res.json();
      if (signal?.aborted) return;
      setContacts(data.data || []);
      if (data.pagination) {
        setPagination(data.pagination);
        if (page > Math.max(1, data.pagination.totalPages)) setPage(Math.max(1, data.pagination.totalPages));
      }
    } catch (err: unknown) {
      if (!signal?.aborted) setError(err instanceof Error ? err.message : "Failed to load contacts");
    } finally { if (!signal?.aborted) setLoading(false); }
  }, [page, limit, search, lifecycleFilter, leadStatusFilter, sortBy, tab]);
  useEffect(() => {
    const controller = new AbortController();
    void fetchContacts(controller.signal);
    return () => controller.abort();
  }, [fetchContacts]);
  // Selection belongs to the current view, never to unseen pages or filters.
  useEffect(() => { setSelectedIds(new Set()); }, [page, limit, search, lifecycleFilter, leadStatusFilter, sortBy, tab]);
  const allSelected = contacts.length > 0 && contacts.every(c => selectedIds.has(c.id));
  const toggleSelect = (id: string) => setSelectedIds(prev => {
    const next = new Set(prev); if (next.has(id)) next.delete(id); else next.add(id); return next;
  });
  const deleteContacts = async (ids: string[]) => {
    if (!confirm(`Delete ${ids.length === 1 ? "this contact" : `${ids.length} contacts`}?`)) return;
    setDeleting(true);
    try {
      for (const id of ids) {
        const res = await fetch(`/api/contacts/${id}`, { method: "DELETE", headers: getAuthHeaders() });
        if (!res.ok) throw new Error("Failed to delete contact");
        setSelectedIds(prev => { const next = new Set(prev); next.delete(id); return next; });
      }
    } catch (err: unknown) { alert(err instanceof Error ? err.message : "Failed to delete contact"); }
    finally { setDeleting(false); void fetchContacts(); }
  };
  const cloneContacts = async () => {
    const copies: { contact: Contact; email: string }[] = [];
    for (const contact of contacts.filter(c => selectedIds.has(c.id))) {
      const email = prompt(`New email for copy of ${contact.email} (basic fields only):`);
      if (email === null) return;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.trim() === contact.email || copies.some(c => c.email === email.trim())) { alert("Each copy requires a different valid email."); return; }
      copies.push({ contact, email: email.trim() });
    }
    if (!copies.length) return;
    setCloning(true);
    try {
      for (const { contact, email } of copies) {
        const res = await fetch("/api/contacts", { method: "POST", headers: { ...getAuthHeaders(), "Content-Type": "application/json" }, body: JSON.stringify({ email, firstName: contact.firstName, lastName: contact.lastName, phone: contact.phone, company: contact.company, status: contact.status }) });
        if (!res.ok) throw new Error(`Could not clone ${contact.email}: HTTP ${res.status}`);
        setSelectedIds(prev => { const next = new Set(prev); next.delete(contact.id); return next; });
      }
    } catch (err: unknown) { alert(err instanceof Error ? err.message : "Failed to clone contacts"); }
    finally { setCloning(false); void fetchContacts(); }
  };
  const fullName = (c: Contact) => [c.firstName, c.lastName].filter(Boolean).join(" ") || c.email;
  const leadLabel = (value?: string) => value === "contacting" ? "Attempting to contact" : value ? value.replace(/([A-Z])/g, " $1").replace(/^./, s => s.toUpperCase()) : "—";
  const pages = useMemo(() => {
    const total = Math.max(1, pagination.totalPages);
    if (total <= 11) return Array.from({ length: total }, (_, i) => i + 1);
    return Array.from(new Set([1, ...Array.from({ length: 5 }, (_, i) => page - 2 + i).filter(n => n > 1 && n < total), total])).sort((a, b) => a - b);
  }, [page, pagination.totalPages]);
  const exportCSV = () => {
    const cell = (value?: string) => `"${(value || "").replace(/^[=+@\-\t\r]/, "'$&").replace(/"/g, '""')}"`;
    const rows = [["Name", "Email", "Phone Number", "Lead status", "Company", "Create Date"], ...contacts.map(c => [fullName(c), c.email, c.phone, leadLabel(c.leadStatus), c.company, c.createdAt])];
    const url = URL.createObjectURL(new Blob(["\uFEFF" + rows.map(row => row.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a"); a.href = url; a.download = "contacts.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 0);
  };
  return <AppLayout><section className="contacts-workspace" aria-label="Contacts workspace">
    <header className="contacts-heading">
      <div className="contacts-route-picker"><h1>Contacts</h1><button ref={routesButton} className="contacts-route-button" aria-label="Related CRM pages" aria-expanded={routesOpen} aria-controls="contacts-routes" onClick={() => { setRoutesOpen(v => !v); setFiltersOpen(false); setColumnsOpen(false); }}><TopIcon kind="chevron" /></button>
        {routesOpen && <nav id="contacts-routes" className="contacts-route-menu" aria-label="Related CRM pages"><Link href="/companies">Companies</Link><Link href="/deals">Deals</Link><Link href="/tasks">Tasks</Link></nav>}
      </div><Link className="contacts-add" href="/contacts/new">+ Add contacts</Link>
    </header>
    <nav className="contacts-tabs" aria-label="Contact views">{[{ value: "all", label: "All contacts" }, { value: "subscriber", label: "Newsletter subscribers" }, { value: "unsubscribed", label: "Unsubscribed" }, { value: "customer", label: "All customers" }].map(t => <button key={t.value} disabled={t.value === "subscriber"} title={t.value === "subscriber" ? "Newsletter subscription views are not supported; lifecycle Subscriber is available in Filter." : undefined} aria-current={tab === t.value ? "page" : undefined} onClick={() => { setTab(t.value); setPage(1); }}>{t.label}</button>)}<button disabled aria-label="Add saved view" title="Saved contact views are not available yet"><TopIcon kind="plus" /></button></nav>
    <div className="contacts-toolbar">
      <label className="contacts-search"><TopIcon kind="search" /><input aria-label="Search contacts" placeholder="Search" value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} /></label>
      <button ref={filtersButton} className="contacts-filter-button" aria-expanded={filtersOpen} aria-controls="contacts-filters" onClick={() => { setFiltersOpen(v => !v); setColumnsOpen(false); setRoutesOpen(false); }}><TopIcon kind="filter" />Filter<TopIcon kind="chevron" /></button>
      <label className="contacts-sort">Sort by <select aria-label="Sort contacts" value={sortBy} onChange={e => { setSortBy(e.target.value); setPage(1); }}>{SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
      <div className="contacts-view-controls"><button disabled aria-label="Table view" title="Only table view is supported"><TopIcon kind="table" /></button><button ref={columnsButton} className="contacts-columns-button" aria-label="Choose visible columns" title="Choose visible columns" aria-expanded={columnsOpen} aria-controls="contacts-columns" onClick={() => { setColumnsOpen(v => !v); setFiltersOpen(false); setRoutesOpen(false); }}><TopIcon kind="columns" /><TopIcon kind="chevron" /></button></div>
    </div>
    {filtersOpen && <div id="contacts-filters" className="contacts-options"><select aria-label="Lifecycle stage" value={lifecycleFilter} disabled={tab === "customer"} onChange={e => { setLifecycleFilter(e.target.value); setPage(1); }}>{LIFECYCLE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select><select aria-label="Lead status" value={leadStatusFilter} onChange={e => { setLeadStatusFilter(e.target.value); setPage(1); }}>{LEAD_STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select><button onClick={() => { setSearch(""); setLifecycleFilter(""); setLeadStatusFilter(""); setTab("all"); setPage(1); }}>Clear filters</button></div>}
    {columnsOpen && <div id="contacts-columns" className="contacts-options contacts-columns-popover" role="group" aria-label="Visible columns"><label><input type="checkbox" checked={showCompany} onChange={e => setShowCompany(e.target.checked)} /> Company</label><label><input type="checkbox" checked={showDate} onChange={e => setShowDate(e.target.checked)} /> Create Date</label></div>}
    {selectedIds.size > 0 && <div className="contacts-options"><span>{selectedIds.size} selected</span><button disabled={deleting || loading} onClick={() => void deleteContacts([...selectedIds])}>Delete selected</button><button onClick={() => setSelectedIds(new Set())}>Cancel</button></div>}
    {error && <p className="contacts-error" role="alert">{error}</p>}
    {loading ? <p className="contacts-empty" role="status">Loading contacts…</p> : contacts.length === 0 ? <div className="contacts-empty"><h2>No contacts found</h2><p>Try adjusting your filters or <Link href="/contacts/new">create a contact</Link>.</p></div> : <div className="contacts-table-scroll" tabIndex={0} aria-label="Contacts table"><table><thead><tr><th className="contacts-check"><input type="checkbox" aria-label="Select all contacts on this page" checked={allSelected} ref={el => { if (el) el.indeterminate = selectedIds.size > 0 && !allSelected; }} onChange={() => setSelectedIds(allSelected ? new Set() : new Set(contacts.map(c => c.id)))} /></th><th>Name</th><th>Email</th><th>Phone Number</th><th>Lead status</th>{showCompany && <th>Company</th>}{showDate && <th>Create Date</th>}<th><span className="contacts-sr-only">Actions</span></th></tr></thead><tbody>{contacts.map(c => <tr key={c.id} className={selectedIds.has(c.id) ? "is-selected" : ""}><td><input type="checkbox" aria-label={`Select ${fullName(c)}`} checked={selectedIds.has(c.id)} onChange={() => toggleSelect(c.id)} /></td><td><div className="contacts-name"><span className="contacts-avatar" aria-hidden="true">{[c.firstName, c.lastName].filter(Boolean).map(n => n![0]).join("").slice(0, 2).toUpperCase() || c.email.slice(0, 2).toUpperCase()}</span><Link href={`/contacts/${c.id}`}>{fullName(c)} <span className="contacts-disclosure" aria-hidden="true">›</span></Link></div></td><td><a href={`mailto:${c.email}`}>{c.email}</a></td><td>{c.phone ? <a className="contacts-phone" href={`tel:${c.phone}`}>{c.phone}</a> : "—"}</td><td>{leadLabel(c.leadStatus)}</td>{showCompany && <td>{c.company || "—"}</td>}{showDate && <td>{c.createdAt ? new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—"}</td>}<td><button className="contacts-delete" disabled={deleting} aria-label={`Delete ${fullName(c)}`} onClick={() => void deleteContacts([c.id])}>×</button></td></tr>)}</tbody></table></div>}
    <div className="contacts-pagination"><nav aria-label="Pagination"><button disabled={loading || page <= 1} onClick={() => setPage(p => p - 1)}><FooterIcon kind="prev" />Prev</button>{pages.map((n, i) => <span key={n}>{i > 0 && n - pages[i - 1] > 1 && <span className="contacts-ellipsis">…</span>}<button aria-current={page === n ? "page" : undefined} disabled={loading} onClick={() => setPage(n)}>{n}</button></span>)}<button disabled={loading || page >= pagination.totalPages} onClick={() => setPage(p => p + 1)}>Next<FooterIcon kind="next" /></button></nav><select aria-label="Rows per page" value={limit} onChange={e => { setLimit(Number(e.target.value)); setPage(1); }}>{[25, 50, 100].map(n => <option key={n} value={n}>{n} per page</option>)}</select></div>
    <footer className="contacts-footer">
      <span className="contacts-count">{pagination.total.toLocaleString()} contacts</span>
      <form className="contacts-ask" role="search" aria-label="Footer contact search" onSubmit={e => { e.preventDefault(); setSearch(footerSearch.trim()); setPage(1); }}>
        <FooterIcon kind="sparkle" /><input aria-label="Ask anything — search contacts by name or email (not AI)" title="Search contacts by name or email" placeholder="Ask anything" value={footerSearch} onChange={e => setFooterSearch(e.target.value)} /><button type="submit" aria-label="Submit contact search" title="Search contacts"><FooterIcon kind="next" /></button>
      </form>
      <div className="contacts-footer-actions">
        <button className="contacts-refresh" disabled={loading || deleting || cloning} onClick={() => void fetchContacts()} aria-label="Refresh contacts" title="Refresh contacts"><FooterIcon kind="refresh" /></button>
        <button disabled={loading || !contacts.length} onClick={exportCSV} title="Export contacts on the current page"><FooterIcon kind="export" />Export</button>
        <button disabled={loading || deleting || cloning || !selectedIds.size} onClick={() => void cloneContacts()} aria-label="Clone selected contacts with new email addresses" title="Copy selected contacts' basic fields; new email addresses required"><FooterIcon kind="copy" />{cloning ? "Cloning…" : "Clone"}</button>
      </div>
    </footer>
  </section></AppLayout>;
}

function FooterIcon({ kind }: { kind: "prev" | "next" | "sparkle" | "refresh" | "export" | "copy" }) {
  const paths = { prev: "m14 6-6 6 6 6", next: "m10 6 6 6-6 6", sparkle: "m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z M20 2v4 M18 4h4", refresh: "M20 7v5h-5 M20 12a8 8 0 1 0-2 6", export: "M12 3v12 m-4-4 4 4 4-4 M4 15v5h16v-5", copy: "M9 9h11v11H9Z M15 9V4H4v11h5" };
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]} /></svg>;
}

function TopIcon({ kind }: { kind: "chevron" | "plus" | "search" | "filter" | "table" | "columns" }) {
  const paths = { chevron: "m7 10 5 5 5-5", plus: "M12 5v14 M5 12h14", search: "M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0", filter: "M4 6h16 M7 12h10 M10 18h4", table: "M3 4h18v16H3Z M3 9h18 M8 9v11", columns: "M3 4h18v16H3Z M9 4v16 M15 4v16" };
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[kind]} /></svg>;
}
