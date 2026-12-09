"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api-config";

interface Suggestion {
  type: "contact" | "company" | "deal" | "task";
  title: string;
  description: string;
  priority: "low" | "medium" | "high";
  action?: string;
}

export default function AIAssistantPage() {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSuggestions();
  }, []);

  const fetchSuggestions = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/ai/suggestions", {
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error("Failed to fetch suggestions");
      }

      const data = await response.json();
      setSuggestions(data.suggestions || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "#dc2626";
      case "medium":
        return "#f59e0b";
      case "low":
        return "#10b981";
      default:
        return "#6b7280";
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "contact":
        return "👤";
      case "company":
        return "🏢";
      case "deal":
        return "💼";
      case "task":
        return "✓";
      default:
        "💡";
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div style={{ padding: 24 }}>
          <h1 style={{ fontSize: 24, fontWeight: 600, marginBottom: 16 }}>
            AI Assistant
          </h1>
          <p>Loading suggestions...</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div style={{ padding: 24, maxWidth: 1200 }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>
            🤖 AI Assistant
          </h1>
          <p style={{ color: "#6b7280", fontSize: 14 }}>
            Smart suggestions and insights powered by local AI
          </p>
        </div>

        {error && (
          <div
            style={{
              padding: 16,
              backgroundColor: "#fee2e2",
              border: "1px solid #fecaca",
              borderRadius: 8,
              marginBottom: 24,
              color: "#991b1b",
            }}
          >
            {error}
          </div>
        )}

        {suggestions.length === 0 ? (
          <div
            style={{
              padding: 48,
              textAlign: "center",
              backgroundColor: "#f9fafb",
              borderRadius: 8,
              border: "1px solid #e5e7eb",
            }}
          >
            <p style={{ color: "#6b7280", fontSize: 16 }}>
              No suggestions available at this time.
            </p>
            <p style={{ color: "#9ca3af", fontSize: 14, marginTop: 8 }}>
              Add more contacts, companies, and deals to get AI-powered insights.
            </p>
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))",
              gap: 16,
            }}
          >
            {suggestions.map((suggestion, index) => (
              <div
                key={index}
                style={{
                  padding: 20,
                  backgroundColor: "white",
                  border: "1px solid #e5e7eb",
                  borderRadius: 8,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "start",
                    justifyContent: "space-between",
                    marginBottom: 12,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 24 }}>{getTypeIcon(suggestion.type)}</span>
                    <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>
                      {suggestion.title}
                    </h3>
                  </div>
                  <span
                    style={{
                      padding: "4px 8px",
                      borderRadius: 4,
                      fontSize: 12,
                      fontWeight: 500,
                      backgroundColor: getPriorityColor(suggestion.priority) + "20",
                      color: getPriorityColor(suggestion.priority),
                    }}
                  >
                    {suggestion.priority.toUpperCase()}
                  </span>
                </div>
                <p style={{ color: "#6b7280", fontSize: 14, lineHeight: 1.5 }}>
                  {suggestion.description}
                </p>
                {suggestion.action && (
                  <button
                    style={{
                      marginTop: 12,
                      padding: "8px 16px",
                      backgroundColor: "#3b82f6",
                      color: "white",
                      border: "none",
                      borderRadius: 6,
                      fontSize: 14,
                      fontWeight: 500,
                      cursor: "pointer",
                    }}
                  >
                    Take Action
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        <div style={{ marginTop: 32, padding: 20, backgroundColor: "#f0f9ff", borderRadius: 8 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
            💡 About AI Assistant
          </h3>
          <p style={{ color: "#6b7280", fontSize: 14, lineHeight: 1.6 }}>
            The AI Assistant analyzes your CRM data to provide actionable insights and
            suggestions. It helps you identify stale contacts, deals closing soon, overdue
            tasks, and other opportunities to improve your sales process.
          </p>
        </div>
      </div>
    </AppLayout>
  );
}