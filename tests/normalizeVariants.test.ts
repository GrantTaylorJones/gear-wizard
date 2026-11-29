import { describe, expect, it } from "vitest";
import { HttpError, normalizeVariants } from "@/lib/http";

describe("normalizeVariants", () => {
  it("returns undefined when the field is not provided", () => {
    expect(normalizeVariants(undefined)).toBeUndefined();
    expect(normalizeVariants("Sawyer")).toBeUndefined();
  });

  it("trims, drops empties, and dedupes case-insensitively", () => {
    expect(
      normalizeVariants(["  Sawyer Squeeze ", "", "   ", "sawyer squeeze", "BeFree"]),
    ).toEqual(["Sawyer Squeeze", "BeFree"]);
  });

  it("rejects non-string entries", () => {
    expect(() => normalizeVariants(["ok", 42])).toThrow(HttpError);
  });

  it("rejects entries longer than 60 characters", () => {
    expect(() => normalizeVariants(["x".repeat(61)])).toThrow(HttpError);
    expect(normalizeVariants(["x".repeat(60)])).toHaveLength(1);
  });
});
