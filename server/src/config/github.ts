import { App } from "@octokit/app";
import { Octokit } from "@octokit/rest";
import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";

dotenv.config();

const privateKeyPath = path.resolve(
  process.cwd(),
  process.env.GITHUB_PRIVATE_KEY_PATH || "github-private-key.pem"
);

const privateKey = fs.readFileSync(privateKeyPath, "utf8");

const githubApp = new App({
  appId: process.env.GITHUB_APP_ID!,
  privateKey,
  Octokit,
  webhooks: {
    secret: process.env.GITHUB_WEBHOOK_SECRET!,
  },
});

export default githubApp;