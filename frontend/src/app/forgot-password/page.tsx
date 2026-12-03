"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (!res.ok) { setError(data.error || "Request failed"); return; }

      setSuccess(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f9fafb" }}>
      <div className="modal-content" style={{ maxWidth: 420, textAlign: "center" }}>
        <h1 style={{ margin: "0 0 8px", fontSize: 28, fontWeight: 700, color: "#ff4800" }}>FMCSpot</h1>
        <p style={{ margin: "0 0 32px", color: "var(--text-muted)" }}>Reset your password</p>

        {error && (
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "10px 16px", marginBottom: 16, color: "#dc2626", fontSize: 14 }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: "10px 16px", marginBottom: 16, color: "#166534", fontSize: 14 }}>
            Check your email for a reset link. If it doesn't appear in a few minutes, check your spam folder.
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 24, textAlign: "left" }}>
            <label style={{ display: "block", marginBottom: 6, fontSize: 14, fontWeight: 500 }}>Email address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="you@company.com"
            />
          </div>

          <button type="submit" className="btn-primary" style={{ width: "100%", marginBottom: 16 }} disabled={loading}>
            {loading ? "Sending..." : "Send reset link"}
          </button>
        </form>

        <p style={{ fontSize: 14, color: "var(--text-muted)" }}>
          Remember your password? <Link href="/login" style={{ color: "#ff4800", fontWeight: 500 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
