"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";

interface Task {
  id: string;
  title: string;
  status: string;
  priority: string;
  dueDate?: string;
  assignee?: { name: string };
}

function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadTasks();
  }, [page, filter]);

  const loadTasks = async () => {
    setLoading(true);
    let url = `/api/tasks?page=${page}&limit=20`;
    if (filter !== "all") url += `&status=${filter}`;
    const res = await fetch(url, { headers: getAuthHeaders() });
    const data = await res.json();
    setTasks(data.data || []);
    setTotalPages(data.pagination?.totalPages || 1);
    setLoading(false);
  };

  const handleSave = async (formData: any) => {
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

  const getStatusBadge = (status: string) => {
    const badges: Record<string, string> = {
      open: "badge-info",
      in_progress: "badge-warning",
      completed: "badge-success",
      cancelled: "badge-neutral",
    };
    return badges[status] || "badge-neutral";
  };

  const getPriorityBadge = (priority: string) => {
    const badges: Record<string, string> = {
      low: "badge-neutral",
      medium: "badge-info",
      high: "badge-warning",
      urgent: "badge-error",
    };
    return badges[priority] || "badge-neutral";
  };

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "var(--text-secondary)" }}>
        Loading tasks...
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>
            Tasks
          </h1>
          <p style={{ fontSize: 15, color: "var(--text-secondary)" }}>
            Track your to-dos and follow-ups
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M8 3v10M3 8h10" />
          </svg>
          New Task
        </button>
      </div>

      <div className="card mb-6">
        <div className="flex gap-2">
          {["all", "open", "in_progress", "completed"].map((status) => (
            <button
              key={status}
              className={`btn ${filter === status ? "btn-primary" : "btn-secondary"}`}
              onClick={() => setFilter(status)}
            >
              {status === "all" ? "All" : status.replace("_", " ")}
            </button>
          ))}
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">✅</div>
            <div className="empty-state-title">No tasks yet</div>
            <div className="empty-state-description">
              Create your first task to stay on top of your work.
            </div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8 3v10M3 8h10" />
              </svg>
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
                <tr key={task.id}>
                  <td style={{ fontWeight: 500 }}>{task.title}</td>
                  <td>
                    <span className={`badge ${getStatusBadge(task.status)}`}>
                      {task.status.replace("_", " ")}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${getPriorityBadge(task.priority)}`}>
                      {task.priority}
                    </span>
                  </td>
                  <td style={{ color: "var(--text-secondary)" }}>
                    {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "—"}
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
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M3 4h8M5 4V3a1 1 0 011-1h2a1 1 0 011 1v1M4 4v7a1 1 0 001 1h4a1 1 0 001-1V4" />
                      </svg>
                    </button>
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
        <TaskModal onClose={() => setShowModal(false)} onSave={handleSave} />
      )}
    </div>
  );
}

function TaskModal({ onClose, onSave }: { onClose: () => void; onSave: (data: any) => void }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    dueDate: "",
    priority: "medium",
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ margin: "0 0 24px", fontSize: 20, fontWeight: 600 }}>New Task</h2>
        <form onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input
              required
              className="input-field"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea
              className="input-field"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input
                type="date"
                className="input-field"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select
                className="input-field"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3" style={{ justifyContent: "flex-end", marginTop: 24 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Page() {
  return (
    <AppLayout>
      <ErrorBoundary>
        <TasksPage />
      </ErrorBoundary>
    </AppLayout>
  );
}