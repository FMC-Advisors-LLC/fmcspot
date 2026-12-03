"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const passwordStrength = (): string => {
    if (password.length < 8) return "Weak";
    if (!/[A-Z]/.test(password)) return "Fair";
    if (!/[0-9]/.test(password)) return "Good";
    return "Strong";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) { setError("Passwords do not match"); return; }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        credentials: "include", body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();

      if (!res.ok) { setError(data.error || "Registration failed"); return; }

      localStorage.setItem("token", data.token);
      router.push("/");
    } catch { setError("Network error. Please try again."); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#f9fafb" }}>
      <div className="modal-content" style={{ maxWidth: 420, textAlign: "center" }}>
        <h1 style={{ margin: "0 0 8px", fontSize: 28, fontWeight: 700, color: "#ff4800" }}>FMCSpot</h1>
        <p style={{ margin: "0 0 32px", color: "var(--text-muted)" }}>Create your CRM account</p>

        {error && (
          <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "10px 16px", marginBottom: 16, color: "#dc2626", fontSize: 14 }}>{error}</div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: 16, textAlign: "left" }}>
            <label style={{ display: "block", marginBottom: 6, fontSize: 14, fontWeight: 500 }}>Full Name</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="input-field" placeholder="John Doe" />
          </div>

          <div style={{ marginBottom: 16, textAlign: "left" }}>
            <label style={{ display: "block", marginBottom: 6, fontSize: 14, fontWeight: 500 }}>Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input-field" placeholder="you@company.com" />
          </div>

          <div style={{ marginBottom: 8, textAlign: "left" }}>
            <label style={{ display: "block", marginBottom: 6, fontSize: 14, fontWeight: 500 }}>Password</label>
            <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" placeholder="••••••••" />
          </div>

          {/* Password strength indicator */}
          {password && (
            <div style={{ marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ flex: 1, height: 4, borderRadius: 2, background: "#e5e7eb" }}>
                <div style={{ width: passwordStrength() === "Weak" ? "25%" : passwordStrength() === "Fair" ? "50%" : passwordStrength() === "Good" ? "75%" : "100%", height: "100%", borderRadius: 2, background: passwordStrength() === "Strong" ? "#10b981" : "#f59e0b", transition: "width 0.3s" }} />
              </div>
              <span style={{ fontSize: 11, color: "var(--text-muted)" }}>{passwordStrength()}</span>
            </div>
          )}

          <div style={{ marginBottom: 24, textAlign: "left" }}>
            <label style={{ display: "block", marginBottom: 6, fontSize: 14, fontWeight: 500 }}>Confirm Password</label>
            <input type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="input-field" placeholder="••••••••" />
          </div>

          <button type="submit" className="btn-primary" style={{ width: "100%", marginBottom: 16 }} disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p style={{ fontSize: 14, color: "var(--text-muted)" }}>
          Already have an account? <Link href="/login" style={{ color: "#ff4800", fontWeight: 500 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
