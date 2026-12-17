
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../app.js";

describe("Root API", () => {
  it("should return backend running message", async () => {
    const response = await request(app).get("/");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe(
      "AI PR Reviewer Backend is running"
    );
  });
});
