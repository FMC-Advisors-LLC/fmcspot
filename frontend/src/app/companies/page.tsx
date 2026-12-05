"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { FormSection, FormField, FormGrid, FormActions, FormError } from "@/components/forms";
import { getAuthHeaders } from "@/lib/api";

interface Company {
  id: string;
  name: string;
  domain?: string;
  industry?: string;
  size?: string;
}

function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);

  useEffect(() => {
    loadCompanies();
  }, [page, search]);

  const loadCompanies = async () => {
    setLoading(true);
    let url = `/api/companies?page=${page}&limit=20`;
    if (search) url += `&search=${encodeURIComponent(search)}`;
    const res = await fetch(url, { headers: getAuthHeaders() });
    const data = await res.json();
    setCompanies(data.data || []);
    setTotalPages(data.pagination?.totalPages || 1);
    setLoading(false);
  };

  const handleSave = async (formData: any) => {
    const method = editingCompany ? "PUT" : "POST";
    const url = editingCompany ? `/api/companies/${editingCompany.id}` : "/api/companies";

    await fetch(url, {
      method,
      headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });

    setShowModal(false);
    setEditingCompany(null);
    loadCompanies();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this company?")) return;
    await fetch(`/api/companies/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    loadCompanies();
  };

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "var(--text-secondary)" }}>
        Loading companies...
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>
            Companies
          </h1>
          <p style={{ fontSize: 15, color: "var(--text-secondary)" }}>
            Manage your company records
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditingCompany(null);
            setShowModal(true);
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M8 3v10M3 8h10" />
          </svg>
          Add Company
        </button>
      </div>

      <div className="card mb-6">
        <input
          type="search"
          className="input-field"
          placeholder="Search companies..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: "100%" }}
        />
      </div>

      {companies.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">🏢</div>
            <div className="empty-state-title">No companies yet</div>
            <div className="empty-state-description">
              Add your first company to organize your contacts and deals.
            </div>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditingCompany(null);
                setShowModal(true);
              }}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8 3v10M3 8h10" />
              </svg>
              Add Company
            </button>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Domain</th>
                <th>Industry</th>
                <th>Size</th>
                <th style={{ width: 120 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((company) => (
                <tr key={company.id}>
                  <td>
                    <Link
                      href={`/companies/${company.id}`}
                      style={{ color: "var(--text)", textDecoration: "none", fontWeight: 500 }}
                    >
                      {company.name}
                    </Link>
                  </td>
                  <td style={{ color: "var(--text-secondary)" }}>{company.domain || "—"}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{company.industry || "—"}</td>
                  <td style={{ color: "var(--text-secondary)" }}>{company.size || "—"}</td>
                  <td>
                    <div className="flex gap-2">
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setEditingCompany(company);
                          setShowModal(true);
                        }}
                        aria-label="Edit company"
                      >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path d="M10 2l2 2-7 7H3v-2l7-7z" />
                        </svg>
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleDelete(company.id)}
                        aria-label="Delete company"
                        style={{ color: "var(--error)" }}
                      >
                        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                          <path d="M3 4h8M5 4V3a1 1 0 011-1h2a1 1 0 011 1v1M4 4v7a1 1 0 001 1h4a1 1 0 001-1V4" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div className="pagination">
          <button className="page-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span style={{ padding: "8px 16px", color: "var(--text-secondary)" }}>
            Page {page} of {totalPages}
          </span>
          <button
            className="page-btn"
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}

      {showModal && (
        <CompanyModal
          company={editingCompany}
          onClose={() => {
            setShowModal(false);
            setEditingCompany(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

function CompanyModal({
  company,
  onClose,
  onSave,
}: {
  company: any;
  onClose: () => void;
  onSave: (data: any) => void;
}) {
  const [form, setForm] = useState({
    name: company?.name || "",
    domain: company?.domain || "",
    industry: company?.industry || "",
    size: company?.size || "",
  });
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Company name is required");
      return;
    }
    onSave(form);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 600 }}>
        <h2 style={{ margin: "0 0 24px", fontSize: 20, fontWeight: 600 }}>
          {company ? "Edit Company" : "New Company"}
        </h2>

        {error && <FormError message={error} onDismiss={() => setError("")} />}

        <form onSubmit={handleSubmit}>
          <FormSection title="Company Information" description="Basic company details">
            <FormGrid columns={1}>
              <FormField
                label="Company Name"
                name="name"
                type="text"
                value={form.name}
                onChange={(value) => setForm({ ...form, name: value })}
                placeholder="Enter company name"
                required
                helpText="The official name of the company"
              />
            </FormGrid>
          </FormSection>

          <FormSection title="Details" description="Additional company information">
            <FormGrid columns={2}>
              <FormField
                label="Domain"
                name="domain"
                type="url"
                value={form.domain}
                onChange={(value) => setForm({ ...form, domain: value })}
                placeholder="acme.com"
                helpText="Company website domain"
              />
              <FormField
                label="Industry"
                name="industry"
                type="text"
                value={form.industry}
                onChange={(value) => setForm({ ...form, industry: value })}
                placeholder="Technology, Healthcare, etc."
              />
            </FormGrid>
            <FormGrid columns={1}>
              <FormField
                label="Company Size"
                name="size"
                type="select"
                value={form.size}
                onChange={(value) => setForm({ ...form, size: value })}
                options={[
                  { value: "", label: "Not set" },
                  { value: "1-10", label: "1-10 employees" },
                  { value: "11-50", label: "11-50 employees" },
                  { value: "51-200", label: "51-200 employees" },
                  { value: "201-500", label: "201-500 employees" },
                  { value: "500+", label: "500+ employees" },
                ]}
              />
            </FormGrid>
          </FormSection>

          <FormActions>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {company ? "Save Changes" : "Create Company"}
            </button>
          </FormActions>
        </form>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <AppLayout>
      <ErrorBoundary>
        <CompaniesPage />
      </ErrorBoundary>
    </AppLayout>
  );
}