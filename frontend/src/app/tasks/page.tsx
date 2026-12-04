"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";

interface Task { id: string; title: string; status: string; priority: string; dueDate?: string; assignee?: { name: string } }

function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { loadTasks(); }, [page, filter]);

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

  const handleCreate = async (form: any) => {
    setError("");
    const res = await fetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Could not create the task");
      return;
    }
    setShowModal(false);
    loadTasks();
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    await fetch(`/api/tasks/${id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json", ...getAuthHeaders() }, body: JSON.stringify({ status: newStatus }) });
    loadTasks();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this task?")) return;
    await fetch(`/api/tasks/${id}`, { method: "DELETE", headers: getAuthHeaders() });
    loadTasks();
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>Tasks</h1>
        <button className="btn-primary" onClick={() => setShowModal(true)}>+ New Task</button>
      </div>

      {error && <p style={{ color: "#ef4444", marginBottom: 12 }}>{error}</p>}

      {/* Filters */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {[["all", "All"], ["pending", "Pending"], ["in_progress", "In Progress"], ["completed", "Completed"]].map(([val, label]) => (
          <button key={val} onClick={() => setFilter(val)} style={{
            padding: "6px 14px", borderRadius: 8, border: filter === val ? "2px solid #ff4800" : "1px solid var(--border)",
            cursor: "pointer", fontSize: 13, fontWeight: filter === val ? 600 : 400,
            background: filter === val ? "#fff3ed" : "var(--card-bg)", color: filter === val ? "#ff4800" : "var(--foreground)",
          }}>{label} ({val === "all" ? tasks.length : tasks.filter((t) => t.status === val).length})</button>
        ))}
      </div>

      {loading ? <p>Loading...</p> : (
        <div className="card">
          <table className="crm-table">
            <thead><tr><th>TASK</th><th>STATUS</th><th>PRIORITY</th><th>DUE DATE</th><th></th></tr></thead>
            <tbody>
              {tasks.length === 0 ? (
                <tr><td colSpan={5} style={{ textAlign: "center", padding: 48, color: "var(--text-muted)" }}>No tasks found. Create your first task!</td></tr>
              ) : tasks.map((t) => (
                <tr key={t.id}>
                  <td style={{ fontWeight: 500 }}>{t.title}</td>
                  <td>
                    <select value={t.status} onChange={(e) => handleStatusChange(t.id, e.target.value)} style={{ border: "none", background: "transparent", fontSize: 13, cursor: "pointer" }}>
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td><span className={`badge-${t.priority === "high" ? "lead" : t.priority === "urgent" ? "inactive" : "active"}`} style={{ display: "inline-block", padding: "2px 8px", borderRadius: 99, fontSize: 11, fontWeight: 500 }}>{t.priority}</span></td>
                  <td>{t.dueDate ? new Date(t.dueDate).toLocaleDateString() : "—"}</td>
                  <td><button onClick={() => handleDelete(t.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#ef4444" }}>🗑️</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="pagination">
        <button className="page-btn" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>← Prev</button>
        <span style={{ padding: "6px 12px", fontSize: 13 }}>Page {page}</span>
        <button className="page-btn" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next →</button>
      </div>

      {showModal && <TaskModal onClose={() => setShowModal(false)} onSave={handleCreate} />}
    </div>
  );
}

export default function Page() {
  return (
    <ErrorBoundary>
      <AppLayout><TasksPage /></AppLayout>
    </ErrorBoundary>
  );
}

function TaskModal({ onClose, onSave }: { onClose: () => void; onSave: (data: any) => void }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    dueDate: "",
    priority: "medium",
    status: "pending",
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ margin: "0 0 24px", fontSize: 20, fontWeight: 600 }}>New Task</h2>
        <form onSubmit={(e) => { e.preventDefault(); onSave({ ...form, dueDate: form.dueDate || null }); }}>
          <div style={{ marginBottom: 16, textAlign: "left" }}>
            <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Title *</label>
            <input required className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div style={{ marginBottom: 16, textAlign: "left" }}>
            <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Description</label>
            <textarea className="input-field" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
            <div style={{ textAlign: "left" }}>
              <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Due Date</label>
              <input type="date" className="input-field" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>
            <div style={{ textAlign: "left" }}>
              <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Priority</label>
              <select className="input-field" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "flex-end" }}>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary">Save</button>
          </div>
        </form>
      </div>
    </div>
  );
}
