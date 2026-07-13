"use client";

import { useState, useEffect } from "react";
import type { GitHubRepo } from "@/lib/github";

interface ConnectedRepo {
  id: string;
  repoFullName: string;
  repoOwner: string;
  repoName: string;
}

interface GenerateModalProps {
  existingRepos: ConnectedRepo[];
  onGenerated: (entry: any) => void;
  onClose: () => void;
  onToast: (message: string, type: "success" | "error") => void;
}

export function GenerateModal({
  existingRepos,
  onGenerated,
  onClose,
  onToast,
}: GenerateModalProps) {
  const [step, setStep] = useState<"repo" | "generating">("repo");
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(true);
  const [selectedRepo, setSelectedRepo] = useState<string>(
    existingRepos[0]?.repoFullName || ""
  );
  const [periodDays, setPeriodDays] = useState(7);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/repos")
      .then((r) => r.json())
      .then((data) => {
        setRepos(data.repos || []);
        if (!selectedRepo && data.repos?.length > 0) {
          setSelectedRepo(data.repos[0].full_name);
        }
      })
      .catch(() => setError("Failed to load repos. Check your connection."))
      .finally(() => setLoadingRepos(false));
  }, [selectedRepo]);

  const handleGenerate = async () => {
    if (!selectedRepo) {
      setError("Please select a repository.");
      return;
    }
    setError(null);
    setGenerating(true);
    setStep("generating");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ repoFullName: selectedRepo, periodDays }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Generation failed");
      }

      onGenerated(data.entry);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
      setStep("repo");
      setGenerating(false);
    }
  };

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="generate-modal-title">
        <div className="modal-header">
          <h2 id="generate-modal-title" style={{ fontSize: "1.125rem" }}>
            Generate Journal Entry
          </h2>
          <button id="generate-modal-close" className="modal-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {step === "generating" ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "16px",
              padding: "32px 0",
              textAlign: "center",
            }}
          >
            <div className="spinner" style={{ width: 36, height: 36 }} />
            <p style={{ color: "var(--text-secondary)" }}>
              Fetching commits from <strong style={{ color: "var(--text-primary)" }}>{selectedRepo}</strong>
              <br />
              and generating your entry with Gemini…
            </p>
            <p className="text-xs text-muted">This usually takes 5–15 seconds</p>
          </div>
        ) : (
          <>
            {/* Repo selector */}
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <div>
                <label
                  htmlFor="repo-select"
                  style={{
                    display: "block",
                    fontSize: "0.875rem",
                    fontWeight: 500,
                    color: "var(--text-secondary)",
                    marginBottom: "8px",
                  }}
                >
                  Repository
                </label>
                {loadingRepos ? (
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      color: "var(--text-muted)",
                      fontSize: "0.875rem",
                    }}
                  >
                    <div className="spinner" /> Loading repos…
                  </div>
                ) : (
                  <select
                    id="repo-select"
                    className="input select"
                    value={selectedRepo}
                    onChange={(e) => setSelectedRepo(e.target.value)}
                  >
                    {repos.length === 0 && (
                      <option value="">No repos found</option>
                    )}
                    {repos.map((r) => (
                      <option key={r.full_name} value={r.full_name}>
                        {r.full_name}
                        {r.private ? " 🔒" : ""}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Period selector */}
              <div>
                <label
                  htmlFor="period-select"
                  style={{
                    display: "block",
                    fontSize: "0.875rem",
                    fontWeight: 500,
                    color: "var(--text-secondary)",
                    marginBottom: "8px",
                  }}
                >
                  Time period
                </label>
                <select
                  id="period-select"
                  className="input select"
                  value={periodDays}
                  onChange={(e) => setPeriodDays(Number(e.target.value))}
                >
                  <option value={1}>Last 1 day</option>
                  <option value={3}>Last 3 days</option>
                  <option value={7}>Last 7 days (default)</option>
                  <option value={14}>Last 14 days</option>
                  <option value={30}>Last 30 days</option>
                  <option value={90}>Last 90 days</option>
                  <option value={365}>Last 1 year</option>
                  <option value={730}>Last 2 years</option>
                </select>
              </div>
            </div>

            {error && (
              <div
                style={{
                  marginTop: 16,
                  padding: "10px 14px",
                  background: "var(--red-dim)",
                  border: "1px solid rgba(240,104,120,0.3)",
                  borderRadius: "var(--radius-md)",
                  color: "var(--red)",
                  fontSize: "0.875rem",
                }}
              >
                {error}
              </div>
            )}

            <div className="modal-footer">
              <button id="generate-cancel-btn" className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button
                id="generate-submit-btn"
                className="btn btn-primary"
                onClick={handleGenerate}
                disabled={!selectedRepo || loadingRepos || generating}
              >
                Generate entry
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
