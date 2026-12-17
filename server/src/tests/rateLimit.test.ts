
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../app.js";

describe("Rate Limiting", () => {
  it("should reject requests after the rate limit is exceeded", async () => {
    let response;

    for (let i = 0; i < 105; i++) {
      response = await request(app).get("/");
    }

    expect(response?.status).toBe(429);
    expect(response?.body.success).toBe(false);
    expect(response?.body.message).toBe(
      "Too many requests. Please try again later."
    );
  });
});

