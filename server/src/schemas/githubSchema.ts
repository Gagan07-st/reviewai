
import { z } from "zod";

const commonParams = z.object({
  owner: z.string().min(1, "Owner is required"),
  repo: z.string().min(1, "Repository name is required"),
});

const commonQuery = z.object({
  installationId: z.coerce
    .number()
    .int()
    .positive("Valid installationId is required"),
});

const emptyBody = z.object({}).passthrough();

export const repositoriesSchema = z.object({
  params: z.object({}),
  query: commonQuery,
  body: emptyBody,
});

export const pullRequestsSchema = z.object({
  params: commonParams,
  query: commonQuery,
  body: emptyBody,
});

export const pullRequestFilesSchema = z.object({
  params: commonParams.extend({
    number: z.coerce
      .number()
      .int()
      .positive("Pull request number must be positive"),
  }),
  query: commonQuery,
  body: emptyBody,
});
