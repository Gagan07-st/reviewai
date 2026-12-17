
import { randomUUID } from "crypto";
import mongoose, { Schema, Document } from "mongoose";

export interface IPRReview extends Document {
  repository: string;
  pullNumber: number;
  commitId: string;
  status: "processing" | "completed" | "failed";
  reviewId?: number;

  // Tracks when the current processing attempt started
  processingStartedAt: Date;

  // Identifies the worker that currently owns this review
  claimToken?: string;

  createdAt: Date;
  updatedAt: Date;
}

const PRReviewSchema = new Schema<IPRReview>(
  {
    repository: {
      type: String,
      required: true,
    },
    pullNumber: {
      type: Number,
      required: true,
    },
    commitId: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ["processing", "completed", "failed"],
      default: "processing",
      required: true,
    },
    reviewId: {
      type: Number,
    },
    processingStartedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    claimToken: {
      type: String,
      default: randomUUID,
    },
  },
  {
    timestamps: true,
  }
);

PRReviewSchema.index(
  {
    repository: 1,
    pullNumber: 1,
    commitId: 1,
  },
  {
    unique: true,
  }
);

const PRReview = mongoose.model<IPRReview>(
  "PRReview",
  PRReviewSchema
);

export default PRReview;
