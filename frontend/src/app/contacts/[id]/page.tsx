"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

export default function ContactDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [contact, setContact] = useState<any>(null);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("timeline");

  useEffect(() => { loadContact(); }, [params.id]);

  const loadContact = async () => {
    setLoading(true);
    try {
      const [contactRes, timelineRes] = await Promise.all([
        fetch(`/api/contacts/${params.id}`),
        fetch(`/api/contacts/${params.id}/activity-timeline`),
      ]);
      setContact(await contactRes.json());
      setTimeline((await timelineRes.json()).timeline || []);
    } catch {} finally { setLoading(false); }
  };

  if (loading) return <p>Loading...</p>;
  if (!contact) return <p>Contact not found.</p>;

  const displayName = contact.firstName && contact.lastName ? `${contact.firstName} ${contact.lastName}` : contact.email;

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <Link href="/contacts" style={{ color: "#6b7280", textDecoration: "none", fontSize: 14, display: "inline-block", marginBottom: 8 }}>← Back to Contacts</Link>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700 }}>{displayName}</h1>
          {contact.email && <p style={{ margin: "4px 0 0", color: "var(--text-muted)" }}>{contact.email}</p>}
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link href={`/contacts/${params.id}/edit`} className="btn-secondary">Edit</Link>
        </div>
      </div>

      {/* Two-panel layout */}
      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        {/* Left panel — info */}
        <div className="card" style={{ flex: "0 0 320px" }}>
          {/* Avatar */}
          <div style={{ width: 80, height: 80, borderRadius: "50%", background: "#ff4800", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 700, marginBottom: 16 }}>
            {displayName.charAt(0).toUpperCase()}
          </div>

          {/* Status */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: "block", fontSize: 12, color: "var(--text-muted)", marginBottom: 4 }}>STATUS</label>
            <span className={`badge-${contact.status}`} style={{ display: "inline-block", padding: "4px 12px", borderRadius: 99, fontSize: 13, fontWeight: 500 }}>{contact.status}</span>
          </div>

          {/* Properties */}
          {[
            { label: "EMAIL", value: contact.email },
            { label: "PHONE", value: contact.phone },
            { label: "COMPANY", value: contact.company },
            { label: "CREATED", value: contact.createdAt ? new Date(contact.createdAt).toLocaleDateString() : "" },
          ].map(({ label, value }) => (
            <div key={label} style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 12, color: "var(--text-muted)", marginBottom: 4 }}>{label}</label>
              <span style={{ fontSize: 14 }}>{value || "—"}</span>
            </div>
          ))}

          {/* Custom properties */}
          {contact.properties && Object.keys(contact.properties).length > 0 && (
            <div style={{ marginTop: 24, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
              <label style={{ display: "block", fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>CUSTOM PROPERTIES</label>
              {Object.entries(contact.properties).map(([key, val]) => (
                <div key={key} style={{ marginBottom: 8 }}>
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{key}: </span>
                  <span style={{ fontSize: 14 }}>{String(val)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right panel — tabs */}
        <div className="card" style={{ flex: 1, minWidth: 320 }}>
          <div className="tab-bar">
            {["timeline", "deals", "tasks", "notes"].map((tab) => (
              <button key={tab} className={`tab-item ${activeTab === tab ? "active" : ""}`} onClick={() => setActiveTab(tab)}>{tab.charAt(0).toUpperCase() + tab.slice(1)}</button>
            ))}
          </div>

          {activeTab === "timeline" && (
            <div>
              {timeline.length === 0 ? (
                <p style={{ color: "var(--text-muted)", textAlign: "center", padding: 32 }}>No activity yet.</p>
              ) : timeline.map((item, i) => (
                <div key={i} style={{ display: "flex", gap: 12, paddingBottom: 16, borderBottom: "1px solid var(--border)", marginBottom: 8 }}>
                  <span style={{ fontSize: 20 }}>{getActivityIcon(item.source)}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 500 }}>{item.subject || item.title || "Note"}</div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                      {new Date(item.displayDate).toLocaleString()} · {item.source}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === "deals" && (
            <div>
              {(contact.deals || []).length === 0 ? (
                <p style={{ color: "var(--text-muted)", textAlign: "center", padding: 32 }}>No deals linked.</p>
              ) : contact.deals.map((deal: any) => (
                <Link key={deal.id} href={`/deals/${deal.id}`} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderBottom: "1px solid var(--border)", textDecoration: "none", color: "inherit" }}>
                  <div>
                    <div style={{ fontWeight: 500 }}>{deal.title}</div>
                    <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{deal.pipeline?.name}</div>
                  </div>
                  <span className="badge-active" style={{ display: "inline-block", padding: "2px 8px", borderRadius: 99, fontSize: 11 }}>{deal.stage.name}</span>
                </Link>
              ))}
            </div>
          )}

          {activeTab === "tasks" && (
            <div>
              {(contact.tasks || []).length === 0 ? (
                <p style={{ color: "var(--text-muted)", textAlign: "center", padding: 32 }}>No tasks assigned.</p>
              ) : contact.tasks.map((task: any) => (
                <div key={task.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontWeight: 500 }}>{task.title}</span>
                  <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "No due date"}</span>
                </div>
              ))}
            </div>
          )}

          {activeTab === "notes" && (
            <div>
              {(contact.notes || []).length === 0 ? (
                <p style={{ color: "var(--text-muted)", textAlign: "center", padding: 32 }}>No notes yet.</p>
              ) : contact.notes.map((note: any) => (
                <div key={note.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ fontWeight: 500 }}>{note.title}</div>
                  {note.content && <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 4, whiteSpace: "pre-wrap" }}>{note.content.substring(0, 200)}{note.content.length > 200 ? "..." : ""}</div>}
                  <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>Created {new Date(note.createdAt).toLocaleDateString()}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function getActivityIcon(source: string): string {
  const icons: Record<string, string> = { activity: "📌", task: "✅", note: "📝" };
  return icons[source] || "📄";
}
