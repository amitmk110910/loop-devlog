"use client";

import { useState } from "react";

interface Entry {
  id: string;
  repoFullName: string;
  periodStart: string | Date;
  periodEnd: string | Date;
  generatedContent: string;
  editedContent: string | null;
  isPublished: boolean;
  publishedAt: string | Date | null;
  createdAt: string | Date;
}

interface EntryCardProps {
  entry: Entry;
  onUpdate: (updated: Entry) => void;
  onDelete: (id: string) => void;
  onToast: (message: string, type: "success" | "error") => void;
}

function formatDateRange(start: string | Date, end: string | Date) {
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
  const s = new Date(start).toLocaleDateString("en-US", opts);
  const e = new Date(end).toLocaleDateString("en-US", {
    ...opts,
    year: "numeric",
  });
  return `${s} – ${e}`;
}

function timeAgo(date: string | Date) {
  const diff = Date.now() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// Very simple markdown to HTML converter (paragraphs + bold only)
function renderMarkdown(text: string): string {
  return text
    .split(/\n\n+/)
    .map((para) => {
      const inner = para.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
      return `<p>${inner}</p>`;
    })
    .join("");
}

export function EntryCard({ entry, onUpdate, onDelete, onToast }: EntryCardProps) {
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(
    entry.editedContent ?? entry.generatedContent
  );
  const [previewMode, setPreviewMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const displayContent = entry.editedContent ?? entry.generatedContent;

  const patch = async (data: Partial<Entry>) => {
    const res = await fetch(`/api/entries/${entry.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error("Failed to update entry");
    const json = await res.json();
    return json.entry as Entry;
  };

  const handleSaveEdit = async () => {
    setSaving(true);
    try {
      const updated = await patch({ editedContent: editContent });
      onUpdate(updated);
      setEditing(false);
      onToast("Changes saved.", "success");
    } catch {
      onToast("Failed to save changes.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handlePublishToggle = async () => {
    setPublishing(true);
    try {
      const updated = await patch({ isPublished: !entry.isPublished });
      onUpdate(updated);
      onToast(
        updated.isPublished
          ? "Entry published! It's now live on your public page."
          : "Entry unpublished.",
        "success"
      );
    } catch {
      onToast("Failed to update publish status.", "error");
    } finally {
      setPublishing(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch(`/api/entries/${entry.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      onDelete(entry.id);
    } catch {
      onToast("Failed to delete entry.", "error");
      setDeleting(false);
    }
  };

  return (
    <article className="entry-card">
      {/* Header */}
      <div className="entry-card-header">
        <div className="entry-card-meta">
          <span className={`badge badge-dot ${entry.isPublished ? "badge-published" : "badge-draft"}`}>
            {entry.isPublished ? "Published" : "Draft"}
          </span>
          <span className="entry-card-repo">{entry.repoFullName}</span>
          <span className="entry-card-period">
            {formatDateRange(entry.periodStart, entry.periodEnd)}
          </span>
        </div>
        <div className="entry-card-actions">
          {!editing && (
            <>
              <button
                id={`edit-entry-${entry.id}`}
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setEditContent(entry.editedContent ?? entry.generatedContent);
                  setEditing(true);
                  setPreviewMode(false);
                }}
              >
                Edit
              </button>
              <button
                id={`publish-entry-${entry.id}`}
                className={`btn btn-sm ${entry.isPublished ? "btn-ghost" : "btn-success"}`}
                onClick={handlePublishToggle}
                disabled={publishing}
              >
                {publishing ? (
                  <span className="spinner" />
                ) : entry.isPublished ? (
                  "Unpublish"
                ) : (
                  "Publish"
                )}
              </button>
              <button
                id={`delete-entry-${entry.id}`}
                className="btn btn-danger btn-sm"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? (
                  <span className="spinner" />
                ) : confirmDelete ? (
                  "Confirm?"
                ) : (
                  "Delete"
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="entry-card-body">
        {editing ? (
          <div className="editor-container">
            <div className="editor-tabs">
              <button
                className={`editor-tab ${!previewMode ? "active" : ""}`}
                onClick={() => setPreviewMode(false)}
              >
                Edit
              </button>
              <button
                className={`editor-tab ${previewMode ? "active" : ""}`}
                onClick={() => setPreviewMode(true)}
              >
                Preview
              </button>
            </div>

            {previewMode ? (
              <div className="editor-preview prose">
                <div
                  dangerouslySetInnerHTML={{ __html: renderMarkdown(editContent) }}
                />
              </div>
            ) : (
              <textarea
                id={`entry-editor-${entry.id}`}
                className="editor-textarea"
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                placeholder="Edit your journal entry…"
              />
            )}

            <div className="editor-actions">
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  setEditing(false);
                  setEditContent(entry.editedContent ?? entry.generatedContent);
                }}
              >
                Cancel
              </button>
              {entry.editedContent && (
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditContent(entry.generatedContent)}
                  title="Reset to AI-generated content"
                >
                  Reset to original
                </button>
              )}
              <button
                id={`save-entry-${entry.id}`}
                className="btn btn-primary btn-sm"
                onClick={handleSaveEdit}
                disabled={saving}
              >
                {saving ? <><span className="spinner" /> Saving…</> : "Save changes"}
              </button>
            </div>
          </div>
        ) : (
          <div
            className="entry-card-preview"
            dangerouslySetInnerHTML={{ __html: renderMarkdown(displayContent) }}
          />
        )}
      </div>

      {/* Footer */}
      {!editing && (
        <div className="entry-card-footer">
          <span className="entry-card-date">Generated {timeAgo(entry.createdAt)}</span>
          {entry.editedContent && (
            <span
              style={{
                fontSize: "0.75rem",
                color: "var(--accent)",
                background: "var(--accent-dim)",
                padding: "2px 8px",
                borderRadius: "var(--radius-full)",
              }}
            >
              Edited
            </span>
          )}
        </div>
      )}
    </article>
  );
}
