"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";

interface TicketDetail {
  id: string;
  title: string;
  description: string | null;
  status: string | null;
  priority: string | null;
  createdAt: string;
  contact?: { id: string; firstName?: string; lastName?: string; email: string } | null;
  company?: { id: string; name: string } | null;
  deal?: { id: string; title: string } | null;
  user?: { id: string; name: string; email: string } | null;
}

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric", month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit", timeZoneName: "short",
  });
}

export default function TicketDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/tickets/${id}`, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) setTicket(data);
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <AppLayout><p style={{ padding: 40 }}>Loading…</p></AppLayout>;
  if (error || !ticket) return <AppLayout><p style={{ padding: 40 }}>{error || "Not found"}</p><Link href="/tickets">← Back</Link></AppLayout>;

  return (
    <AppLayout>
      <div style={{ maxWidth: 800, margin: "40px auto", padding: "0 24px" }}>
        <Link href="/tickets" style={{ color: "#316ba2", fontSize: 13 }}>← Back to Tickets</Link>
        <h1 style={{ fontSize: 24, fontWeight: 600, margin: "16px 0 8px" }}>{ticket.title}</h1>
        <p style={{ color: "#647180", fontSize: 13, marginBottom: 24 }}>
          {ticket.status || "—"} · {ticket.priority || "—"} · {formatDate(ticket.createdAt)}
        </p>

        {ticket.description && (
          <div style={{ background: "#fff", border: "1px solid #e3e7ec", borderRadius: 12, padding: 20, marginBottom: 16 }}>
            <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Description</h2>
            <p style={{ color: "#596674", fontSize: 14, whiteSpace: "pre-wrap" }}>{ticket.description}</p>
          </div>
        )}

        <div style={{ background: "#fff", border: "1px solid #e3e7ec", borderRadius: 12, padding: 20 }}>
          <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>Details</h2>
          <dl style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: "8px 16px", fontSize: 14 }}>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Status</dt>
            <dd style={{ textTransform: "capitalize" }}>{ticket.status || "—"}</dd>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Priority</dt>
            <dd style={{ textTransform: "capitalize" }}>{ticket.priority || "—"}</dd>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Contact</dt>
            <dd>{ticket.contact ? <Link href={`/contacts/${ticket.contact.id}`} style={{ color: "#316ba2" }}>{[ticket.contact.firstName, ticket.contact.lastName].filter(Boolean).join(" ") || ticket.contact.email}</Link> : "—"}</dd>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Company</dt>
            <dd>{ticket.company ? <Link href={`/companies/${ticket.company.id}`} style={{ color: "#316ba2" }}>{ticket.company.name}</Link> : "—"}</dd>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Deal</dt>
            <dd>{ticket.deal ? <Link href={`/deals/${ticket.deal.id}`} style={{ color: "#316ba2" }}>{ticket.deal.title}</Link> : "—"}</dd>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Owner</dt>
            <dd>{ticket.user?.name || "—"}</dd>
          </dl>
        </div>
      </div>
    </AppLayout>
  );
}
