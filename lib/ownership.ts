// Ownership checks for ids that arrive in request bodies.
//
// Checking that the user owns the row being edited is not enough: any
// *related* ids the client sends (e.g. activityIds on a gear item) must also
// be filtered to rows the user owns, or one user could attach their data to
// another user's records.
import { prisma } from "@/lib/prisma";

/**
 * Parse an unknown `activityIds` body field and return only the ids that
 * belong to `userId`. Returns `undefined` when the field isn't an array, so
 * callers can distinguish "not provided" from "provided as empty".
 * Ids the user doesn't own are silently dropped (same behavior as
 * POST /api/activities/[id]/gear).
 */
export async function ownedActivityIds(
  userId: string,
  input: unknown,
): Promise<number[] | undefined> {
  if (!Array.isArray(input)) return undefined;
  const ids = input.filter(
    (v): v is number => typeof v === "number" && Number.isInteger(v),
  );
  if (ids.length === 0) return [];
  const owned = await prisma.activity.findMany({
    where: { userId, id: { in: ids } },
    select: { id: true },
  });
  return owned.map((a) => a.id);
}
