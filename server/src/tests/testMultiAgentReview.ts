
import { runMultiAgentReview } from "../agents/reviewGraph.js";

const testMultiAgentReview = async () => {
  const result = await runMultiAgentReview({
    filename: "src/utils/user.ts",

    patch: `
@@ -0,0 +1,12 @@
+export function getUser(users: any[], id: number) {
+  const user = users.find((item) => item.id === id);
+  return user.name;
+}
+
+export function calculateTotal(items: number[]) {
+  let total = 0;
+  for (let i = 0; i < items.length; i++) {
+    total += items[i];
+  }
+  return total / items.length;
+}
`,
  });

  console.log("\n========== MULTI-AGENT REVIEW ==========\n");

  console.log(JSON.stringify(result, null, 2));

  console.log("\n========== REVIEW SUMMARY ==========");
  console.log("Total findings:", result.findings.length);

  for (const finding of result.findings) {
    console.log(
      `[${finding.severity.toUpperCase()}]`,
      finding.category,
      "-",
      finding.title
    );
  }
};

testMultiAgentReview().catch((error) => {
  console.error("Multi-agent review failed:", error);
  process.exitCode = 1;
});
