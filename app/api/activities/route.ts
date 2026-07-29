// GET  /api/activities   → list all activities for the current user
// POST /api/activities   → create ({ name })
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withUser, HttpError } from "@/lib/http";

export function GET() {
  return withUser(async (userId) => {
    const activities = await prisma.activity.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    });
    return NextResponse.json(activities);
  });
}

export function POST(request: Request) {
  return withUser(async (userId) => {
    const body = (await request.json()) as { name?: unknown };
    if (typeof body.name !== "string" || body.name.trim().length === 0) {
      throw new HttpError(400, "name is required");
    }
    const activity = await prisma.activity.create({
      data: { userId, name: body.name.trim() },
      select: { id: true, name: true },
    });
    return NextResponse.json(activity, { status: 201 });
  });
}