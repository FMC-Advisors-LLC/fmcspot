"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const token = searchParams.get("token");
    if (!token) {
      setStatus("error");
      setMessage("Invalid or missing verification token.");
      return;
    }

    fetch("/api/auth/verify-email/" + token, { method: "GET" })
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setStatus("success");
          setMessage("Email verified! You can now sign in.");
        } else {
          setStatus("error");
          setMessage(data.message || "Verification failed.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Failed to verify email. Please try again.");
      });
  }, [searchParams]);

  return (
    <div style={{ maxWidth: 480, margin: "10vh auto", textAlign: "center" }}>
      <h1>Verify Your Email</h1>
      {status === "loading" && <p>Verifying your email...</p>}
      {status === "success" && (
        <>
          <p style={{ color: "#2e7d32", fontWeight: 500 }}>{message}</p>
          <Link href="/login" style={{ color: "#ff4800" }}>Go to Sign In</Link>
        </>
      )}
      {status === "error" && (
        <>
          <p style={{ color: "#c62828", fontWeight: 500 }}>{message}</p>
          <Link href="/register" style={{ color: "#ff4800" }}>Try Again</Link>
        </>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <VerifyEmailContent />
    </Suspense>
  );
}
