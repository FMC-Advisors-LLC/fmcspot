"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";

interface EmailConnection {
  id: string;
  provider: string;
  email: string;
  createdAt: string;
}

function EmailSettingsPage() {
  const [connections, setConnections] = useState<EmailConnection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadConnections();
  }, []);

  const loadConnections = async () => {
    const res = await fetch("/api/email/connections", { headers: getAuthHeaders() });
    if (res.ok) {
      const data = await res.json();
      setConnections(data.data || []);
    }
    setLoading(false);
  };

  const handleDisconnect = async (id: string) => {
    if (!confirm("Disconnect this email account? All synced data will be deleted.")) return;
    await fetch(`/api/email/connections/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    loadConnections();
  };

  const isConnected = (provider: string) => {
    return connections.some((c) => c.provider === provider);
  };

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "var(--text-secondary)" }}>
        Loading email settings...
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 style={{ fontSize: 28, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>
          Email Integration
        </h1>
        <p style={{ fontSize: 15, color: "var(--text-secondary)" }}>
          Connect your email to sync contacts and conversations automatically
        </p>
      </div>

      <div className="card mb-6">
        <div style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 600, color: "var(--text)", marginBottom: 8 }}>
            Why connect your email?
          </h2>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>
            FMCSpot uses your email connection to organize communication history and enrich
            profiles with accurate job titles, locations, and more.
          </p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 24, marginBottom: 24 }}>
          <div style={{ textAlign: "center" }}>
            <div style={{
              width: 48,
              height: 48,
              borderRadius: "50%",
              background: "var(--accent-light)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 12px",
              color: "var(--accent)",
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M12 2v20M2 12h20" />
              </svg>
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", marginBottom: 4 }}>
              Connecting
            </div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
              Authorize with Google or Microsoft
            </div>
          </div>

          <div style={{ textAlign: "center" }}>
            <div style={{
              width: 48,
              height: 48,
              borderRadius: "50%",
              background: "var(--success-bg)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 12px",
              color: "var(--success)",
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
              </svg>
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", marginBottom: 4 }}>
              Auto-sync
            </div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
              Contacts added automatically
            </div>
          </div>

          <div style={{ textAlign: "center" }}>
            <div style={{
              width: 48,
              height: 48,
              borderRadius: "50%",
              background: "var(--info-bg)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 12px",
              color: "var(--info)",
            }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M3 3v18h18" />
                <path d="M7 16l4-4 4 4 5-5" />
              </svg>
            </div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", marginBottom: 4 }}>
              Organized
            </div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
              Every interaction categorized
            </div>
          </div>
        </div>

        <div style={{
          padding: 16,
          background: "var(--surface-hover)",
          borderRadius: "var(--radius)",
          fontSize: 13,
          color: "var(--text-secondary)",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="7" width="10" height="7" rx="1" />
            <path d="M5 7V5a3 3 0 016 0v2" />
          </svg>
          Your data is secure – only you can read emails
        </div>
      </div>

      <div style={{ display: "grid", gap: 16 }}>
        <div className="card">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div style={{
                width: 40,
                height: 40,
                borderRadius: "var(--radius)",
                background: "#4285f4",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "white",
                fontWeight: 600,
                fontSize: 18,
              }}>
                G
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text)" }}>
                  Google Workspace
                </div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                  {isConnected("google") ? "Connected" : "Not connected"}
                </div>
              </div>
            </div>
            {isConnected("google") ? (
              <button
                className="btn btn-secondary"
                onClick={() => handleDisconnect(connections.find((c) => c.provider === "google")!.id)}
              >
                Disconnect
              </button>
            ) : (
              <button
                className="btn btn-primary"
                onClick={() => {
                  window.location.href = "/api/email/connect/google";
                }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M15.545 6.558a9.42 9.42 0 01.139 1.626c0 2.434-.87 4.492-2.362 5.885C11.918 15.28 10.104 16 8 16a8 8 0 110-16c2.096 0 3.916.718 5.276 1.962L11.01 4.19C9.99 3.23 8.633 2.667 8 2.667c-2.975 0-5.467 2.488-5.467 5.333s2.492 5.333 5.467 5.333c3.49 0 4.8-2.514 5.003-3.814H8.533V7.11h7.012z" />
                </svg>
                Connect Google
              </button>
            )}
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div style={{
                width: 40,
                height: 40,
                borderRadius: "var(--radius)",
                background: "#00a4ef",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "white",
                fontWeight: 600,
                fontSize: 18,
              }}>
                M
              </div>
              <div>
                <div style={{ fontSize: 15, fontWeight: 600, color: "var(--text)" }}>
                  Microsoft 365
                </div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                  {isConnected("microsoft") ? "Connected" : "Not connected"}
                </div>
              </div>
            </div>
            {isConnected("microsoft") ? (
              <button
                className="btn btn-secondary"
                onClick={() => handleDisconnect(connections.find((c) => c.provider === "microsoft")!.id)}
              >
                Disconnect
              </button>
            ) : (
              <button
                className="btn btn-primary"
                onClick={() => {
                  window.location.href = "/api/email/connect/microsoft";
                }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M16 0H8v8h8V0zM7 0H0v8h7V0zM16 9H8v7h8V9zM7 9H0v7h7V9z" />
                </svg>
                Connect Microsoft
              </button>
            )}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 32, textAlign: "center" }}>
        <a
          href="/dashboard"
          style={{
            fontSize: 14,
            color: "var(--text-secondary)",
            textDecoration: "none",
          }}
        >
          Skip for now →
        </a>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <AppLayout>
      <ErrorBoundary>
        <EmailSettingsPage />
      </ErrorBoundary>
    </AppLayout>
  );
}