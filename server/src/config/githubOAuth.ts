
import { OAuthApp } from "@octokit/oauth-app";
import dotenv from "dotenv";

dotenv.config();

const clientId = process.env.GITHUB_CLIENT_ID;
const clientSecret = process.env.GITHUB_CLIENT_SECRET;

if (!clientId || !clientSecret) {
  throw new Error("GitHub OAuth credentials are missing");
}

const githubOAuth = new OAuthApp({
  clientType: "github-app",
  clientId,
  clientSecret,
});

export default githubOAuth;
