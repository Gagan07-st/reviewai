
import { reviewCode } from "../services/codeReviewService.js";

const testReview = async () => {
  const result = await reviewCode({
    filename: "src/utils/average.ts",

    patch: `
@@ -0,0 +1,4 @@
+export function average(values: number[]): number {
+  const total = values.reduce((sum, value) => sum + value, 0);
+  return total / values.length;
+}
`,
  });

  console.log("\n========== AI CODE REVIEW ==========\n");

  console.log(JSON.stringify(result, null, 2));
};

testReview().catch((error) => {
  console.error("Gemini test failed:", error);
  process.exitCode = 1;
});
