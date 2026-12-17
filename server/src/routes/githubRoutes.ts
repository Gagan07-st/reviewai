
import express, { Request, Response, NextFunction } from "express";

import {
  getRepositories,
  getPullRequests,
  getPullRequestFiles,
} from "../services/githubServices.js";

import validateRequest from "../middleware/validateRequest.js";

import {
  repositoriesSchema,
  pullRequestsSchema,
  pullRequestFilesSchema,
} from "../schemas/githubSchema.js";

const router = express.Router();

// GET: Fetch repositories
router.get(
  "/repos",
  validateRequest(repositoriesSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const installationId = Number(req.query.installationId);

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
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const installationId = Number(req.query.installationId);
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
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const installationId = Number(req.query.installationId);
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
