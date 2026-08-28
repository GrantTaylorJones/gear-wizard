// Small helpers to keep API route handlers focused on business logic instead
// of boilerplate. Every handler needs the same shape:
//   1. resolve the current user (or 401)
//   2. do the work
//   3. map known errors to HTTP status codes
//   4. map anything unexpected to 500
//
// `withUser` handles 1 and 4. `httpError` centralizes the known error mapping.
import { NextResponse } from "next/server";
import { getUserId, UnauthorizedError } from "@/lib/auth";

/**
 * Runs `handler` with the current user id. Any `UnauthorizedError` becomes a
 * 401; anything else unhandled becomes a 500 (and is logged). Handlers can
 * still throw `HttpError` for other status codes.
 */
export async function withUser(
  handler: (userId: string) => Promise<Response>,
): Promise<Response> {
  try {
    const userId = await getUserId();
    return await handler(userId);
  } catch (err) {
    return errorToResponse(err);
  }
}

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

/** Parse a positional route param like "42" into a number, or throw 400. */
export function parseId(raw: string): number {
  const n = Number.parseInt(raw, 10);
  if (!Number.isFinite(n) || n <= 0) {
    throw new HttpError(400, "invalid id");
  }
  return n;
}

/**
 * Normalize a user-supplied array of variant names. Guarantees:
 *   - every entry is a trimmed, non-empty string ≤ MAX_VARIANT_LENGTH chars
 *   - case-insensitive dedup, preserving the first occurrence's casing
 *   - non-array input (including undefined) → returns `undefined` so callers
 *     can distinguish "not provided" from "provided as empty"
 *
 * Throws HttpError(400) if any entry is non-string or exceeds the length cap
 * — silently dropping those would hide bugs on the client side.
 */
const MAX_VARIANT_LENGTH = 60;
export function normalizeVariants(input: unknown): string[] | undefined {
  if (!Array.isArray(input)) return undefined;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of input) {
    if (typeof raw !== "string") {
      throw new HttpError(400, "variants must all be strings");
    }
    const trimmed = raw.trim();
    if (trimmed.length === 0) continue; // silently skip whitespace-only entries
    if (trimmed.length > MAX_VARIANT_LENGTH) {
      throw new HttpError(
        400,
        `variant "${trimmed.slice(0, 20)}…" exceeds ${MAX_VARIANT_LENGTH} chars`,
      );
    }
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue; // case-insensitive dedup
    seen.add(key);
    out.push(trimmed);
  }
  return out;
}

function errorToResponse(err: unknown): Response {
  if (err instanceof UnauthorizedError) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
  if (err instanceof HttpError) {
    return NextResponse.json({ error: err.message }, { status: err.status });
  }
  // Prisma "record not found" — surface as 404 rather than 500.
  if (isPrismaKnownError(err) && err.code === "P2025") {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  // Prisma unique violation — surface as 409.
  if (isPrismaKnownError(err) && err.code === "P2002") {
    return NextResponse.json({ error: "conflict" }, { status: 409 });
  }
  console.error(err);
  return NextResponse.json({ error: "internal error" }, { status: 500 });
}

function isPrismaKnownError(err: unknown): err is { code: string } {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    typeof (err as { code: unknown }).code === "string"
  );
}
