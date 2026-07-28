// GET  /api/activities        → list all activities for the current user
// POST /api/activities          → create a new activity ({ name })
//
// Every query filters on userId first — that's what keeps users' catalogues
// isolated. This is not just a UX thing; it's the security boundary.
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId, UnauthorizedError } from "@/lib/auth";

export async function GET() {
  try {
    const userId = await getUserId();
    const activities = await prisma.activity.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    });
    return NextResponse.json(activities);
  } catch (err) {
    return errorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const userId = await getUserId();
    const body = (await request.json()) as { name?: unknown };
    if (typeof body.name !== "string" || body.name.trim().length === 0) {
      return NextResponse.json(
        { error: "name is required" },
        { status: 400 },
      );
    }
    const activity = await prisma.activity.create({
      data: { userId, name: body.name.trim() },
      select: { id: true, name: true },
    });
    return NextResponse.json(activity, { status: 201 });
  } catch (err) {
    // Prisma unique-violation on (userId, name) → 409 Conflict.
    if (
      err &&
      typeof err === "object" &&
      "code" in err &&
      (err as { code: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "activity with that name already exists" },
        { status: 409 },
      );
    }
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