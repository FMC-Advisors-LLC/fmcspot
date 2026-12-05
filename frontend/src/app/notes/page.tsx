"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { getAuthHeaders } from "@/lib/api";

interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  contact?: { firstName?: string; lastName?: string } | null;
  company?: { name?: string } | null;
  deal?: { title?: string } | null;
}

function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    setLoading(true);
    const res = await fetch("/api/notes", { headers: getAuthHeaders() });
    if (res.ok) {
      const data = await res.json();
      setNotes(data.data || []);
    }
    setLoading(false);
  };

  const handleSave = async (formData: any) => {
    const method = editing ? "PUT" : "POST";
    const url = editing ? `/api/notes/${editing.id}` : "/api/notes";
    await fetch(url, {
      method,
      headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    });
    setShowModal(false);
    setEditing(null);
    loadNotes();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this note?")) return;
    await fetch(`/api/notes/${id}`, {
      method: "DELETE",
      headers: getAuthHeaders(),
    });
    loadNotes();
  };

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "var(--text-secondary)" }}>
        Loading notes...
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>
            Notes
          </h1>
          <p style={{ fontSize: 15, color: "var(--text-secondary)" }}>
            Capture important information and context
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditing(null);
            setShowModal(true);
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M8 3v10M3 8h10" />
          </svg>
          New Note
        </button>
      </div>

      {notes.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📝</div>
            <div className="empty-state-title">No notes yet</div>
            <div className="empty-state-description">
              Write your first note to capture important information.
            </div>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEditing(null);
                setShowModal(true);
              }}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M8 3v10M3 8h10" />
              </svg>
              New Note
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          {notes.map((note) => (
            <div
              key={note.id}
              className="card"
              style={{
                padding: 20,
                cursor: "default",
                transition: "all 150ms cubic-bezier(0.4, 0, 0.2, 1)",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = "translateY(-2px)";
                e.currentTarget.style.boxShadow = "0 4px 6px rgba(0, 0, 0, 0.05), 0 2px 4px rgba(0, 0, 0, 0.04)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = "translateY(0)";
                e.currentTarget.style.boxShadow = "0 1px 2px rgba(0, 0, 0, 0.04)";
              }}
            >
              <div className="flex items-start justify-between mb-4">
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 600, color: "var(--text)", marginBottom: 8 }}>
                    {note.title}
                  </h3>
                  <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                    {note.content}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setEditing(note);
                      setShowModal(true);
                    }}
                    aria-label="Edit note"
                    style={{
                      padding: 6,
                      minWidth: 32,
                      height: 32,
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M10 2l2 2-7 7H3v-2l7-7z" />
                    </svg>
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleDelete(note.id)}
                    aria-label="Delete note"
                    style={{
                      color: "var(--error)",
                      padding: 6,
                      minWidth: 32,
                      height: 32,
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M3 4h8M5 4V3a1 1 0 011-1h2a1 1 0 011 1v1M4 4v7a1 1 0 001 1h4a1 1 0 001-1V4" />
                    </svg>
                  </button>
                </div>
              </div>
              <div
                className="flex items-center gap-3"
                style={{
                  fontSize: 13,
                  color: "var(--text-muted)",
                  paddingTop: 12,
                  borderTop: "1px solid var(--border-light)",
                }}
              >
                <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <rect x="2" y="3" width="10" height="9" rx="1" />
                    <path d="M2 6h10M5 1v3M9 1v3" />
                  </svg>
                  {new Date(note.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
                {note.contact && (
                  <>
                    <span style={{ color: "var(--border)" }}>•</span>
                    <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <circle cx="7" cy="4" r="2.5" />
                        <path d="M2.5 12c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4" />
                      </svg>
                      {note.contact.firstName} {note.contact.lastName}
                    </span>
                  </>
                )}
                {note.company && (
                  <>
                    <span style={{ color: "var(--border)" }}>•</span>
                    <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <rect x="2" y="4" width="10" height="8" rx="1" />
                        <path d="M5 4V2h4v2" />
                      </svg>
                      {note.company.name}
                    </span>
                  </>
                )}
                {note.deal && (
                  <>
                    <span style={{ color: "var(--border)" }}>•</span>
                    <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M7 1v12M4 4l3-3 3 3M4 10l3 3 3-3" />
                      </svg>
                      {note.deal.title}
                    </span>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <NoteModal
          note={editing}
          onClose={() => {
            setShowModal(false);
            setEditing(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
}

function NoteModal({
  note,
  onClose,
  onSave,
}: {
  note: Note | null;
  onClose: () => void;
  onSave: (data: any) => void;
}) {
  const [form, setForm] = useState({
    title: note?.title || "",
    content: note?.content || "",
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ margin: "0 0 24px", fontSize: 20, fontWeight: 600 }}>
          {note ? "Edit Note" : "New Note"}
        </h2>
        <form onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
          <div className="form-group">
            <label className="form-label">Title</label>
            <input
              className="input-field"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Content *</label>
            <textarea
              required
              className="input-field"
              rows={6}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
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
        <NotesPage />
      </ErrorBoundary>
    </AppLayout>
  );
}