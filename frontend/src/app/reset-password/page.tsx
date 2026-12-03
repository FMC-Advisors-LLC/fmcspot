"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

export default function ResetPasswordPage() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  // Password strength check
  const passwordStrength = (): string => {
    if (newPassword.length < 8) return "Weak";
    if (!/[A-Z]/.test(newPassword)) return "Fair";
    if (!/[a-z]/.test(newPassword)) return "Good";
    return "Strong";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess(false);

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password: newPassword }),
      });
      const data = await res.json();

      if (!res.ok) { setError(data.error || "Reset failed"); return; }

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
        <p style={{ margin: "0 0 32px", color: "var(--text-muted)" }}>Set new password</p>

        {error && (
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "10px 16px", marginBottom: 16, color: "#dc2626", fontSize: 14 }}>
            {error}
          </div>
        )}

        {success && (
          <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: "10px 16px", marginBottom: 16, color: "#166534", fontSize: 14 }}>
            Password reset successfully! <Link href="/login" style={{ color: "#ff4800", fontWeight: 500 }}>Sign in</Link>
          </div>
        )}

        {!success && (
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16, textAlign: "left" }}>
              <label style={{ display: "block", marginBottom: 6, fontSize: 14, fontWeight: 500 }}>New password</label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="input-field"
                placeholder="••••••••"
              />
            </div>

            {/* Password strength indicator */}
            {newPassword && (
              <div style={{ marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ flex: 1, height: 4, borderRadius: 2, background: "#e5e7eb" }}>
                  <div style={{ width: passwordStrength() === "Weak" ? "25%" : passwordStrength() === "Fair" ? "50%" : passwordStrength() === "Good" ? "75%" : "100%", height: "100%", borderRadius: 2, background: passwordStrength() === "Strong" ? "#10b981" : "#f59e0b", transition: "width 0.3s" }} />
                </div>
                <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{passwordStrength()}</span>
              </div>
            )}

            <div style={{ marginBottom: 24, textAlign: "left" }}>
              <label style={{ display: "block", marginBottom: 6, fontSize: 14, fontWeight: 500 }}>Confirm password</label>
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="input-field"
                placeholder="••••••••"
              />
            </div>

            <button type="submit" className="btn-primary" style={{ width: "100%", marginBottom: 16 }} disabled={loading}>
              {loading ? "Resetting..." : "Reset password"}
            </button>
          </form>
        )}

        <p style={{ fontSize: 14, color: "var(--text-muted)" }}>
          Remember your password? <Link href="/login" style={{ color: "#ff4800", fontWeight: 500 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
