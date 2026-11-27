// GET  /api/gear                          → list all gear for the current user
// GET  /api/gear?activities=1,2,3          → gear that belongs to ANY of those activities
// POST /api/gear                           → create ({ name, brand?, weightG?, quantity?, notes?, activityIds?, variants? })
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withUser, HttpError, normalizeVariants } from "@/lib/http";
import { ownedActivityIds } from "@/lib/ownership";

const gearSelect = {
  id: true,
  name: true,
  brand: true,
  weightG: true,
  quantity: true,
  notes: true,
  variants: true,
  activities: { select: { id: true, name: true } },
} as const;

export function GET(request: Request) {
  return withUser(async (userId) => {
    const url = new URL(request.url);
    const activitiesParam = url.searchParams.get("activities");
    const activityIds = activitiesParam
      ? activitiesParam
          .split(",")
          .map((s) => Number.parseInt(s, 10))
          .filter((n) => Number.isFinite(n))
      : [];

    const where: Prisma.GearWhereInput = {
      userId,
      retiredAt: null,
      ...(activityIds.length > 0
        ? { activities: { some: { id: { in: activityIds } } } }
        : {}),
    };

    const gear = await prisma.gear.findMany({
      where,
      orderBy: { name: "asc" },
      select: gearSelect,
    });
    return NextResponse.json(gear);
  });
}

type CreateBody = {
  name?: unknown;
  brand?: unknown;
  weightG?: unknown;
  quantity?: unknown;
  notes?: unknown;
  activityIds?: unknown;
  variants?: unknown;
};

export function POST(request: Request) {
  return withUser(async (userId) => {
    const body = (await request.json()) as CreateBody;
    if (typeof body.name !== "string" || body.name.trim().length === 0) {
      throw new HttpError(400, "name is required");
    }
    // Only connect activities this user owns — never trust ids from the body.
    const activityIds = (await ownedActivityIds(userId, body.activityIds)) ?? [];
    const variants = normalizeVariants(body.variants);

    const gear = await prisma.gear.create({
      data: {
        userId,
        name: body.name.trim(),
        brand: typeof body.brand === "string" ? body.brand : undefined,
        weightG: typeof body.weightG === "number" ? body.weightG : undefined,
        quantity: typeof body.quantity === "number" ? body.quantity : 1,
        notes: typeof body.notes === "string" ? body.notes : undefined,
        variants: variants ?? [],
        activities: activityIds.length
          ? { connect: activityIds.map((id) => ({ id })) }
          : undefined,
      },
      select: gearSelect,
    });
    return NextResponse.json(gear, { status: 201 });
  });
}