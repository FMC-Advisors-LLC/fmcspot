"use client";

import { useEffect, useState, useCallback } from "react";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { FormSection, FormField, FormGrid, FormActions, FormError } from "@/components/forms";
import { getAuthHeaders } from "@/lib/api";

/* ─── Types ──────────────────────────────────────────────────── */

interface Task {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate?: string;
  assignee?: { name: string };
}

/* ─── Helpers ────────────────────────────────────────────────── */

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

function getStatusBadge(status: string): string {
  const map: Record<string, string> = {
    open: "badge-info",
    in_progress: "badge-warning",
    completed: "badge-success",
    cancelled: "badge-neutral",
  };
  return map[status] || "badge-neutral";
}

function getPriorityBadge(priority: string): string {
  const map: Record<string, string> = {
    low: "badge-neutral",
    medium: "badge-info",
    high: "badge-warning",
    urgent: "badge-error",
  };
  return map[priority] || "badge-neutral";
}

function formatStatusLabel(status: string): string {
  return status
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function formatPriorityLabel(priority: string): string {
  return priority.charAt(0).toUpperCase() + priority.slice(1);
}

/** Returns a color for the due date based on whether it's overdue, today, or future. */
function getDueDateColor(dueDate: string | undefined): string {
  if (!dueDate) return "var(--text-secondary)";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const due = new Date(dueDate);
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());

  if (dueDay < today) return "var(--error)"; // overdue → red
  if (dueDay.getTime() === today.getTime()) return "var(--warning)"; // today → orange
  return "var(--success)"; // future → green
}

function formatDueDate(dueDate: string | undefined): string {
  if (!dueDate) return "—";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const due = new Date(dueDate);
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());

  if (dueDay.getTime() === today.getTime()) return "Today";
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (dueDay.getTime() === tomorrow.getTime()) return "Tomorrow";
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (dueDay.getTime() === yesterday.getTime()) return "Yesterday";

  return due.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

/* ─── Icons ──────────────────────────────────────────────────── */

function PlusIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M8 3v10M3 8h10" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M3 4h8M5 4V3a1 1 0 011-1h2a1 1 0 011 1v1M4 4v7a1 1 0 001 1h4a1 1 0 001-1V4" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

/* ─── Loading skeleton ───────────────────────────────────────── */

