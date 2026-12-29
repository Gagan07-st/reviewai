
import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";

import { authMiddleware } from "../middleware/authMiddleware.js";

const app = express();

app.get("/protected", authMiddleware, (req, res) => {
  res.status(200).json({
    success: true,
    userId: (req as any).userId,
  });
});

describe("Auth Middleware", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = "test-secret";
  });

  it("should reject requests without a token", async () => {
    const response = await request(app).get("/protected");

    expect(response.status).toBe(401);
  });

  it("should reject invalid tokens", async () => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  it("should reject expired tokens", async () => {
    const token = jwt.sign(
      { sub: "user123" },
      process.env.JWT_SECRET!,
      { expiresIn: "-1s" }
    );

    const response = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
  });

  it("should allow valid tokens", async () => {
    const token = jwt.sign(
  { sub: "user123" },
  process.env.JWT_SECRET!,
  {
    expiresIn: "1h",
    issuer: "automated-pr-reviewer",
    audience: "pr-reviewer-client",
  }
);
    const response = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.userId).toBe("user123");
  });
});
