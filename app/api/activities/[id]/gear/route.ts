// POST /api/activities/[id]/gear
// body: { gearIds: number[] }
// Connects (tags) the given gear items with this activity. No-op for items
// already tagged. Only tags gear owned by the same user; unknown ids are
// silently skipped — the userId filter in the pre-check guarantees that.
//
// Uses Prisma's `connect` on the many-to-many join, which is additive: it
// adds new join rows without disturbing tags on other activities.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withUser, parseId, HttpError } from "@/lib/http";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: RouteContext) {
  return withUser(async (userId) => {
    const { id: rawId } = await ctx.params;
    const activityId = parseId(rawId);
    const body = (await request.json()) as { gearIds?: unknown };
    const rawIds = Array.isArray(body.gearIds) ? body.gearIds : [];
    const gearIds = rawIds.filter((v): v is number => typeof v === "number");
    if (gearIds.length === 0) {
      return NextResponse.json({ tagged: 0 });
    }

    // Confirm the activity belongs to this user before doing anything.
    const activity = await prisma.activity.findFirst({
      where: { id: activityId, userId },
      select: { id: true },
    });
    if (!activity) throw new HttpError(404, "not found");

    // Restrict the connect list to gear this user actually owns. Anything
    // else silently drops out — no 500s from spoofed ids.
    const ownedGear = await prisma.gear.findMany({
      where: { userId, id: { in: gearIds } },
      select: { id: true },
    });
    const ownedIds = ownedGear.map((g) => g.id);
    if (ownedIds.length === 0) {
      return NextResponse.json({ tagged: 0 });
    }

    await prisma.activity.update({
      where: { id: activityId },
      data: { gear: { connect: ownedIds.map((id) => ({ id })) } },
    });
    return NextResponse.json({ tagged: ownedIds.length });
  });
}