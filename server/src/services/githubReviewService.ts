
import { getInstallationClient } from "./githubServices.js";
import { validateReviewLines } from "../utils/validateReviewLines.js";
import type { CodeReviewResult } from "../schemas/reviewSchema.js";

interface ReviewFile {
  filename: string;
  patch: string;
  review: CodeReviewResult;
}

interface PostReviewParams {
  installationId: number;
  owner: string;
  repo: string;
  pullNumber: number;
  commitId: string;
  files: ReviewFile[];
}

export const postGitHubReview = async ({
  installationId,
  owner,
  repo,
  pullNumber,
  commitId,
  files,
}: PostReviewParams) => {
  const octokit = await getInstallationClient(installationId);

  const validatedFiles = files.map((file) => ({
    filename: file.filename,
    review: validateReviewLines({
      review: file.review,
      patch: file.patch,
    }),
  }));

  const findings = validatedFiles.flatMap(
    (file) => file.review.findings
  );

  const comments = validatedFiles.flatMap((file) =>
    file.review.findings
      .filter((finding) => finding.lineNumber !== null)
      .map((finding) => ({
        path: file.filename,
        line: finding.lineNumber!,
        side: "RIGHT" as const,
        body: [
          `**${finding.severity.toUpperCase()} — ${finding.category}**`,
          "",
          `**${finding.title}**`,
          "",
          finding.description,
          "",
          `**Suggestion:** ${finding.suggestion}`,
        ].join("\n"),
      }))
  );

  const severityCounts = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  };

  for (const finding of findings) {
    severityCounts[finding.severity]++;
  }

  const summary = [
    "## AI Code Review Summary",
    "",
    `**Files analyzed:** ${files.length}`,
    `**Total findings:** ${findings.length}`,
    "",
    "### Severity Breakdown",
    `- Critical: ${severityCounts.critical}`,
    `- High: ${severityCounts.high}`,
    `- Medium: ${severityCounts.medium}`,
    `- Low: ${severityCounts.low}`,
    "",
    comments.length > 0
      ? `Found ${comments.length} findings with valid inline locations. See the comments below.`
      : "No findings have valid inline comment locations.",
  ].join("\n");

  const response = await octokit.rest.pulls.createReview({
    owner,
    repo,
    pull_number: pullNumber,
    commit_id: commitId,
    event: "COMMENT",
    body: summary,
    comments,
  });

  return {
    posted: true,
    reviewId: response.data.id,
    filesAnalyzed: files.length,
    totalFindings: findings.length,
    commentsPosted: comments.length,
    severityCounts,
  };
};
