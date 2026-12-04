"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  return <ResetPasswordForm />;
}

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      setStatus("error");
      setMessage("Invalid or missing reset token.");
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = searchParams.get("token");
    if (!token) return;

    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (data.success) {
        setStatus("success");
        setMessage("Password reset! You can now sign in.");
      } else {
        setStatus("error");
        setMessage(data.message || "Reset failed.");
      }
    } catch {
      setStatus("error");
      setMessage("Failed to reset password. Please try again.");
    }
  };

  return (
    <div style={{ maxWidth: 480, margin: "10vh auto", textAlign: "center" }}>
      <h1>Reset Password</h1>
      {status === "loading" && <p>Processing...</p>}
      {status === "success" && (
        <>
          <p style={{ color: "#2e7d32", fontWeight: 500 }}>{message}</p>
          <Link href="/login" style={{ color: "#ff4800" }}>Go to Sign In</Link>
        </>
      )}
      {status === "error" && (
        <>
          <p style={{ color: "#c62828", fontWeight: 500 }}>{message}</p>
          <Link href="/forgot-password" style={{ color: "#ff4800" }}>Try Again</Link>
        </>
      )}
      {status === "loading" && (
        <form onSubmit={handleSubmit}>
          <input type="password" placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} required style={{ width: "100%", padding: 12, marginBottom: 12, border: "1px solid #ddd", borderRadius: 8 }} />
          <button type="submit" style={{ padding: "12px 24px", background: "#ff4800", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer" }}>Reset Password</button>
        </form>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
