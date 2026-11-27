// GET    /api/activities/[id]   → activity + its gear list
// PATCH  /api/activities/[id]   → rename ({ name })
// DELETE /api/activities/[id]   → delete the activity; gear is silently untagged
//                                 (no gear is deleted).
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withUser, parseId, HttpError } from "@/lib/http";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: RouteContext) {
  return withUser(async (userId) => {
    const { id: rawId } = await ctx.params;
    const id = parseId(rawId);

    const activity = await prisma.activity.findFirst({
      where: { id, userId },
      select: {
        id: true,
        name: true,
        gear: {
          // userId: defense in depth against foreign gear linked to this activity.
          where: { userId, retiredAt: null },
          orderBy: { name: "asc" },
          select: {
            id: true,
            name: true,
            brand: true,
            weightG: true,
            quantity: true,
            notes: true,
            variants: true,
            activities: { where: { userId }, select: { id: true, name: true } },
          },
        },
      },
    });
    if (!activity) throw new HttpError(404, "not found");
    return NextResponse.json(activity);
  });
}

export async function PATCH(request: Request, ctx: RouteContext) {
  return withUser(async (userId) => {
    const { id: rawId } = await ctx.params;
    const id = parseId(rawId);
    const body = (await request.json()) as { name?: unknown };
    if (typeof body.name !== "string" || body.name.trim().length === 0) {
      throw new HttpError(400, "name is required");
    }

    // Confirm ownership via a scoped update.
    const result = await prisma.activity.updateMany({
      where: { id, userId },
      data: { name: body.name.trim() },
    });
    if (result.count === 0) throw new HttpError(404, "not found");

    const updated = await prisma.activity.findUnique({
      where: { id },
      select: { id: true, name: true },
    });
    return NextResponse.json(updated);
  });
}

export async function DELETE(_request: Request, ctx: RouteContext) {
  return withUser(async (userId) => {
    const { id: rawId } = await ctx.params;
    const id = parseId(rawId);

    // Two operations in a transaction: untag every gear item, then delete the
    // activity. If either fails, both roll back — the user never sees the
    // relation half-severed.
    //
    // Prisma's implicit many-to-many join is managed automatically: when we
    // update an Activity with `gear: { set: [] }`, it wipes the join rows for
    // this activity without touching the Gear rows themselves.
    await prisma.$transaction(async (tx) => {
      const found = await tx.activity.findFirst({
        where: { id, userId },
        select: { id: true },
      });
      if (!found) throw new HttpError(404, "not found");

      await tx.activity.update({
        where: { id },
        data: { gear: { set: [] } },
      });
      await tx.activity.delete({ where: { id } });
    });
    return new NextResponse(null, { status: 204 });
  });
}