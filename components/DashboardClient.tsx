"use client";

import { useState, useCallback } from "react";
import { signOut } from "next-auth/react";
import { EntryCard } from "./EntryCard";
import { GenerateModal } from "./GenerateModal";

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

interface ConnectedRepo {
  id: string;
  repoFullName: string;
  repoOwner: string;
  repoName: string;
}

interface User {
  id: string;
  name: string;
  username: string;
  avatarUrl: string;
}

interface DashboardClientProps {
  initialEntries: Entry[];
  initialRepos: ConnectedRepo[];
  user: User;
}

export function DashboardClient({
  initialEntries,
  initialRepos,
  user,
}: DashboardClientProps) {
  const [entries, setEntries] = useState<Entry[]>(initialEntries);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = useCallback((message: string, type: "success" | "error" = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const handleGenerated = useCallback((newEntry: Entry) => {
    setEntries((prev) => [newEntry, ...prev]);
    setShowGenerateModal(false);
    showToast("Entry generated! Review and publish when ready.", "success");
  }, [showToast]);

  const handleEntryUpdate = useCallback((updated: Entry) => {
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
  }, []);

  const handleEntryDelete = useCallback((id: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    showToast("Entry deleted.", "success");
  }, [showToast]);

  return (
    <>
      {/* Navigation */}
      <nav className="nav">
        <div className="container nav-inner">
          <a href="/dashboard" className="nav-logo">
            <span className="nav-logo-icon">⟳</span>
            Loop
          </a>
          <div className="nav-actions">
            {user.username && (
              <a
                href={`/u/${user.username}/loop`}
                className="btn btn-ghost btn-sm"
                target="_blank"
                rel="noopener noreferrer"
                id="view-public-page-btn"
              >
                Public page ↗
              </a>
            )}
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              {user.avatarUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="avatar avatar-sm"
                />
              )}
              <button
                id="signout-btn"
                className="btn btn-ghost btn-sm"
                onClick={() => signOut({ callbackUrl: "/sign-in" })}
              >
                Sign out
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Dashboard body */}
      <main className="dashboard">
        <div className="container">
          <div className="dashboard-header">
            <div>
              <h1 className="dashboard-title">Your Dev Journal</h1>
              <p className="dashboard-subtitle">
                {entries.length === 0
                  ? "Generate your first entry to get started"
                  : `${entries.length} entr${entries.length === 1 ? "y" : "ies"} · ${entries.filter((e) => e.isPublished).length} published`}
              </p>
            </div>
            <div className="dashboard-actions">
              <button
                id="generate-entry-btn"
                className="btn btn-primary"
                onClick={() => setShowGenerateModal(true)}
              >
                <span>+</span> Generate entry
              </button>
            </div>
          </div>

          {/* Entry feed */}
          {entries.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">📓</div>
              <h3>No entries yet</h3>
              <p>
                Click &ldquo;Generate entry&rdquo; to connect a GitHub repo and create
                your first AI-generated dev journal update.
              </p>
              <button
                className="btn btn-primary"
                onClick={() => setShowGenerateModal(true)}
              >
                Generate my first entry
              </button>
            </div>
          ) : (
            <div className="entry-feed">
              {entries.map((entry) => (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  onUpdate={handleEntryUpdate}
                  onDelete={handleEntryDelete}
                  onToast={showToast}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Generate Modal */}
      {showGenerateModal && (
        <GenerateModal
          existingRepos={initialRepos}
          onGenerated={handleGenerated}
          onClose={() => setShowGenerateModal(false)}
          onToast={showToast}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className={`toast toast-${toast.type}`}>
            {toast.type === "success" ? "✓" : "✕"} {toast.message}
          </div>
        </div>
      )}
    </>
  );
}
