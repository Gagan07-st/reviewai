
import { describe, it, expect, vi, afterEach } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import app from "../app.js";

describe("Health API", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should return 200 when database is connected", async () => {
    vi.spyOn(mongoose.connection, "readyState", "get")
      .mockReturnValue(1);

    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body.status).toBe("healthy");
    expect(response.body.services.database).toBe("connected");
  });

  it("should return 503 when database is disconnected", async () => {
    vi.spyOn(mongoose.connection, "readyState", "get")
      .mockReturnValue(0);

    const response = await request(app).get("/health");

    expect(response.status).toBe(503);
    expect(response.body.status).toBe("unhealthy");
    expect(response.body.services.database).toBe("disconnected");
  });
});
