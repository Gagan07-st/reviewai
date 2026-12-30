import { App } from "@octokit/app";
import { Octokit } from "@octokit/rest";
import dotenv from "dotenv";
import fs from "node:fs";

dotenv.config();

const privateKeyPath = process.env.GITHUB_PRIVATE_KEY_PATH?.trim();

if (!privateKeyPath) {
  throw new Error("GITHUB_PRIVATE_KEY_PATH is missing");
}

if (!fs.existsSync(privateKeyPath)) {
  throw new Error(`GitHub private key file not found at: ${privateKeyPath}`);
}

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