// Cross-user isolation: user A must never be able to read, edit, delete, or
// tag user B's data. Runs against the local Postgres from docker-compose and
// calls the real route handlers; only `getUserId` is mocked.
//
// All rows are created under throwaway test-* user ids and removed afterwards,
// so dev-user's seeded data is untouched.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ currentUser: "" }));
vi.mock("@/lib/auth", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/auth")>();
  return { ...actual, getUserId: async () => auth.currentUser };
});

import { prisma } from "@/lib/prisma";
import { POST as createGear } from "@/app/api/gear/route";
import {
  PATCH as patchGear,
  DELETE as deleteGear,
} from "@/app/api/gear/[id]/route";
import { GET as getActivity } from "@/app/api/activities/[id]/route";
import { POST as tagGear } from "@/app/api/activities/[id]/gear/route";

const RUN = Date.now();
const USER_A = `test-a-${RUN}`;
const USER_B = `test-b-${RUN}`;

let activityA: number;
let activityB: number;
let gearB: number;

function as(user: string) {
  auth.currentUser = user;
}
function json(method: string, body: unknown) {
  return new Request("http://test.local", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}
const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) });

beforeAll(async () => {
  activityA = (await prisma.activity.create({ data: { userId: USER_A, name: "A hiking" } })).id;
  activityB = (await prisma.activity.create({ data: { userId: USER_B, name: "B hiking" } })).id;
  gearB = (
    await prisma.gear.create({
      data: { userId: USER_B, name: "B's stove", activities: { connect: [{ id: activityB }] } },
    })
  ).id;
});

afterAll(async () => {
  await prisma.gear.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
  await prisma.activity.deleteMany({ where: { userId: { in: [USER_A, USER_B] } } });
  await prisma.$disconnect();
});

describe("cross-user isolation", () => {
  it("POST /api/gear drops activity ids owned by another user", async () => {
    as(USER_A);
    const res = await createGear(json("POST", { name: "A's tent", activityIds: [activityA, activityB] }));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.activities.map((a: { id: number }) => a.id)).toEqual([activityA]);
  });

  it("PATCH /api/gear/[id] drops activity ids owned by another user", async () => {
    as(USER_A);
    const gearA = (await prisma.gear.create({ data: { userId: USER_A, name: "A's pad" } })).id;
    const res = await patchGear(json("PATCH", { activityIds: [activityB] }), ctx(gearA));
    expect(res.status).toBe(200);
    expect((await res.json()).activities).toEqual([]);
  });

  it("A's gear never appears on B's activity", async () => {
    as(USER_B);
    const res = await getActivity(new Request("http://test.local"), ctx(activityB));
    const body = await res.json();
    expect(body.gear.map((g: { id: number }) => g.id)).toEqual([gearB]);
  });

  it("A cannot read B's activity", async () => {
    as(USER_A);
    const res = await getActivity(new Request("http://test.local"), ctx(activityB));
    expect(res.status).toBe(404);
  });

  it("A cannot edit B's gear", async () => {
    as(USER_A);
    const res = await patchGear(json("PATCH", { name: "hijacked" }), ctx(gearB));
    expect(res.status).toBe(404);
    const row = await prisma.gear.findUniqueOrThrow({ where: { id: gearB } });
    expect(row.name).toBe("B's stove");
  });

  it("A cannot delete B's gear", async () => {
    as(USER_A);
    const res = await deleteGear(new Request("http://test.local", { method: "DELETE" }), ctx(gearB));
    expect(res.status).toBe(404);
    expect(await prisma.gear.findUnique({ where: { id: gearB } })).not.toBeNull();
  });

  it("A cannot tag B's gear onto A's activity", async () => {
    as(USER_A);
    const res = await tagGear(json("POST", { gearIds: [gearB] }), ctx(activityA));
    expect(await res.json()).toEqual({ tagged: 0 });
  });
});
