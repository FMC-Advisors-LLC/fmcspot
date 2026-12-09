"use client";

import { useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { getAuthHeaders } from "@/lib/api-config";

interface SearchFilters {
  query?: string;
  type?: "contact" | "company" | "deal" | "task" | "";
  status?: string;
  industry?: string;
  location?: string;
  dateRange?: {
    start?: string;
    end?: string;
  };
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

interface SearchResults {
  contacts: any[];
  companies: any[];
  deals: any[];
  tasks: any[];
  total: number;
}

export default function AdvancedSearchPage() {
  const [filters, setFilters] = useState<SearchFilters>({
    query: "",
    type: "",
    status: "",
    industry: "",
    location: "",
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const handleSearch = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/search", {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(filters),
      });

      if (!response.ok) {
        throw new Error("Search failed");
      }

      const data = await response.json();
      setResults(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: keyof SearchFilters, value: any) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      query: "",
      type: "",
      status: "",
      industry: "",
      location: "",
      sortBy: "createdAt",
      sortOrder: "desc",
    });
    setResults(null);
  };

  return (
    <AppLayout>
      <div style={{ padding: 24, maxWidth: 1400 }}>
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>
            🔍 Advanced Search
          </h1>
          <p style={{ color: "#6b7280", fontSize: 14 }}>
            Search across contacts, companies, deals, and tasks with advanced filters
          </p>
        </div>

        {/* Search Bar */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ display: "flex", gap: 12, marginBottom: 12 }}>
            <input
              type="text"
              placeholder="Search by name, email, description..."
              value={filters.query}
              onChange={(e) => handleFilterChange("query", e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSearch()}
              style={{
                flex: 1,
                padding: "12px 16px",
                border: "1px solid #d1d5db",
                borderRadius: 8,
                fontSize: 14,
              }}
            />
            <button
              onClick={handleSearch}
              disabled={loading}
              style={{
                padding: "12px 24px",
                backgroundColor: "#3b82f6",
                color: "white",
                border: "none",
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 500,
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.6 : 1,
              }}
            >
              {loading ? "Searching..." : "Search"}
            </button>
            <button
              onClick={() => setShowFilters(!showFilters)}
              style={{
                padding: "12px 24px",
                backgroundColor: showFilters ? "#1f2937" : "#f3f4f6",
                color: showFilters ? "white" : "#374151",
                border: "1px solid #d1d5db",
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              {showFilters ? "Hide Filters" : "Show Filters"}
            </button>
          </div>

          {/* Advanced Filters */}
          {showFilters && (
            <div
              style={{
                padding: 20,
                backgroundColor: "#f9fafb",
                border: "1px solid #e5e7eb",
                borderRadius: 8,
                marginBottom: 16,
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: 16,
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: 12,
                      fontWeight: 500,
                      color: "#374151",
                      marginBottom: 4,
                    }}
                  >
                    Entity Type
                  </label>
                  <select
                    value={filters.type}
                    onChange={(e) => handleFilterChange("type", e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: 6,
                      fontSize: 14,
                    }}
                  >
                    <option value="">All Types</option>
                    <option value="contact">Contacts</option>
                    <option value="company">Companies</option>
                    <option value="deal">Deals</option>
                    <option value="task">Tasks</option>
                  </select>
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: 12,
                      fontWeight: 500,
                      color: "#374151",
                      marginBottom: 4,
                    }}
                  >
                    Status
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., active, closed_won"
                    value={filters.status}
                    onChange={(e) => handleFilterChange("status", e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: 6,
                      fontSize: 14,
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: 12,
                      fontWeight: 500,
                      color: "#374151",
                      marginBottom: 4,
                    }}
                  >
                    Industry
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Technology, Finance"
                    value={filters.industry}
                    onChange={(e) => handleFilterChange("industry", e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: 6,
                      fontSize: 14,
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: 12,
                      fontWeight: 500,
                      color: "#374151",
                      marginBottom: 4,
                    }}
                  >
                    Location
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., New York, London"
                    value={filters.location}
                    onChange={(e) => handleFilterChange("location", e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: 6,
                      fontSize: 14,
                    }}
                  />
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: 12,
                      fontWeight: 500,
                      color: "#374151",
                      marginBottom: 4,
                    }}
                  >
                    Sort By
                  </label>
                  <select
                    value={filters.sortBy}
                    onChange={(e) => handleFilterChange("sortBy", e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: 6,
                      fontSize: 14,
                    }}
                  >
                    <option value="createdAt">Created Date</option>
                    <option value="updatedAt">Updated Date</option>
                    <option value="name">Name</option>
                  </select>
                </div>

                <div>
                  <label
                    style={{
                      display: "block",
                      fontSize: 12,
                      fontWeight: 500,
                      color: "#374151",
                      marginBottom: 4,
                    }}
                  >
                    Sort Order
                  </label>
                  <select
                    value={filters.sortOrder}
                    onChange={(e) => handleFilterChange("sortOrder", e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: 6,
                      fontSize: 14,
                    }}
                  >
                    <option value="desc">Descending</option>
                    <option value="asc">Ascending</option>
                  </select>
                </div>
              </div>

              <div style={{ marginTop: 16, display: "flex", gap: 8 }}>
                <button
                  onClick={handleSearch}
                  style={{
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
                  Apply Filters
                </button>
                <button
                  onClick={clearFilters}
                  style={{
                    padding: "8px 16px",
                    backgroundColor: "#f3f4f6",
                    color: "#374151",
                    border: "1px solid #d1d5db",
                    borderRadius: 6,
                    fontSize: 14,
                    fontWeight: 500,
                    cursor: "pointer",
                  }}
                >
                  Clear Filters
                </button>
              </div>
            </div>
          )}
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

        {results && (
          <div>
            <div
              style={{
                marginBottom: 16,
                padding: 12,
                backgroundColor: "#f0f9ff",
                borderRadius: 6,
                fontSize: 14,
                color: "#1e40af",
              }}
            >
              Found {results.total} results
            </div>

            {/* Contacts */}
            {results.contacts.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 12 }}>
                  👤 Contacts ({results.contacts.length})
                </h2>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                    gap: 12,
                  }}
                >
                  {results.contacts.map((contact: any) => (
                    <div
                      key={contact.id}
                      style={{
                        padding: 16,
                        backgroundColor: "white",
                        border: "1px solid #e5e7eb",
                        borderRadius: 8,
                      }}
                    >
                      <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
                        {[contact.firstName, contact.lastName].filter(Boolean).join(" ") || contact.email || "Unnamed contact"}
                      </h3>
                      <p style={{ fontSize: 12, color: "#6b7280" }}>{contact.email}</p>
                      {contact.title && (
                        <p style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>
                          {contact.title}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Companies */}
            {results.companies.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 12 }}>
                  🏢 Companies ({results.companies.length})
                </h2>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                    gap: 12,
                  }}
                >
                  {results.companies.map((company: any) => (
                    <div
                      key={company.id}
                      style={{
                        padding: 16,
                        backgroundColor: "white",
                        border: "1px solid #e5e7eb",
                        borderRadius: 8,
                      }}
                    >
                      <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
                        {company.name}
                      </h3>
                      {company.industry && (
                        <p style={{ fontSize: 12, color: "#6b7280" }}>{company.industry}</p>
                      )}
                      {company.city && (
                        <p style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>
                          {company.city}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Deals */}
            {results.deals.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 12 }}>
                  💼 Deals ({results.deals.length})
                </h2>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                    gap: 12,
                  }}
                >
                  {results.deals.map((deal: any) => (
                    <div
                      key={deal.id}
                      style={{
                        padding: 16,
                        backgroundColor: "white",
                        border: "1px solid #e5e7eb",
                        borderRadius: 8,
                      }}
                    >
                      <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
                        {deal.title}
                      </h3>
                      <p style={{ fontSize: 12, color: "#6b7280" }}>
                        Stage: {deal.stage?.name || "—"}
                      </p>
                      {deal.amount != null && (
                        <p style={{ fontSize: 12, color: "#10b981", marginTop: 4 }}>
                          ${Number(deal.amount).toLocaleString()}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tasks */}
            {results.tasks.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 12 }}>
                  ✓ Tasks ({results.tasks.length})
                </h2>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
                    gap: 12,
                  }}
                >
                  {results.tasks.map((task: any) => (
                    <div
                      key={task.id}
                      style={{
                        padding: 16,
                        backgroundColor: "white",
                        border: "1px solid #e5e7eb",
                        borderRadius: 8,
                      }}
                    >
                      <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>
                        {task.title}
                      </h3>
                      <p style={{ fontSize: 12, color: "#6b7280" }}>
                        Status: {task.status}
                      </p>
                      {task.dueDate && (
                        <p style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>
                          Due: {new Date(task.dueDate).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {!results && !loading && (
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
              Enter a search query and click Search to find records.
            </p>
            <p style={{ color: "#9ca3af", fontSize: 14, marginTop: 8 }}>
              Use advanced filters to narrow down your search.
            </p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}