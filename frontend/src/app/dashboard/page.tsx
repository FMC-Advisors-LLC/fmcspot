"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";
import "./dashboard.css";

type Stats = { contacts: number; companies: number; deals: number; openDeals: number; pipelineValue: number };
type Activity = { id: string; type: string; subject: string; createdAt: string };
type Stage = { name: string; count: number; value: number };
type Deal = { id: string; amount?: number | string | null; closedAt?: string | null; stage?: { name?: string } | null };
const money = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
const date = (value: string) => new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" });

function HomePage() {
  const router = useRouter();
  const [stats, setStats] = useState<Stats>({ contacts: 0, companies: 0, deals: 0, openDeals: 0, pipelineValue: 0 });
  const [activities, setActivities] = useState<Activity[]>([]);
  const [stages, setStages] = useState<Stage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updated, setUpdated] = useState<Date | null>(null);
  const [hour, setHour] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const responses = await Promise.all([
        fetch("/api/contacts?limit=1", { headers: getAuthHeaders() }),
        fetch("/api/companies?limit=1", { headers: getAuthHeaders() }),
        fetch("/api/deals?limit=100", { headers: getAuthHeaders() }),
        fetch("/api/activities?limit=10", { headers: getAuthHeaders() }),
      ]);
      if (responses.some(response => !response.ok)) throw new Error("Some CRM data could not be loaded. Please try again.");
      const [contacts, companies, dealResult, activityResult] = await Promise.all(responses.map(response => response.json()));
      const totalPages = Math.max(1, Number(dealResult.pagination?.totalPages) || 1);
      const remaining = await Promise.all(Array.from({ length: totalPages - 1 }, (_, index) =>
        fetch(`/api/deals?limit=100&page=${index + 2}`, { headers: getAuthHeaders() })
      ));
      if (remaining.some(response => !response.ok)) throw new Error("Could not load the complete pipeline. Please try again.");
      const dealPages = await Promise.all(remaining.map(response => response.json()));
      const deals: Deal[] = [...(dealResult.data || []), ...dealPages.flatMap(page => page.data || [])];
      const open = deals.filter(deal => !deal.closedAt);
      const groups = new Map<string, Stage>();
      open.forEach(deal => {
        const name = deal.stage?.name || "Unassigned";
        const group = groups.get(name) || { name, count: 0, value: 0 };
        group.count += 1;
        group.value += Number(deal.amount) || 0;
        groups.set(name, group);
      });
      setStats({
        contacts: contacts.pagination?.total || 0,
        companies: companies.pagination?.total || 0,
        deals: dealResult.pagination?.total || 0,
        openDeals: open.length,
        pipelineValue: open.reduce((sum, deal) => sum + (Number(deal.amount) || 0), 0),
      });
      setStages([...groups.values()].sort((a, b) => b.value - a.value));
      setActivities((activityResult.data || []).slice(0, 6));
      setUpdated(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your CRM overview.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("token")) { router.replace("/login"); return; }
    setHour(new Date().getHours());
    void load();
  }, [load, router]);

  const greeting = hour === null ? "Welcome back" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <main className="home-workspace">
      <div className="home-content">
        <header className="home-heading">
          <p className="home-greeting">{greeting}</p>
          <h1>Here&apos;s where to start today</h1>
          <p>Pick up where your team left off and keep your customer relationships moving.</p>
        </header>

        {error && <div className="home-alert" role="alert">{error} <button type="button" onClick={() => void load()}>Try again</button></div>}

        <div className="home-grid">
          <section className="home-main" aria-label="Your next steps">
            <article className="home-card home-intro">
              <div className="home-icon" aria-hidden="true">✦</div>
              <div>
                <h2>Make your next connection</h2>
                <p>Keep contacts and companies together so every conversation starts with context.</p>
                <div className="home-actions">
                  <Link className="home-primary" href="/contacts/new">Add a contact <span aria-hidden="true">↗</span></Link>
                  <Link className="home-secondary" href="/contacts">View contacts</Link>
                </div>
              </div>
            </article>

            <article className="home-card">
              <div className="home-icon" aria-hidden="true">◇</div>
              <div>
                <h2>Keep your pipeline moving</h2>
                <p>{loading ? "Loading your deals…" : stats.openDeals ? `${stats.openDeals} open deal${stats.openDeals === 1 ? "" : "s"} worth ${money(stats.pipelineValue)} in your pipeline.` : "No open deals yet. Add one to start tracking an opportunity."}</p>
                <div className="home-actions">
                  <Link className="home-secondary" href="/deals">Review deals <span aria-hidden="true">→</span></Link>
                  <Link className="home-text-link" href="/deals/new">Create a deal</Link>
                </div>
              </div>
            </article>

            <article className="home-card">
              <div className="home-icon" aria-hidden="true">◷</div>
              <div>
                <h2>Stay on top of your day</h2>
                <p>See what needs attention and keep a record of every customer interaction.</p>
                <div className="home-actions">
                  <Link className="home-secondary" href="/tasks">Review tasks <span aria-hidden="true">→</span></Link>
                  <Link className="home-text-link" href="/activities">View activities</Link>
                </div>
              </div>
            </article>

            <section className="home-card home-activity" aria-labelledby="home-activity-title">
              <div className="home-card-head"><div><span className="home-eyebrow">YOUR CRM</span><h2 id="home-activity-title">Recent activity</h2></div><Link href="/activities">View all <span aria-hidden="true">→</span></Link></div>
              {loading ? <p className="home-empty">Loading recent activity…</p> : activities.length ? (
                <ul className="home-activity-list">{activities.map(item => <li key={item.id}><span className="home-activity-dot" aria-hidden="true" /><div><strong>{item.subject || item.type || "Activity"}</strong><small>{item.type} · {date(item.createdAt)}</small></div></li>)}</ul>
              ) : <p className="home-empty">No recent activity yet. Start by logging a call, email, or meeting. <Link href="/activities/new">Log activity</Link></p>}
            </section>
          </section>

          <aside className="home-side" aria-label="CRM overview">
            <section className="home-card home-overview">
              <div className="home-card-head"><div><span className="home-eyebrow">AT A GLANCE</span><h2>Your CRM</h2></div></div>
              <div className="home-metrics">
                <Link href="/contacts"><span>Contacts</span><strong>{loading ? "—" : stats.contacts.toLocaleString()}</strong></Link>
                <Link href="/companies"><span>Companies</span><strong>{loading ? "—" : stats.companies.toLocaleString()}</strong></Link>
                <Link href="/deals"><span>Deals</span><strong>{loading ? "—" : stats.deals.toLocaleString()}</strong></Link>
              </div>
            </section>
            <section className="home-card home-stages">
              <div className="home-card-head"><div><span className="home-eyebrow">PIPELINE</span><h2>Deals by stage</h2></div><Link href="/deals">View deals</Link></div>
              {loading ? <p className="home-empty">Loading pipeline…</p> : stages.length ? <ul>{stages.map(stage => <li key={stage.name}><div><span>{stage.name}</span><strong>{stage.count}</strong></div><div className="home-track"><span style={{ width: `${stats.pipelineValue ? Math.max(4, stage.value / stats.pipelineValue * 100) : 0}%` }} /></div><small>{money(stage.value)}</small></li>)}</ul> : <p className="home-empty">Your pipeline is ready for its first deal. <Link href="/deals/new">Create a deal</Link></p>}
            </section>
            <div className="home-refresh"><span>{updated ? `Updated ${updated.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : "Your workspace overview"}</span><button type="button" onClick={() => void load()} disabled={loading}>↻ Refresh</button></div>
          </aside>
        </div>
      </div>
    </main>
  );
}

export default function Page() { return <AppLayout><HomePage /></AppLayout>; }
