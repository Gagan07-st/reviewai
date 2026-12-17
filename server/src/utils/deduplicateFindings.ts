import type { CodeReviewResult } from "../schemas/reviewSchema.js";

const getIssueType = (title: string): string => {
  const text = title.toLowerCase();

  if (
    text.includes("undefined") ||
    text.includes("property access") ||
    text.includes("null")
  ) {
    return "unsafe-access";
  }

  if (
    text.includes("division by zero") ||
    text.includes("divide by zero")
  ) {
    return "division-by-zero";
  }

  return text
    .replace(/[^a-z0-9]/g, "")
    .trim();
};

export const deduplicateFindings = (
  review: CodeReviewResult
): CodeReviewResult => {
  const seen = new Set<string>();

  const findings = review.findings.filter((finding) => {
    const issueType = getIssueType(finding.title);
    const key = `${finding.lineNumber}:${issueType}`;

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });

  return {
    ...review,
    findings,
  };
};