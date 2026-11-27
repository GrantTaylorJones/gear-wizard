// PATCH  /api/gear/[id]   → partial update of a gear item.
//     body: { name?, brand?, weightG?, quantity?, notes?, retiredAt?, activityIds?, variants? }
//     If `activityIds` is present, it *replaces* the full set of tags.
//     If `variants` is present, it *replaces* the full variant list.
// DELETE /api/gear/[id]   → hard delete a gear item.
//
// In Next 15 the `params` prop is a Promise, hence the `await` below.
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withUser, parseId, HttpError, normalizeVariants } from "@/lib/http";
import { ownedActivityIds } from "@/lib/ownership";

type RouteContext = { params: Promise<{ id: string }> };

type PatchBody = {
  name?: unknown;
  brand?: unknown;
  weightG?: unknown;
  quantity?: unknown;
  notes?: unknown;
  retiredAt?: unknown;
  activityIds?: unknown;
  variants?: unknown;
};

export async function PATCH(request: Request, ctx: RouteContext) {
  return withUser(async (userId) => {
    const { id: rawId } = await ctx.params;
    const id = parseId(rawId);
    const body = (await request.json()) as PatchBody;

    // Confirm ownership before touching anything. Prisma's update-by-id would
    // succeed for another user's row if we forgot this check.
    const existing = await prisma.gear.findFirst({
      where: { id, userId },
      select: { id: true },
    });
    if (!existing) throw new HttpError(404, "not found");

    const data: Prisma.GearUpdateInput = {};
    if (typeof body.name === "string" && body.name.trim().length > 0) {
      data.name = body.name.trim();
    }
    if (typeof body.brand === "string") data.brand = body.brand || null;
    if (typeof body.weightG === "number" || body.weightG === null) {
      data.weightG = body.weightG as number | null;
    }
    if (typeof body.quantity === "number" && body.quantity >= 1) {
      data.quantity = body.quantity;
    }
    if (typeof body.notes === "string") data.notes = body.notes || null;
    if (body.retiredAt === null) data.retiredAt = null;
    else if (typeof body.retiredAt === "string") {
      data.retiredAt = new Date(body.retiredAt);
    }
    // Only accept activities this user owns — never trust ids from the body.
    const ids = await ownedActivityIds(userId, body.activityIds);
    if (ids !== undefined) {
      // `set` replaces the entire relation, which is the "edit the tags"
      // semantic the UI wants.
      data.activities = { set: ids.map((activityId) => ({ id: activityId })) };
    }
    // Variants: same replace-all semantic. `normalizeVariants` returns
    // undefined when the field isn't in the body at all, so we only touch
    // the column when the client is explicitly setting it.
    const normalizedVariants = normalizeVariants(body.variants);
    if (normalizedVariants !== undefined) {
      data.variants = { set: normalizedVariants };
    }

    const updated = await prisma.gear.update({
      where: { id },
      data,
      select: gearSelect,
    });
    return NextResponse.json(updated);
  });
}

export async function DELETE(_request: Request, ctx: RouteContext) {
  return withUser(async (userId) => {
    const { id: rawId } = await ctx.params;
    const id = parseId(rawId);

    // `deleteMany` with a userId filter is safer than `delete` — if the id
    // belongs to another user, count is 0 and we return 404 instead of
    // deleting the wrong row.
    const result = await prisma.gear.deleteMany({ where: { id, userId } });
    if (result.count === 0) throw new HttpError(404, "not found");
    return new NextResponse(null, { status: 204 });
  });
}

const gearSelect = {
  id: true,
  name: true,
  brand: true,
  weightG: true,
  quantity: true,
  notes: true,
  retiredAt: true,
  variants: true,
  activities: { select: { id: true, name: true } },
} as const;