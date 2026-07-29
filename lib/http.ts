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