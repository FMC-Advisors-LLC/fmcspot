"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api";
import "./pipelines.css";

interface Pipeline {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
}

export default function PipelinesPage() {
  const [pipelines, setPipelines] = useState<Pipeline[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPipelines = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/pipelines", { headers: getAuthHeaders(), signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setPipelines(json.data || json || []);
    } catch (err: unknown) {
      if (!signal?.aborted) setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const c = new AbortController();
    fetchPipelines(c.signal);
    return () => c.abort();
  }, [fetchPipelines]);

  return (
    <AppLayout>
      <div className="pipelines-workspace">
        <div className="pipelines-header">
          <div className="pipelines-title-row">
            <h1>Pipelines</h1>
            <Link href="/pipelines/new" className="pipelines-add-btn">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Add pipeline
            </Link>
          </div>
        </div>

        {error && <p className="pipelines-error" role="alert">⚠️ {error}</p>}

        {loading ? (
          <p className="pipelines-empty">Loading pipelines…</p>
        ) : pipelines.length === 0 ? (
          <div className="pipelines-empty">
            <h2>No pipelines found</h2>
            <p>Try <Link href="/pipelines/new">creating a pipeline</Link>.</p>
          </div>
        ) : (
          <div className="pipelines-grid">
            {pipelines.map((p) => (
              <Link key={p.id} href={`/pipelines/${p.id}`} className="pipelines-card">
                <div className="pipelines-card-header">
                  <h2>{p.name}</h2>
                  {p.isActive ? (
                    <span className="pipelines-badge active">Active</span>
                  ) : (
                    <span className="pipelines-badge inactive">Inactive</span>
                  )}
                </div>
                {p.description && <p>{p.description}</p>}
                <div className="pipelines-card-footer">
                  <span>Created {new Date(p.createdAt).toLocaleDateString()}</span>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="pipelines-footer">
          <span className="pipelines-count">{pipelines.length} pipelines</span>
        </div>
      </div>
    </AppLayout>
  );
}
