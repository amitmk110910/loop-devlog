import { GoogleGenerativeAI } from "@google/generative-ai";
import type { GitHubCommit, GitHubPR } from "./github";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

function formatDate(iso: string): string {
  if (!iso) return "unknown date";
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export async function generateEntry(
  commits: GitHubCommit[],
  prs: GitHubPR[],
  repoFullName: string,
  periodStart: Date,
  periodEnd: Date
): Promise<string> {
  const model = genAI.getGenerativeModel({ model: "gemini-3.5-flash" });

  const startStr = formatDate(periodStart.toISOString());
  const endStr = formatDate(periodEnd.toISOString());

  const commitList =
    commits.length > 0
      ? commits
          .map((c) => `- [${c.sha}] ${c.message} (${c.author}, ${formatDate(c.date)})`)
          .join("\n")
      : "No commits in this period.";

  const prList =
    prs.length > 0
      ? prs
          .map(
            (pr) =>
              `- #${pr.number}: "${pr.title}" by @${pr.author} (merged ${formatDate(pr.mergedAt)})${
                pr.body ? `\n  ${pr.body.substring(0, 300)}` : ""
              }`
          )
          .join("\n")
      : "No pull requests merged in this period.";

  const prompt = `You are a technical writer helping a developer maintain their public dev journal.

Below is the Git activity from the repository "${repoFullName}" for the week of ${startStr} to ${endStr}.

COMMITS (${commits.length} total):
${commitList}

MERGED PULL REQUESTS (${prs.length} total):
${prList}

Write a short, friendly, first-person weekly update (3 to 5 paragraphs) summarizing what was worked on. Follow these rules strictly:
- Write in the developer's voice — direct, personal, and clear. Not corporate or stiff.
- Group related work together and explain the "why" when you can infer it from the commit messages.
- Highlight meaningful progress. Skip trivial changes like "fix typo" or "bump version" unless they're part of a pattern.
- Do NOT use bullet points or numbered lists. Write in full paragraphs only.
- Do NOT invent features or work that isn't reflected in the commits/PRs.
- If there was very little activity, be honest about it. A short entry is fine.
- Output in clean markdown. You may use bold for emphasis but keep it minimal.
- Start directly with the content — no preamble like "Here is your weekly update:".

Keep the tone like a developer writing for other developers in their community — think "ship it" energy, not a press release.`;

  const result = await model.generateContent(prompt);
  const response = await result.response;
  return response.text();
}
