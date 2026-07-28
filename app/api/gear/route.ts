// GET  /api/gear                          → list all gear for the current user
// GET  /api/gear?activities=1,2,3          → gear that belongs to ANY of those activities
//                                            (the "packing list" query)
// POST /api/gear                           → create a new gear item
//     body: { name, brand?, weightG?, quantity?, notes?, activityIds?: number[] }
//
// Every read/write filters on userId first — the security boundary.
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getUserId, UnauthorizedError } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const userId = await getUserId();
    const url = new URL(request.url);
    const activitiesParam = url.searchParams.get("activities");

    // Parse "1,2,3" → [1, 2, 3]. Silently drop anything non-numeric so a
    // stray comma doesn't 500 the whole list.
    const activityIds = activitiesParam
      ? activitiesParam
          .split(",")
          .map((s) => Number.parseInt(s, 10))
          .filter((n) => Number.isFinite(n))
      : [];

    const where: Prisma.GearWhereInput = {
      userId,
      retiredAt: null, // hide retired gear from list views by default
      ...(activityIds.length > 0
        ? { activities: { some: { id: { in: activityIds } } } }
        : {}),
    };

    const gear = await prisma.gear.findMany({
      where,
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        brand: true,
        weightG: true,
        quantity: true,
        notes: true,
        activities: { select: { id: true, name: true } },
      },
    });
    return NextResponse.json(gear);
  } catch (err) {
    return errorResponse(err);
  }
}

type CreateBody = {
  name?: unknown;
  brand?: unknown;
  weightG?: unknown;
  quantity?: unknown;
  notes?: unknown;
  activityIds?: unknown;
};

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    const body = (await request.json()) as CreateBody;

    if (typeof body.name !== "string" || body.name.trim().length === 0) {
      return NextResponse.json({ error: "name is required" }, { status: 400 });
    }
    const activityIds = Array.isArray(body.activityIds)
      ? body.activityIds.filter((v): v is number => typeof v === "number")
      : [];

    const gear = await prisma.gear.create({
      data: {
        userId,
        name: body.name.trim(),
        brand: typeof body.brand === "string" ? body.brand : undefined,
        weightG: typeof body.weightG === "number" ? body.weightG : undefined,
        quantity: typeof body.quantity === "number" ? body.quantity : 1,
        notes: typeof body.notes === "string" ? body.notes : undefined,
        activities: activityIds.length
          ? { connect: activityIds.map((id) => ({ id })) }
          : undefined,
      },
      select: {
        id: true,
        name: true,
        brand: true,
        weightG: true,
        quantity: true,
        notes: true,
        activities: { select: { id: true, name: true } },
      },
    });
    return NextResponse.json(gear, { status: 201 });
  } catch (err) {
    return errorResponse(err);
  }
}

function errorResponse(err: unknown) {
  if (err instanceof UnauthorizedError) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
  console.error(err);
  return NextResponse.json({ error: "internal error" }, { status: 500 });
}