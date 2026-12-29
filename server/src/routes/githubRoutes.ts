
import express, {
  Response,
  NextFunction,
} from "express";

import {
  getRepositories,
  getPullRequests,
  getPullRequestFiles,
} from "../services/githubServices.js";

import validateRequest from "../middleware/validateRequest.js";
import { authMiddleware, AuthRequest } from "../middleware/authMiddleware.js";
import User from "../models/User.js";

import {
  repositoriesSchema,
  pullRequestsSchema,
  pullRequestFilesSchema,
} from "../schemas/githubSchema.js";

const router = express.Router();

// Authenticate every GitHub API request
router.use(authMiddleware);

// Verify that the installation belongs to the logged-in user
const verifyInstallationOwnership = async (
  req: AuthRequest,
  installationId: number,
  res: Response
): Promise<boolean> => {
  const githubId = Number(req.userId);

  if (
    !Number.isSafeInteger(githubId) ||
    githubId <= 0 ||
    !Number.isSafeInteger(installationId) ||
    installationId <= 0
  ) {
    res.status(400).json({
      success: false,
      message: "Invalid user or installation ID",
    });

    return false;
  }

  const userOwnsInstallation = await User.exists({
    githubId,
    installationIds: installationId,
  });

  if (!userOwnsInstallation) {
    res.status(403).json({
      success: false,
      message: "You do not have access to this installation",
    });

    return false;
  }

  return true;
};

// GET: Fetch repositories
router.get(
  "/repos",
  validateRequest(repositoriesSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const installationId = Number(req.query.installationId);

      const authorized = await verifyInstallationOwnership(
        req,
        installationId,
        res
      );

      if (!authorized) return;

      const repositories = await getRepositories(installationId);

      return res.status(200).json({
        success: true,
        repositories,
      });
    } catch (error) {
      next(error);
    }
  }
);

// GET: Fetch open pull requests
router.get(
  "/repos/:owner/:repo/pulls",
  validateRequest(pullRequestsSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const installationId = Number(req.query.installationId);

      const authorized = await verifyInstallationOwnership(
        req,
        installationId,
        res
      );

      if (!authorized) return;

      const owner = String(req.params.owner);
      const repo = String(req.params.repo);

      const pullRequests = await getPullRequests(
        installationId,
        owner,
        repo
      );

      return res.status(200).json({
        success: true,
        pullRequests,
      });
    } catch (error) {
      next(error);
    }
  }
);

// GET: Fetch changed files
router.get(
  "/repos/:owner/:repo/pulls/:number/files",
  validateRequest(pullRequestFilesSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const installationId = Number(req.query.installationId);

      const authorized = await verifyInstallationOwnership(
        req,
        installationId,
        res
      );

      if (!authorized) return;

      const pullNumber = Number(req.params.number);
      const owner = String(req.params.owner);
      const repo = String(req.params.repo);

      const files = await getPullRequestFiles(
        installationId,
        owner,
        repo,
        pullNumber
      );

      return res.status(200).json({
        success: true,
        files,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
