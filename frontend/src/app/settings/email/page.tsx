"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { FormSection, FormField, FormGrid, FormActions, FormError, FormSuccess } from "@/components/forms";
import { getAuthHeaders } from "@/lib/api";

interface EmailAccount {
  id: string;
  email: string;
  displayName: string;
  isActive: boolean;
  createdAt: string;
}

function EmailSettingsPage() {
  const [accounts, setAccounts] = useState<EmailAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadAccounts();
    // Check for OAuth callback params
    const params = new URLSearchParams(window.location.search);
    if (params.get("success")) {
      setSuccess("Email account connected successfully!");
      window.history.replaceState({}, "", "/settings/email");
    }
    if (params.get("error")) {
      setError("Failed to connect email account. Please try again.");
      window.history.replaceState({}, "", "/settings/email");
    }
  }, []);

  const loadAccounts = async () => {
    try {
      const res = await fetch("/api/email/accounts", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        setAccounts(data.data || []);
      }
    } catch (err) {
      console.error("Failed to load email accounts:", err);
    } finally {
      setLoading(false);
    }
  };

  const connectOutlook = async () => {
    setConnecting(true);
    setError("");
    try {
      const res = await fetch("/api/email/auth/initiate", { headers: getAuthHeaders() });
      if (res.ok) {
        const data = await res.json();
        // Redirect to Microsoft OAuth
        window.location.href = data.authUrl;
      } else {
        throw new Error("Failed to initiate OAuth flow");
      }
    } catch (err) {
      setError("Failed to connect Outlook account. Please try again.");
      setConnecting(false);
    }
  };

  const disconnectAccount = async (accountId: string) => {
    if (!confirm("Are you sure you want to disconnect this email account?")) {
      return;
    }

    try {
      const res = await fetch(`/api/email/accounts/${accountId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      if (res.ok) {
        setAccounts(accounts.filter(a => a.id !== accountId));
        setSuccess("Email account disconnected successfully!");
      } else {
        throw new Error("Failed to disconnect account");
      }
    } catch (err) {
      setError("Failed to disconnect email account. Please try again.");
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "#6b7280" }}>
        <div style={{ marginBottom: 16, fontSize: 48 }}>📧</div>
        <div>Loading email settings...</div>
      </div>
    );
  }

  return (
    <div style={{ padding: 24, maxWidth: 800 }}>
      <h1 style={{ fontSize: 28, fontWeight: 600, marginBottom: 8, color: "#111827" }}>Email Settings</h1>
      <p style={{ fontSize: 14, color: "#6b7280", marginBottom: 24 }}>
        Connect your Outlook.com account to send and receive emails directly from FMCSpot
      </p>

      {error && <FormError message={error} onDismiss={() => setError("")} />}
      {success && <FormSuccess message={success} onDismiss={() => setSuccess("")} />}

      <FormSection
        title="Connected Email Accounts"
        description="Manage your connected Outlook.com accounts"
      >
        {accounts.length === 0 ? (
          <div style={{ textAlign: "center", padding: 32, color: "#6b7280" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>📧</div>
            <p style={{ marginBottom: 16 }}>No email accounts connected yet</p>
            <button
              onClick={connectOutlook}
              disabled={connecting}
              className="btn btn-primary"
              style={{ opacity: connecting ? 0.7 : 1 }}
            >
              {connecting ? "Connecting..." : "Connect Outlook Account"}
            </button>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: 16 }}>
              {accounts.map((account) => (
                <div
                  key={account.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: 16,
                    border: "1px solid #e5e7eb",
                    borderRadius: 8,
                    marginBottom: 8,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: "50%",
                        backgroundColor: "#3b82f6",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "white",
                        fontSize: 18,
                        fontWeight: 600,
                      }}
                    >
                      {account.displayName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 500, color: "#111827" }}>
                        {account.displayName}
                      </div>
                      <div style={{ fontSize: 12, color: "#6b7280" }}>{account.email}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => disconnectAccount(account.id)}
                    className="btn btn-secondary"
                    style={{ fontSize: 12, padding: "6px 12px" }}
                  >
                    Disconnect
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={connectOutlook}
              disabled={connecting}
              className="btn btn-secondary"
              style={{ opacity: connecting ? 0.7 : 1 }}
            >
              {connecting ? "Connecting..." : "Connect Another Account"}
            </button>
          </>
        )}
      </FormSection>

      <FormSection
        title="How It Works"
        description="FMCSpot uses Microsoft Graph API to connect to your Outlook.com account"
      >
        <div style={{ fontSize: 14, color: "#374151", lineHeight: 1.6 }}>
          <p style={{ marginBottom: 12 }}>
            <strong>1. Connect your account:</strong> Click "Connect Outlook Account" and sign in with your Microsoft account.
          </p>
          <p style={{ marginBottom: 12 }}>
            <strong>2. Grant permissions:</strong> FMCSpot will request permission to read and send emails on your behalf.
          </p>
          <p style={{ marginBottom: 12 }}>
            <strong>3. Start using email:</strong> Once connected, you can send and receive emails directly from contacts, companies, and deals.
          </p>
          <p style={{ color: "#6b7280", fontSize: 13 }}>
            <strong>Privacy:</strong> Your email data is stored securely and is only accessible to you. FMCSpot does not share your email data with third parties.
          </p>
        </div>
      </FormSection>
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
