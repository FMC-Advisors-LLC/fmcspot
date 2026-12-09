"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";

interface CampaignDetail {
  id: string;
  name: string;
  type: string | null;
  status: string | null;
  budget: string | null;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  user?: { id: string; name: string; email: string } | null;
  contacts?: { id: string; contact: { id: string; firstName?: string; lastName?: string; email: string } }[];
  deals?: { id: string; title: string; amount?: number | string }[];
}

function formatDate(d: string | null): string {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function formatCurrency(b: string | number | null | undefined): string {
  if (b === null || b === undefined || b === "") return "—";
  const n = typeof b === "number" ? b : parseFloat(b);
  return isNaN(n) ? "—" : `$${n.toLocaleString()}`;
}

export default function CampaignDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/campaigns/${id}`, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) setCampaign(data);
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
  if (error || !campaign) return <AppLayout><p style={{ padding: 40 }}>{error || "Not found"}</p><Link href="/campaigns">← Back</Link></AppLayout>;

  const contacts = campaign.contacts || [];
  const deals = campaign.deals || [];

  return (
    <AppLayout>
      <div style={{ maxWidth: 800, margin: "40px auto", padding: "0 24px" }}>
        <Link href="/campaigns" style={{ color: "#316ba2", fontSize: 13 }}>← Back to Campaigns</Link>
        <h1 style={{ fontSize: 24, fontWeight: 600, margin: "16px 0 8px" }}>{campaign.name}</h1>
        <p style={{ color: "#647180", fontSize: 13, marginBottom: 24 }}>
          {campaign.type || "—"} · {campaign.status || "—"} · {formatDate(campaign.startDate)} – {formatDate(campaign.endDate)}
        </p>

        <div style={{ background: "#fff", border: "1px solid #e3e7ec", borderRadius: 12, padding: 20, marginBottom: 16 }}>
          <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>Details</h2>
          <dl style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: "8px 16px", fontSize: 14 }}>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Type</dt>
            <dd style={{ textTransform: "capitalize" }}>{campaign.type || "—"}</dd>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Status</dt>
            <dd style={{ textTransform: "capitalize" }}>{campaign.status || "—"}</dd>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Budget</dt>
            <dd>{formatCurrency(campaign.budget)}</dd>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Start Date</dt>
            <dd>{formatDate(campaign.startDate)}</dd>
            <dt style={{ color: "#647180", fontWeight: 500 }}>End Date</dt>
            <dd>{formatDate(campaign.endDate)}</dd>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Owner</dt>
            <dd>{campaign.user?.name || "—"}</dd>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Created</dt>
            <dd>{formatDate(campaign.createdAt)}</dd>
          </dl>
        </div>

        <div style={{ background: "#fff", border: "1px solid #e3e7ec", borderRadius: 12, padding: 20, marginBottom: 16 }}>
          <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>Contacts ({contacts.length})</h2>
          {contacts.length === 0 ? (
            <p style={{ color: "#647180", fontSize: 13 }}>No contacts associated with this campaign.</p>
          ) : (
            <div>
              {contacts.map((cc) => (
                <div key={cc.id} style={{ padding: "8px 0", borderBottom: "1px solid #edf0f3" }}>
                  <Link href={`/contacts/${cc.contact.id}`} style={{ color: "#316ba2", fontWeight: 500 }}>
                    {[cc.contact.firstName, cc.contact.lastName].filter(Boolean).join(" ") || cc.contact.email}
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ background: "#fff", border: "1px solid #e3e7ec", borderRadius: 12, padding: 20 }}>
          <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>Deals ({deals.length})</h2>
          {deals.length === 0 ? (
            <p style={{ color: "#647180", fontSize: 13 }}>No deals associated with this campaign.</p>
          ) : (
            <div>
              {deals.map((deal) => (
                <div key={deal.id} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #edf0f3" }}>
                  <Link href={`/deals/${deal.id}`} style={{ color: "#316ba2", fontWeight: 500 }}>{deal.title}</Link>
                  <span style={{ fontWeight: 600 }}>{formatCurrency(deal.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
