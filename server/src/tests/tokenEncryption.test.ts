
import { describe, it, expect, beforeAll } from "vitest";
import { encryptToken, decryptToken } from "../utils/tokenEncryption.js";

describe("Token Encryption", () => {
  beforeAll(() => {
    process.env.TOKEN_ENCRYPTION_KEY =
      "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
  });

  it("should encrypt and decrypt a token correctly", () => {
    const originalToken = "test-github-access-token";

    const encrypted = encryptToken(originalToken);
    const decrypted = decryptToken(encrypted);

    expect(encrypted).not.toBe(originalToken);
    expect(decrypted).toBe(originalToken);
  });

  it("should generate different ciphertext for the same token", () => {
    const token = "test-github-access-token";

    const encrypted1 = encryptToken(token);
    const encrypted2 = encryptToken(token);

    expect(encrypted1).not.toBe(encrypted2);
  });

  it("should reject invalid encrypted data", () => {
    expect(() => decryptToken("invalid-data")).toThrow();
  });

  it("should reject tampered encrypted data", () => {
    const encrypted = encryptToken("test-token");
    const parts = encrypted.split(":");

    parts[2] = "00".repeat(16);

    expect(() => decryptToken(parts.join(":"))).toThrow();
  });
});
