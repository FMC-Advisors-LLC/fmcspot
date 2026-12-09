"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";

interface ActivityDetail {
  id: string;
  type: string;
  direction: string | null;
  subject: string;
  description: string | null;
  createdAt: string;
  contact?: { id: string; firstName?: string; lastName?: string; email: string } | null;
  company?: { id: string; name: string } | null;
  deal?: { id: string; title: string } | null;
}

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString("en-US", {
    year: "numeric", month: "short", day: "numeric",
    hour: "numeric", minute: "2-digit", timeZoneName: "short",
  });
}

export default function ActivityDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [activity, setActivity] = useState<ActivityDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/activities/${id}`, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled) setActivity(data);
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
  if (error || !activity) return <AppLayout><p style={{ padding: 40 }}>{error || "Not found"}</p><Link href="/activities">← Back</Link></AppLayout>;

  return (
    <AppLayout>
      <div style={{ maxWidth: 800, margin: "40px auto", padding: "0 24px" }}>
        <Link href="/activities" style={{ color: "#316ba2", fontSize: 13 }}>← Back to Activities</Link>
        <h1 style={{ fontSize: 24, fontWeight: 600, margin: "16px 0 8px" }}>{activity.subject}</h1>
        <p style={{ color: "#647180", fontSize: 13, marginBottom: 24 }}>
          {activity.type} · {formatDate(activity.createdAt)}
        </p>

        {activity.description && (
          <div style={{ background: "#fff", border: "1px solid #e3e7ec", borderRadius: 12, padding: 20, marginBottom: 16 }}>
            <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>Description</h2>
            <p style={{ color: "#596674", fontSize: 14, whiteSpace: "pre-wrap" }}>{activity.description}</p>
          </div>
        )}

        <div style={{ background: "#fff", border: "1px solid #e3e7ec", borderRadius: 12, padding: 20 }}>
          <h2 style={{ fontSize: 15, fontWeight: 600, marginBottom: 12 }}>Associations</h2>
          <dl style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: "8px 16px", fontSize: 14 }}>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Contact</dt>
            <dd>{activity.contact ? <Link href={`/contacts/${activity.contact.id}`} style={{ color: "#316ba2" }}>{[activity.contact.firstName, activity.contact.lastName].filter(Boolean).join(" ") || activity.contact.email}</Link> : "—"}</dd>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Company</dt>
            <dd>{activity.company ? <Link href={`/companies/${activity.company.id}`} style={{ color: "#316ba2" }}>{activity.company.name}</Link> : "—"}</dd>
            <dt style={{ color: "#647180", fontWeight: 500 }}>Deal</dt>
            <dd>{activity.deal ? <Link href={`/deals/${activity.deal.id}`} style={{ color: "#316ba2" }}>{activity.deal.title}</Link> : "—"}</dd>
          </dl>
        </div>
      </div>
    </AppLayout>
  );
}
