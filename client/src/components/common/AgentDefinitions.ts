export interface ReviewAgentDefinition {
  id: "bug" | "security" | "performance" | "quality";
  name: string;
  shortName: string;
  role: string;
  focusAreas: string[];
  outputFormat: string;
}

export const REVIEW_AGENTS: ReviewAgentDefinition[] = [
  {
    id: "bug",
    name: "Bug Detection Agent",
    shortName: "Bug Agent",
    role: "Identifies runtime defects, null/undefined dereferences, race conditions, off-by-one errors, and broken edge cases in changed hunks.",
    focusAreas: [
      "Nullability & boundary checks",
      "Async error propagation",
      "State mutation & logic regressions",
    ],
    outputFormat: "Line-scoped GitHub review comments with severity",
  },
  {
    id: "security",
    name: "Security Analysis Agent",
    shortName: "Security Agent",
    role: "Audits diffs for injection vectors, hardcoded secrets, broken authentication/authorization checks, and unsafe cryptographic patterns.",
    focusAreas: [
      "SQL, NoSQL & command injection",
      "Credential & API key exposure",
      "AuthZ & timing-safe comparisons",
    ],
    outputFormat: "High-priority security findings & remediation notes",
  },
  {
    id: "performance",
    name: "Performance Analysis Agent",
    shortName: "Performance Agent",
    role: "Detects N+1 database queries, unnecessary re-renders, blocking synchronous I/O, and algorithmic complexity regressions.",
    focusAreas: [
      "Query & loop complexity",
      "Memory & allocation hotspots",
      "Unbounded payload or network calls",
    ],
    outputFormat: "Actionable optimization suggestions per file",
  },
  {
    id: "quality",
    name: "Code Quality Agent",
    shortName: "Quality Agent",
    role: "Evaluates readability, modularity, error handling consistency, and maintainability across TypeScript/JavaScript and backend services.",
    focusAreas: [
      "Single-responsibility & clarity",
      "Type safety & dead code",
      "Consistent error & logging patterns",
    ],
    outputFormat: "Constructive refactoring recommendations",
  },
];
