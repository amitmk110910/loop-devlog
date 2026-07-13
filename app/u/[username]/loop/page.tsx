import { prisma } from "@/lib/db";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return {
    title: `${username}'s Loop — Dev Journal`,
    description: `Read ${username}'s developer journal — a weekly changelog of what they've been building.`,
  };
}

function formatDateRange(start: Date, end: Date) {
  const opts: Intl.DateTimeFormatOptions = { month: "long", day: "numeric" };
  const s = start.toLocaleDateString("en-US", opts);
  const e = end.toLocaleDateString("en-US", { ...opts, year: "numeric" });
  return `${s} – ${e}`;
}

// Simple markdown to HTML (paragraphs + bold)
function renderMarkdown(text: string): string {
  return text
    .split(/\n\n+/)
    .map((para) => {
      const inner = para.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
      return `<p>${inner}</p>`;
    })
    .join("");
}

export default async function PublicLoopPage({ params }: Props) {
  const { username } = await params;

  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      username: true,
      name: true,
      avatarUrl: true,
    },
  });

  if (!user) notFound();

  const entries = await prisma.journalEntry.findMany({
    where: { userId: user.id, isPublished: true },
    orderBy: { publishedAt: "desc" },
  });

  return (
    <main className="public-page">
      <div className="container-narrow">
        {/* Profile Header */}
        <header className="profile-header">
          {user.avatarUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={user.avatarUrl}
              alt={user.name || user.username}
              className="avatar avatar-xl"
            />
          )}
          <div className="profile-info">
            <h1 className="profile-name">{user.name || user.username}</h1>
            <div className="profile-meta">
              <span>@{user.username}</span>
              <span>·</span>
              <a
                href={`https://github.com/${user.username}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub ↗
              </a>
              <span>·</span>
              <span>
                {entries.length} update{entries.length !== 1 ? "s" : ""}
              </span>
            </div>
          </div>
        </header>

        {/* Entry Feed */}
        {entries.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📭</div>
            <h3>Nothing published yet</h3>
            <p>{user.username} hasn&apos;t published any dev journal entries yet.</p>
          </div>
        ) : (
          <div>
            {entries.map((entry) => {
              const content = entry.editedContent ?? entry.generatedContent;
              return (
                <article key={entry.id} className="public-entry">
                  <div className="public-entry-header">
                    <span className="entry-card-repo">{entry.repoFullName}</span>
                    <span className="public-entry-date">
                      {formatDateRange(
                        new Date(entry.periodStart),
                        new Date(entry.periodEnd)
                      )}
                    </span>
                  </div>
                  <div
                    className="prose"
                    dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
                  />
                </article>
              );
            })}
          </div>
        )}

        {/* Footer */}
        <footer className="public-footer">
          <p>
            Powered by{" "}
            <a href="/" style={{ color: "var(--accent)" }}>
              Loop
            </a>{" "}
            · AI-generated developer changelogs
          </p>
        </footer>
      </div>
    </main>
  );
}