function LoadingSkeleton() {
  return (
    <div>
      {/* Header skeleton */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div style={{ width: 140, height: 28, background: "var(--surface-hover)", borderRadius: "var(--radius-sm)", marginBottom: 8 }} />
          <div style={{ width: 240, height: 16, background: "var(--surface-hover)", borderRadius: "var(--radius-sm)" }} />
        </div>
        <div style={{ width: 130, height: 36, background: "var(--surface-hover)", borderRadius: "var(--radius)" }} />
      </div>
      {/* Filters skeleton */}
      <div className="card mb-6">
        <div style={{ height: 36, background: "var(--surface-hover)", borderRadius: "var(--radius)" }} />
      </div>
      {/* Table skeleton */}
      <div className="table-container">
        <div style={{ padding: "var(--space-4)" }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                gap: 16,
                padding: "var(--space-4) 0",
                borderBottom: i < 4 ? "1px solid var(--border-light)" : "none",
              }}
            >
              {Array.from({ length: 5 }).map((_, j) => (
                <div
                  key={j}
                  style={{
                    flex: j === 0 ? 2 : 1,
                    height: 16,
                    background: "var(--surface-hover)",
                    borderRadius: "var(--radius-sm)",
                  }}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Main page component ────────────────────────────────────── */

function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    let url = `/api/tasks?page=${page}&limit=20`;
    if (filter !== "all") url += `&status=${filter}`;

    try {
      const res = await fetch(url, { headers: getAuthHeaders() });
      const data = await res.json();
      setTasks(data.data || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch {
      setTasks([]);
      setTotalPages(1);
    }
    setLoading(false);
  }, [page, filter]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  // Reset page when filter changes
  useEffect(() => {
    setPage(1);
  }, [filter]);

  const handleSave = async (formData: Record<string, string>) => {
    await fetch("/api/tasks", {
      method: "POST",
      headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });
    setShowModal(false);
    loadTasks();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this task?")) return;
    await fetch(`/api/tasks/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    loadTasks();
  };

  /* ── Loading ──────────────────────────────────────────────── */
  if (loading) {
    return <LoadingSkeleton />;
  }

  /* ── Render ───────────────────────────────────────────────── */
  return (
    <div>
      {/* ─── Page Header ──────────────────────────────────── */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: "var(--text)", marginBottom: 8, lineHeight: 1.2 }}>
            Tasks
          </h1>
          <p style={{ fontSize: 15, color: "var(--text-secondary)", margin: 0 }}>
            Track your to-dos and follow-ups
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <PlusIcon />
          New Task
        </button>
      </div>

      {/* ─── Status Filters ───────────────────────────────── */}
      <div className="card mb-6" style={{ padding: "var(--space-4) var(--space-6)" }}>
        <div className="flex gap-2" style={{ flexWrap: "wrap" }}>
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              className={`btn ${filter === opt.value ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setFilter(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Task List / Empty State ──────────────────────── */}
      {tasks.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <div className="empty-state-title">No tasks yet</div>
            <div className="empty-state-description">
              Create your first task to stay on top of your work.
            </div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <PlusIcon />
              New Task
            </button>
          </div>
        </div>
      ) : (
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Due Date</th>
                <th>Assignee</th>
                <th style={{ width: 80 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr key={task.id} style={{ height: 48 }}>
                  <td style={{ fontWeight: 600, color: "var(--text)" }}>{task.title}</td>
                  <td>
                    <span className={`badge ${getStatusBadge(task.status)}`}>
                      {formatStatusLabel(task.status)}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${getPriorityBadge(task.priority)}`}>
                      {formatPriorityLabel(task.priority)}
                    </span>
                  </td>
                  <td style={{ color: getDueDateColor(task.dueDate), fontWeight: 500 }}>
                    {formatDueDate(task.dueDate)}
                  </td>
                  <td style={{ color: "var(--text-secondary)" }}>
                    {task.assignee?.name || "—"}
                  </td>
                  <td>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => handleDelete(task.id)}
                      aria-label="Delete task"
                      style={{ color: "var(--error)" }}
                    >
                      <TrashIcon />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ─── Pagination ───────────────────────────────────── */}
      {totalPages > 1 && (
        <div className="pagination">
          <button className="page-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span style={{ padding: "8px 16px", color: "var(--text-secondary)", fontSize: 13 }}>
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

      {/* ─── New Task Modal ───────────────────────────────── */}
      {showModal && (
        <TaskModal onClose={() => setShowModal(false)} onSave={handleSave} />
      )}
    </div>
  );
}

/* ─── Task Modal ─────────────────────────────────────────────── */

function TaskModal({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (data: Record<string, string>) => void;
}) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    dueDate: "",
    priority: "medium",
  });
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Task title is required");
      return;
    }
    onSave(form);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 600 }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 24 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>New Task</h2>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-muted)",
              padding: 4,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "var(--radius-sm)",
            }}
            aria-label="Close modal"
          >
            <CloseIcon />
          </button>
        </div>

        {error && <FormError message={error} onDismiss={() => setError("")} />}

        <form onSubmit={handleSubmit}>
          <FormSection title="Task Information" description="Basic task details">
            <FormGrid columns={1}>
              <FormField
                label="Task Title"
                name="title"
                type="text"
                value={form.title}
                onChange={(value) => setForm({ ...form, title: value })}
                placeholder="Enter task title"
                required
                helpText="A clear, actionable title for this task"
              />
            </FormGrid>
          </FormSection>

          <FormSection title="Details" description="Additional information and scheduling">
            <FormGrid columns={1}>
              <FormField
                label="Description"
                name="description"
                type="textarea"
                value={form.description}
                onChange={(value) => setForm({ ...form, description: value })}
                placeholder="Add details about this task…"
                helpText="Optional description or notes"
              />
            </FormGrid>
            <FormGrid columns={2}>
              <FormField
                label="Due Date"
                name="dueDate"
                type="text"
                value={form.dueDate}
                onChange={(value) => setForm({ ...form, dueDate: value })}
                placeholder="YYYY-MM-DD"
                helpText="When is this task due?"
              />
              <FormField
                label="Priority"
                name="priority"
                type="select"
                value={form.priority}
                onChange={(value) => setForm({ ...form, priority: value })}
                options={[
                  { value: "low", label: "Low" },
                  { value: "medium", label: "Medium" },
                  { value: "high", label: "High" },
                  { value: "urgent", label: "Urgent" },
                ]}
              />
            </FormGrid>
          </FormSection>

          <FormActions>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Task
            </button>
          </FormActions>
        </form>
      </div>
    </div>
  );
}

/* ─── Page export ────────────────────────────────────────────── */

export default function Page() {
  return (
    <AppLayout>
      <ErrorBoundary>
        <TasksPage />
      </ErrorBoundary>
    </AppLayout>
  );
}