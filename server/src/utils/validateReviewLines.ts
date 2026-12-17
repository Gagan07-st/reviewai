
import type { CodeReviewResult } from "../schemas/reviewSchema.js";

interface ValidateReviewLinesInput {
  review: CodeReviewResult;
  patch: string;
}

export const validateReviewLines = ({
  review,
  patch,
}: ValidateReviewLinesInput): CodeReviewResult => {
  const validLines = new Set<number>();

  let currentNewLine = 0;

  for (const line of patch.split("\n")) {
    if (line.startsWith("@@")) {
      const match = line.match(/\+(\d+)/);

      if (match) {
        currentNewLine = Number(match[1]);
      }

      continue;
    }

    if (
      line.startsWith("+") &&
      !line.startsWith("+++")
    ) {
      validLines.add(currentNewLine);
      currentNewLine++;
    } else if (
      line.startsWith(" ") &&
      !line.startsWith("\\")
    ) {
      currentNewLine++;
    }
  }

  return {
    ...review,
    findings: review.findings.map((finding) => ({
      ...finding,
      lineNumber:
        finding.lineNumber !== null &&
        validLines.has(finding.lineNumber)
          ? finding.lineNumber
          : null,
    })),
  };
};
