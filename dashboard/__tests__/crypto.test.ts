import { encrypt, decrypt } from "../lib/crypto";

const TEST_KEY = "a".repeat(64); // 32-byte hex key for testing

beforeAll(() => {
  process.env.ENCRYPTION_KEY = TEST_KEY;
});

describe("encrypt / decrypt", () => {
  it("roundtrips a short string", () => {
    const plaintext = "EAAGtest-token-12345";
    const ciphertext = encrypt(plaintext);
    expect(ciphertext).not.toBe(plaintext);
    expect(decrypt(ciphertext)).toBe(plaintext);
  });

  it("roundtrips a long token", () => {
    const plaintext = "EAAGxyz".padEnd(400, "abcdef1234567890");
    expect(decrypt(encrypt(plaintext))).toBe(plaintext);
  });

  it("produces different ciphertexts for same plaintext (random IV)", () => {
    const plaintext = "same-token";
    const c1 = encrypt(plaintext);
    const c2 = encrypt(plaintext);
    expect(c1).not.toBe(c2);  // Different IVs
    // Both should decrypt correctly
    expect(decrypt(c1)).toBe(plaintext);
    expect(decrypt(c2)).toBe(plaintext);
  });

  it("throws on invalid ciphertext format", () => {
    expect(() => decrypt("not-valid-format")).toThrow();
  });

  it("throws when ENCRYPTION_KEY is wrong length", () => {
    process.env.ENCRYPTION_KEY = "short";
    expect(() => encrypt("test")).toThrow("64-character hex string");
    process.env.ENCRYPTION_KEY = TEST_KEY; // restore
  });
});
