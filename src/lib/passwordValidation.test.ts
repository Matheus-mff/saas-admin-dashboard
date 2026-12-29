import { describe, it, expect } from "vitest";

import { newPasswordSchema } from "@/lib/passwordValidation";

describe("Password validation", () => {
  it("rejects passwords shorter than 8 characters", () => {
    const result = newPasswordSchema.safeParse("1234567");

    expect(result.success).toBe(false);
  });

  it("accepts passwords with 8 characters", () => {
    const result = newPasswordSchema.safeParse("12345678");

    expect(result.success).toBe(true);
  });

  it("accepts passwords with 72 bytes", () => {
    const result = newPasswordSchema.safeParse("a".repeat(72));

    expect(result.success).toBe(true);
  });

  it("rejects passwords exceeding 72 bytes", () => {
    const result = newPasswordSchema.safeParse("a".repeat(73));

    expect(result.success).toBe(false);
  });

  it("rejects passwords exceeding 72 bytes with multibyte characters", () => {
    const result = newPasswordSchema.safeParse("é".repeat(37));

    expect(result.success).toBe(false);
  });
});
