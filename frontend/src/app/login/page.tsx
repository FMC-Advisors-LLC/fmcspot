"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<{ verified: boolean; email: string } | null>(null);

  // Check verification status when email changes
  const checkVerification = async (email: string) => {
    if (!email) return;
    try {
      const res = await fetch(`/api/auth/verification-status?email=${encodeURIComponent(email)}`, { credentials: "include" });
      const data = await res.json();
      if (res.ok) setVerificationStatus({ verified: data.isEmailVerified, email });
    } catch { /* ignore */ }
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    checkVerification(e.target.value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) { setError(data.error || "Login failed"); return; }

      // Store token
      localStorage.setItem("token", data.token);
      router.push("/dashboard");
    } catch { setError("Network error. Please try again."); }
    finally { setLoading(false); }
  };

  const handleResendVerification = async () => {
    if (!verificationStatus?.email) return;
    setError("");
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: verificationStatus.email }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "Failed to resend");
      else setError("Verification email resent! Check your inbox.");
    } catch { setError("Network error. Please try again."); }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f9fafb" }}>
      <div className="modal-content" style={{ maxWidth: 420, textAlign: "center" }}>
        <h1 style={{ margin: "0 0 8px", fontSize: 28, fontWeight: 700, color: "#ff4800" }}>FMCSpot</h1>
        <p style={{ margin: "0 0 32px", color: "var(--text-muted)" }}>Sign in to your CRM</p>

        {error && (
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "10px 16px", marginBottom: 16, color: "#dc2626", fontSize: 14 }}>
            {error}
          </div>
        )}

        {verificationStatus && !verificationStatus.verified && (
          <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 8, padding: "10px 16px", marginBottom: 16, color: "#92400e", fontSize: 13 }}>
            <strong>Verify your email</strong> — you must verify before signing in.
            <button onClick={handleResendVerification} style={{ marginLeft: 8, background: "none", border: "none", color: "#ff4800", cursor: "pointer", fontWeight: 500, fontSize: 13 }}>
              Resend verification
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16, textAlign: "left" }}>
            <label style={{ display: "block", marginBottom: 6, fontSize: 14, fontWeight: 500 }}>Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" placeholder="you@company.com" />
          </div>

          <div style={{ marginBottom: 8, textAlign: "left" }}>
            <label style={{ display: "block", marginBottom: 6, fontSize: 14, fontWeight: 500 }}>Password</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" placeholder="••••••••" />
          </div>

          <div style={{ textAlign: "right", marginBottom: 16 }}>
            <Link href="/forgot-password" style={{ fontSize: 13, color: "#ff4800", fontWeight: 500 }}>Forgot password?</Link>
          </div>

          <button type="submit" className="btn-primary" style={{ width: "100%", marginBottom: 16 }} disabled={loading}>
            {loading ? "Signing in..." : "Continue"}
          </button>
        </form>

        {/* Social login placeholders */}
        <div style={{ margin: "16px 0", display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ flex: 1, height: 1, background: "#e5e7eb" }} />
          <span style={{ fontSize: 12, color: "var(--text-muted)" }}>or continue with</span>
          <div style={{ flex: 1, height: 1, background: "#e5e7eb" }} />
        </div>

        <button className="btn-secondary" style={{ width: "100%", marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }} onClick={() => window.location.href = "/api/auth/google"}>
          🔑 Google Sign-In
        </button>
        <button className="btn-secondary" style={{ width: "100%", marginBottom: 24, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }} onClick={() => window.location.href = "/api/auth/github"}>
          🐙 GitHub Sign-In
        </button>

        <p style={{ fontSize: 14, color: "var(--text-muted)" }}>
          Don't have an account? <Link href="/register" style={{ color: "#ff4800", fontWeight: 500 }}>Create one</Link>
        </p>

        {/* Debug login for local dev only — NEVER in production */}
        {typeof window !== "undefined" && process.env.FMCSHOT_DEBUG_LOGIN === "true" && (
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid #e5e7eb" }}>
            <button className="btn-secondary" style={{ width: "100%", marginBottom: 8 }} onClick={async () => {
              const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: "keith-test@visualgov.com", password: "MySecurePass123!" }),
              });
              const data = await res.json();
              if (res.ok) { localStorage.setItem("token", data.token); router.push("/"); }
              else { alert("Debug login failed: " + data.error); }
            }}>
              🐛 Debug Login (keith-test@visualgov.com)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
