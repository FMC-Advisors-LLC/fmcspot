"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getAuthHeaders } from "@/lib/api";

/** A stored JWT may survive a backend key rotation. Verify it before rendering protected pages. */
export default function SessionGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.replace("/login");
      return;
    }
    const controller = new AbortController();
    fetch("/api/auth/me", { headers: getAuthHeaders(), signal: controller.signal })
      .then(response => {
        if (response.status === 401 || response.status === 403) {
          localStorage.removeItem("token");
          router.replace("/login?session=expired");
        } else {
          // A server error is not a revoked session; leave the token intact.
          setVerified(true);
        }
      })
      .catch(error => {
        if (error.name !== "AbortError") setVerified(true);
      });
    return () => controller.abort();
  }, [router]);

  if (!verified) return <div role="status" style={{ padding: 32 }}>Checking your session…</div>;
  return <>{children}</>;
}
