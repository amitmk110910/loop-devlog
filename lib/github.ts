import { Octokit } from "@octokit/rest";

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  private: boolean;
  html_url: string;
  pushed_at: string | null;
  language: string | null;
  stargazers_count: number;
}

export interface GitHubCommit {
  sha: string;
  message: string;
  author: string;
  date: string;
  url: string;
}

export interface GitHubPR {
  number: number;
  title: string;
  body: string | null;
  mergedAt: string;
  url: string;
  author: string;
}

export interface RecentActivity {
  commits: GitHubCommit[];
  prs: GitHubPR[];
}

export async function getUserRepos(accessToken: string): Promise<GitHubRepo[]> {
  const octokit = new Octokit({ auth: accessToken });

  const repos: GitHubRepo[] = [];
  let page = 1;

  while (true) {
    const { data } = await octokit.repos.listForAuthenticatedUser({
      sort: "pushed",
      direction: "desc",
      per_page: 50,
      page,
    });

    if (data.length === 0) break;

    repos.push(
      ...data.map((r) => ({
        id: r.id,
        name: r.name,
        full_name: r.full_name,
        description: r.description,
        private: r.private,
        html_url: r.html_url,
        pushed_at: r.pushed_at ?? null,
        language: r.language ?? null,
        stargazers_count: r.stargazers_count ?? 0,
      }))
    );

    // Cap at first 3 pages (150 repos) to stay responsive
    if (data.length < 50 || page >= 3) break;
    page++;
  }

  return repos;
}

export async function getRecentActivity(
  accessToken: string,
  owner: string,
  repo: string,
  since: Date
): Promise<RecentActivity> {
  const octokit = new Octokit({ auth: accessToken });
  const sinceIso = since.toISOString();

  // Fetch commits (paginated)
  let rawCommits: any[] = [];
  try {
    rawCommits = await octokit.paginate(octokit.repos.listCommits, {
      owner,
      repo,
      since: sinceIso,
      per_page: 100,
    });
  } catch (err) {
    console.error("Failed to fetch commits:", err);
  }

  const commits: GitHubCommit[] = rawCommits.map((c) => ({
    sha: c.sha.substring(0, 7),
    message: c.commit.message.split("\n")[0], // subject line only
    author: c.commit.author?.name || c.author?.login || "Unknown",
    date: c.commit.author?.date || "",
    url: c.html_url,
  }));

  // Fetch merged PRs via search API (paginated)
  let rawPRs: any[] = [];
  try {
    const sinceDate = since.toISOString().split("T")[0];
    rawPRs = await octokit.paginate(octokit.search.issuesAndPullRequests, {
      q: `repo:${owner}/${repo} is:pr is:merged merged:>=${sinceDate}`,
      per_page: 100,
      sort: "updated",
    });
  } catch (err) {
    console.error("Failed to fetch PRs:", err);
  }

  const prs: GitHubPR[] = rawPRs.map((pr) => ({
    number: pr.number,
    title: pr.title,
    body: pr.body ? pr.body.substring(0, 500) : null,
    mergedAt: pr.pull_request?.merged_at || "",
    url: pr.html_url,
    author: pr.user?.login || "Unknown",
  }));

  return { commits, prs };
}
