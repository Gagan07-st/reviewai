
import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
} from "vitest";

import request from "supertest";

vi.mock("../webhooks/githubWebhook.js", () => ({
  default: {
    verifyAndReceive: vi.fn(),
  },
}));

import app from "../app.js";
import webhooks from "../webhooks/githubWebhook.js";

describe("GitHub Webhook Routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should reject requests with missing GitHub headers", async () => {
    const response = await request(app)
      .post("/api/webhooks/github")
      .set("Content-Type", "application/json")
      .send({ action: "opened" });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);

    expect(webhooks.verifyAndReceive).not.toHaveBeenCalled();
  });

  it("should reject invalid webhook signature", async () => {
    vi.mocked(webhooks.verifyAndReceive).mockRejectedValueOnce(
      new Error("Invalid signature")
    );

    const response = await request(app)
      .post("/api/webhooks/github")
      .set("Content-Type", "application/json")
      .set("x-hub-signature-256", "sha256=invalid")
      .set("x-github-event", "pull_request")
      .set("x-github-delivery", "test-delivery-123")
      .send({ action: "opened" });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);

    expect(response.body.message).toBe(
      "Webhook verification or processing failed"
    );

    expect(webhooks.verifyAndReceive).toHaveBeenCalledOnce();
  });
it("should accept a successfully verified webhook", async () => {
  vi.mocked(webhooks.verifyAndReceive).mockResolvedValueOnce(
    undefined
  );

  const response = await request(app)
    .post("/api/webhooks/github")
    .set("Content-Type", "application/json")
    .set("x-hub-signature-256", "sha256=valid")
    .set("x-github-event", "pull_request")
    .set("x-github-delivery", "test-delivery-456")
    .send({ action: "opened" });

  expect(response.status).toBe(200);
  expect(response.body.success).toBe(true);
  expect(response.body.message).toBe(
    "Webhook received successfully"
  );

  expect(webhooks.verifyAndReceive).toHaveBeenCalledOnce();
});

it("should handle unsupported GitHub webhook events", async () => {
  vi.mocked(webhooks.verifyAndReceive).mockRejectedValueOnce(
    new Error("Unsupported event")
  );

  const response = await request(app)
    .post("/api/webhooks/github")
    .set("Content-Type", "application/json")
    .set("x-hub-signature-256", "sha256=valid")
    .set("x-github-event", "unsupported_event")
    .set("x-github-delivery", "test-delivery-789")
    .send({ action: "created" });

  expect(response.status).toBe(401);
  expect(response.body.success).toBe(false);
  expect(response.body.message).toBe(
    "Webhook verification or processing failed"
  );
});

it("should reject an invalid webhook body", async () => {
  const response = await request(app)
    .post("/api/webhooks/github")
    .set("Content-Type", "text/plain")
    .set("x-hub-signature-256", "sha256=valid")
    .set("x-github-event", "pull_request")
    .set("x-github-delivery", "test-delivery-999")
    .send("invalid body");

  expect(response.status).toBe(400);
  expect(response.body.success).toBe(false);
  expect(response.body.message).toBe("Invalid webhook body");

  expect(webhooks.verifyAndReceive).not.toHaveBeenCalled();
});

it("should pass correct payload and headers to webhook processor", async () => {
  vi.mocked(webhooks.verifyAndReceive).mockResolvedValueOnce(
    undefined
  );

  const payload = { action: "opened" };

  await request(app)
    .post("/api/webhooks/github")
    .set("Content-Type", "application/json")
    .set("x-hub-signature-256", "sha256=valid")
    .set("x-github-event", "pull_request")
    .set("x-github-delivery", "delivery-123")
    .send(payload);

  expect(webhooks.verifyAndReceive).toHaveBeenCalledWith({
    id: "delivery-123",
    name: "pull_request",
    signature: "sha256=valid",
    payload: JSON.stringify(payload),
  });
});

});
