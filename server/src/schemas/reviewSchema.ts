
import { z } from "zod";

export const ReviewFindingSchema = z.object({
  title: z.string(),

  severity: z.enum([
    "critical",
    "high",
    "medium",
    "low",
  ]),

  category: z.enum([
    "bug",
    "security",
    "performance",
    "quality",
  ]),

  description: z.string(),

  suggestion: z.string(),

lineNumber: z.number().int().nullable(),
});

export const CodeReviewSchema = z.object({
  summary: z.string(),

  findings: z.array(ReviewFindingSchema),
});

export type CodeReviewResult = z.infer<
  typeof CodeReviewSchema
>;
