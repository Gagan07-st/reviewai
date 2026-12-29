import type { CodeReviewResult } from "../schemas/reviewSchema.js";
import { deduplicateFindings } from "../utils/deduplicateFindings.js";
import {
  Annotation,
  StateGraph,
  START,
  END,
} from "@langchain/langgraph";
import logger from "../config/logger.js";
import { runBugAgent } from "./bugAgent.js";
import { runSecurityAgent } from "./securityAgent.js";
import { runPerformanceAgent } from "./performanceAgent.js";
import { runQualityAgent } from "./qualityAgent.js";

interface MultiAgentReviewInput {
  filename: string;
  patch: string;
}

const ReviewState = Annotation.Root({
  filename: Annotation<string>(),
  patch: Annotation<string>(),

  bugReview: Annotation<CodeReviewResult | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),

  securityReview: Annotation<CodeReviewResult | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),

  performanceReview: Annotation<CodeReviewResult | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),

  qualityReview: Annotation<CodeReviewResult | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),

  finalReview: Annotation<CodeReviewResult | null>({
    reducer: (_, update) => update,
    default: () => null,
  }),
});

const workflow = new StateGraph(ReviewState)
  .addNode("bugAgent", async (state) => {
    const result = await runBugAgent({
      filename: state.filename,
      patch: state.patch,
    });

    return { bugReview: result };
  })
  .addNode("securityAgent", async (state) => {
    const result = await runSecurityAgent({
      filename: state.filename,
      patch: state.patch,
    });

    return { securityReview: result };
  })
  .addNode("performanceAgent", async (state) => {
    const result = await runPerformanceAgent({
      filename: state.filename,
      patch: state.patch,
    });

    return { performanceReview: result };
  })
  .addNode("qualityAgent", async (state) => {
    const result = await runQualityAgent({
      filename: state.filename,
      patch: state.patch,
    });

    return { qualityReview: result };
  })
  .addNode("aggregate", (state) => {
    const allFindings = [
      ...(state.bugReview?.findings ?? []),
      ...(state.securityReview?.findings ?? []),
      ...(state.performanceReview?.findings ?? []),
      ...(state.qualityReview?.findings ?? []),
    ];

    const combinedReview: CodeReviewResult = {
      summary:
        allFindings.length === 0
          ? "No meaningful issues were identified."
          : `The specialized agents identified ${allFindings.length} potential issue(s) before deduplication.`,
      findings: allFindings,
    };

    const finalReview = deduplicateFindings(combinedReview);

    return {
      finalReview,
    };
  })
  .addEdge(START, "bugAgent")
  .addEdge(START, "securityAgent")
  .addEdge(START, "performanceAgent")
  .addEdge(START, "qualityAgent")
  .addEdge(
    [
      "bugAgent",
      "securityAgent",
      "performanceAgent",
      "qualityAgent",
    ],
    "aggregate"
  )
  .addEdge("aggregate", END);

const compiledReviewGraph = workflow.compile();

export const runMultiAgentReview = async ({
  filename,
  patch,
}: MultiAgentReviewInput): Promise<CodeReviewResult> => {
  try {
    const result = await compiledReviewGraph.invoke({
      filename,
      patch,
    });

    if (!result.finalReview) {
      throw new Error(
        "Multi-agent review did not produce a result"
      );
    }

    return result.finalReview;
  } catch (error) {
    logger.error(
      {
        filename,
        error:
          error instanceof Error
            ? error.message
            : String(error),
      },
      "Multi-agent review failed"
    );

    throw new Error(
      "AI code review failed. Please retry the review."
    );
  }
};