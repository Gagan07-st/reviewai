import jwt from "jsonwebtoken";
import express, { Request, Response } from "express";
import crypto from "node:crypto";
import { Octokit } from "@octokit/rest";

import githubOAuth from "../config/githubOAuth.js";
import User from "../models/User.js";
import { encryptToken } from "../utils/tokenEncryption.js";

const router = express.Router();

// Start GitHub OAuth login
router.get("/github", (_req: Request, res: Response) => {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const callbackUrl = process.env.GITHUB_CALLBACK_URL;

  if (!clientId || !callbackUrl) {
    return res.status(500).json({
      success: false,
      message: "GitHub OAuth configuration is missing",
    });
  }

  const state = crypto.randomBytes(32).toString("hex");

  res.cookie("github_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 10 * 60 * 1000,
    path: "/",
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl,
    state,
  });

  return res.redirect(
    `https://github.com/login/oauth/authorize?${params.toString()}`
  );
});

// GitHub OAuth callback
router.get(
  "/github/callback",
  async (req: Request, res: Response) => {
    try {
      const { code, state, error } = req.query;
      const savedState = req.cookies?.github_oauth_state;

      res.clearCookie("github_oauth_state", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
      });

      const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");

      // Handle authorization denial
      if (error) {
        return res.redirect(`${clientUrl}/login?error=github_access_denied`);
      }

      // Validate OAuth parameters and state
      if (
        typeof code !== "string" ||
        typeof state !== "string" ||
        typeof savedState !== "string" ||
        Buffer.byteLength(state) !== Buffer.byteLength(savedState) ||
        !crypto.timingSafeEqual(
          Buffer.from(state),
          Buffer.from(savedState)
        )
      ) {
        return res.redirect(`${clientUrl}/login?error=invalid_oauth_state`);
      }

      // Exchange authorization code for GitHub token
      const { authentication } = await githubOAuth.createToken({
        code,
        state,
      });

      // Authenticate with GitHub
      const octokit = new Octokit({
        auth: authentication.token,
      });

      // Fetch GitHub profile
      const { data: githubUser } = await octokit.request(
        "GET /user"
      );

      const githubId = Number(githubUser.id);

      if (
        !Number.isSafeInteger(githubId) ||
        githubId <= 0
      ) {
        throw new Error("Invalid GitHub user ID");
      }

      // Fetch installations accessible to this user
      const installations = await octokit.paginate(
        "GET /user/installations",
        {
          per_page: 100,
        },
        (response) => {
          const data = response.data as
            | Array<{ id: number }>
            | { installations?: Array<{ id: number }> };
          return Array.isArray(data) ? data : (data?.installations ?? []);
        }
      );

      const installationIds = installations
        .filter((installation): installation is { id: number } => Boolean(installation?.id))
        .map((installation) => installation.id);
      // Encrypt token before storing it
      const encryptedToken = encryptToken(authentication.token);

      // Find or create user
      let user = await User.findOne({
        githubId,
      });

      if (!user) {
        user = new User({
          githubId,
          username: githubUser.login,
          accessToken: encryptedToken,
          installationIds,
        });
      } else {
        user.username = githubUser.login;
        user.accessToken = encryptedToken;
        user.installationIds = installationIds;
      }

      await user.save();
      // Generate JWT session
const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  throw new Error("JWT_SECRET is not configured");
}

const accessToken = jwt.sign(
  {},
  jwtSecret,
  {
    subject: String(githubId),
    expiresIn: "1h",
    issuer: "automated-pr-reviewer",
    audience: "pr-reviewer-client",
  }
);

res.cookie("access_token", accessToken, {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  maxAge: 60 * 60 * 1000,
  path: "/",
});

      // Redirect back to the frontend dashboard with installation IDs
      const params = new URLSearchParams({
        auth: "success",
        installationIds: installationIds.join(","),
      });

      return res.redirect(`${clientUrl}/dashboard?${params.toString()}`);
    } catch (error) {
      console.error("GitHub OAuth callback error:", error);
      const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/+$/, "");

      return res.redirect(`${clientUrl}/login?error=github_auth_failed`);
    }
  }
);

export default router;
