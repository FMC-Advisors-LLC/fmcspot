"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { getAuthHeaders } from "@/lib/api";

interface ContactDetail {
  id: string; email: string; firstName?: string; lastName?: string; phone?: string;
  website?: string; company?: string; status: string; createdAt: string; updatedAt: string;
}

interface TimelineItem {
  id: string; type: string; subject: string; description?: string; contactId?: string;
  companyId?: string; dealId?: string; metadata?: Record<string, any>; createdAt: string;
}

interface Task {
  id: string; title: string; status: string; priority: string; dueDate?: string;
  assignee?: { name: string }; contact?: ContactDetail; company?: { name: string };
}

export default function ContactDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [contact, setContact] = useState<ContactDetail | null>(null);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("timeline");
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");

  useEffect(() => { loadData(); }, [params.id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      if (!token) { router.push("/login"); return; }
      const headers = getAuthHeaders();

      const contactRes = await fetch(`/api/contacts/${params.id}`, { headers });
      if (contactRes.ok) setContact(await contactRes.json());

      // Fetch timeline from activities endpoint
      const activityRes = await fetch(`/api/contacts/${params.id}/activities`, { headers });
      if (activityRes.ok) {
        const data = await activityRes.json();
        setTimeline(data.activities || []);
      }

      // Fetch related tasks
      const taskRes = await fetch(`/api/tasks?contactId=${params.id}`, { headers });
      if (taskRes.ok) {
        const data = await taskRes.json();
        setTasks(data.data || []);
      }
    } catch {} finally { setLoading(false); }
  };

  const handleSaveNote = async () => {
    if (!noteTitle.trim()) return;
    const res = await fetch(`/api/contacts/${params.id}/notes`, {
      method: "POST",
      headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ title: noteTitle, content: noteContent }),
    });
    if (res.ok) { setShowNoteModal(false); setNoteTitle(""); setNoteContent(""); loadData(); }
  };

  const displayName = contact ? [contact.firstName, contact.lastName].filter(Boolean).join(" ") || contact.email : "";

  if (loading) return <div style={{ padding: 40, textAlign: "center" }}><p>Loading...</p></div>;
  if (!contact) return <div style={{ padding: 40, textAlign: "center" }}><p>Contact not found.</p><Link href="/contacts" style={{ color: "#ff4800" }}>← Back to contacts</Link></div>;

  const statusColors: Record<string, string> = { lead: "#3b82f6", customer: "#10b981", churned: "#ef4444" };
  const priorityColors: Record<string, string> = { low: "#9ca3af", medium: "#3b82f6", high: "#f59e0b", urgent: "#ef4444" };

  return (
    <div style={{ padding: "24px 32px", maxWidth: 1200 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <Link href="/contacts" style={{ color: "#888", textDecoration: "none", fontSize: 13, marginBottom: 8, display: "block" }}>← Back to contacts</Link>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>{displayName}</h1>
          <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>{contact.email}</p>
        </div>
        <button onClick={() => router.push(`/contacts/${params.id}/edit`)} className="btn-primary" style={{ padding: "8px 16px" }}>Edit</button>
      </div>

      {/* Avatar + Status */}
      <div style={{ display: "flex", gap: 24, marginBottom: 24, flexWrap: "wrap" }}>
        <div style={{ width: 80, height: 80, borderRadius: "50%", background: "#ff4800", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 700 }}>
          {displayName.charAt(0).toUpperCase()}
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
            <span className="badge" style={{ background: statusColors[contact.status] || "#9ca3af", color: "#fff", padding: "4px 12px", borderRadius: 12, fontSize: 12 }}>{contact.status}</span>
          </div>
          <p style={{ margin: 0, fontSize: 14, color: "var(--text-muted)" }}>Created {new Date(contact.createdAt).toLocaleDateString()}</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 0, borderBottom: "2px solid var(--border)", marginBottom: 24 }}>
        {[["timeline", "Timeline"], ["tasks", "Tasks"]].map(([key, label]) => (
          <div key={key} onClick={() => setActiveTab(key)} style={{
            padding: "10px 20px", cursor: "pointer", borderBottom: activeTab === key ? "3px solid #ff4800" : "none",
            color: activeTab === key ? "#ff4800" : "var(--text-muted)", fontWeight: activeTab === key ? 600 : 400, fontSize: 14,
          }}>{label}</div>
        ))}
      </div>

      {/* Tab Content */}
      <div className="card">
        {activeTab === "timeline" && (
          <div>
            {(timeline.length === 0) ? (
              <p style={{ color: "var(--text-muted)", textAlign: "center", padding: 32 }}>No activity yet.</p>
            ) : timeline.map((item: TimelineItem) => (
              <div key={item.id} style={{ display: "flex", gap: 16, padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: "#f3f4f6", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>{getActivityIcon(item.type)}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{item.subject}</div>
                  {item.description && <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>{item.description}</div>}
                  <div style={{ fontSize: 11, color: "#888", marginTop: 4 }}>{new Date(item.createdAt).toLocaleString()}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === "tasks" && (
          <div>
            {(tasks.length === 0) ? (
              <p style={{ color: "var(--text-muted)", textAlign: "center", padding: 32 }}>No tasks for this contact.</p>
            ) : tasks.map((task: Task) => (
              <div key={task.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 14 }}>{task.title}</div>
                  <span className="badge" style={{ background: priorityColors[task.priority] || "#9ca3af", color: "#fff", padding: "2px 8px", borderRadius: 8, fontSize: 11, marginLeft: 8 }}>{task.priority}</span>
                </div>
                <div style={{ display: "flex", gap: 16, alignItems: "center" }}>
                  <span className="badge" style={{ background: task.status === "completed" ? "#10b981" : "#f3f4f6", color: task.status === "completed" ? "#fff" : "var(--text-muted)", padding: "2px 8px", borderRadius: 8, fontSize: 11 }}>{task.status}</span>
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "No due date"}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Note Modal */}
      {showNoteModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }} onClick={() => setShowNoteModal(false)}>
          <div className="card" style={{ width: 480, padding: 24 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 16px" }}>Add Note</h3>
            <input value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="Title" style={{ width: "100%", padding: "8px 12px", marginBottom: 12, border: "1px solid var(--border)", borderRadius: 6 }} />
            <textarea value={noteContent} onChange={(e) => setNoteContent(e.target.value)} placeholder="Content" rows={4} style={{ width: "100%", padding: "8px 12px", marginBottom: 16, border: "1px solid var(--border)", borderRadius: 6 }} />
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn-secondary" onClick={() => setShowNoteModal(false)}>Cancel</button>
              <button className="btn-primary" onClick={handleSaveNote}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function getActivityIcon(source: string): string {
  const icons: Record<string, string> = { activity: "📌", task: "✅", note: "📝" };
  return icons[source] || "📄";
}
