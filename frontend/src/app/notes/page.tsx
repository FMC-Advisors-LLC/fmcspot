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
  const [error, setError] = useState("");

  useEffect(() => { loadNotes(); }, []);

  const loadNotes = async () => {
    setLoading(true);
    const res = await fetch("/api/notes", { headers: getAuthHeaders() });
    if (res.ok) {
      const data = await res.json();
      setNotes(Array.isArray(data) ? data : data.data || []);
    }
    setLoading(false);
  };

  const handleSave = async (form: { title: string; content: string }) => {
    setError("");
    const isEdit = Boolean(editing);
    const res = await fetch(isEdit ? `/api/notes/${editing!.id}` : "/api/notes", {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify(form),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error || "Could not save the note");
      return;
    }
    setShowModal(false);
    setEditing(null);
    loadNotes();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this note?")) return;
    await fetch(`/api/notes/${id}`, { method: "DELETE", headers: getAuthHeaders() });
    loadNotes();
  };

  const linkedTo = (n: Note): string => {
    if (n.contact) return `${n.contact.firstName ?? ""} ${n.contact.lastName ?? ""}`.trim();
    if (n.company?.name) return n.company.name;
    if (n.deal?.title) return n.deal.title;
    return "—";
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>Notes</h1>
        <button className="btn-primary" onClick={() => { setEditing(null); setShowModal(true); }}>+ New Note</button>
      </div>

      {error && <p style={{ color: "#ef4444", marginBottom: 12 }}>{error}</p>}

      {loading ? (
        <p>Loading...</p>
      ) : notes.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 48, color: "var(--text-muted)" }}>
          No notes yet. Create your first note!
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
          {notes.map((n) => (
            <div key={n.id} className="card" style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <h3 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 600 }}>{n.title || "Untitled"}</h3>
                <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                  <button onClick={() => { setEditing(n); setShowModal(true); }} aria-label="Edit note" style={{ background: "none", border: "none", cursor: "pointer", color: "#6b7280" }}>✏️</button>
                  <button onClick={() => handleDelete(n.id)} aria-label="Delete note" style={{ background: "none", border: "none", cursor: "pointer", color: "#ef4444" }}>🗑️</button>
                </div>
              </div>
              <p style={{ margin: "0 0 12px", color: "var(--text-muted)", fontSize: 14, lineHeight: 1.5, whiteSpace: "pre-wrap", flex: 1 }}>{n.content}</p>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-muted)", borderTop: "1px solid var(--border)", paddingTop: 8 }}>
                <span>{linkedTo(n)}</span>
                <span>{new Date(n.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <NoteModal note={editing} onClose={() => { setShowModal(false); setEditing(null); }} onSave={handleSave} />
      )}
    </div>
  );
}

export default function Page() {
  return (
    <ErrorBoundary>
      <AppLayout><NotesPage /></AppLayout>
    </ErrorBoundary>
  );
}

function NoteModal({ note, onClose, onSave }: { note: Note | null; onClose: () => void; onSave: (data: any) => void }) {
  const [form, setForm] = useState({
    title: note?.title || "",
    content: note?.content || "",
  });

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <h2 style={{ margin: "0 0 24px", fontSize: 20, fontWeight: 600 }}>{note ? "Edit Note" : "New Note"}</h2>
        <form onSubmit={(e) => { e.preventDefault(); onSave(form); }}>
          <div style={{ marginBottom: 16, textAlign: "left" }}>
            <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Title</label>
            <input className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div style={{ marginBottom: 24, textAlign: "left" }}>
            <label style={{ display: "block", marginBottom: 4, fontSize: 13, fontWeight: 500 }}>Content *</label>
            <textarea required className="input-field" rows={6} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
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
