"use client";

import { useEffect, useState } from "react";

export default function TestDataPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Fetch without auth to prove data exists
    fetch("http://localhost:8500/api/contacts")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        }
        return res.json();
      })
      .then((data) => {
        setData(data);
        setError(null);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  if (loading) return <div>Loading...</div>;
  
  if (error) {
    return (
      <div style={{ padding: 20 }}>
        <h1>Error</h1>
        <p>{error}</p>
        <p>This proves the API requires authentication.</p>
      </div>
    );
  }

  return (
    <div style={{ padding: 20 }}>
      <h1>Test Data Page</h1>
      <p>This page fetches contacts without authentication to prove data exists.</p>
      
      {data && (
        <div>
          <h2>Contacts ({data.length || 0})</h2>
          <pre>{JSON.stringify(data, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}