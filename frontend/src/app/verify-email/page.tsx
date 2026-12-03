"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

export default function VerifyEmailPage() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");

  useEffect(() => {
    if (!token) { setStatus("error"); return; }

    fetch(`/api/auth/verify-email/${token}`)
      .then((res) => res.json())
      .then(() => setStatus("success"))
      .catch(() => setStatus("error"));
  }, [token]);

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f9fafb" }}>
      <div className="modal-content" style={{ maxWidth: 420, textAlign: "center" }}>
        <h1 style={{ margin: "0 0 8px", fontSize: 28, fontWeight: 700, color: "#ff4800" }}>FMCSpot</h1>

        {status === "loading" && (
          <p style={{ color: "var(--text-muted)" }}>Verifying your email...</p>
        )}

        {status === "success" && (
          <>
            <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: "16px", marginBottom: 24, color: "#166534", fontSize: 14 }}>
              ✅ Email verified successfully! You can now sign in.
            </div>
            <Link href="/login" className="btn-primary" style={{ display: "inline-block", textDecoration: "none" }}>Sign in</Link>
          </>
        )}

        {status === "error" && (
          <>
            <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "16px", marginBottom: 24, color: "#dc2626", fontSize: 14 }}>
              Invalid or expired verification link. Please request a new one.
            </div>
            <Link href="/login" style={{ color: "#ff4800", fontWeight: 500 }}>Back to login</Link>
          </>
        )}
      </div>
    </div>
  );
}
