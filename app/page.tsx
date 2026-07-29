// Landing page: two big navigation cards + a small summary of what's in the
// user's catalogue. Server component — one Prisma call, streams HTML.
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

export default async function HomePage() {
  const userId = await getUserId();
  const [gearCount, activityCount] = await Promise.all([
    prisma.gear.count({ where: { userId, retiredAt: null } }),
    prisma.activity.count({ where: { userId } }),
  ]);

  return (
    <div className="stack-lg">
      <header>
        <h1 className="hero-title">Gear Wizard</h1>
        <p className="hero-sub">
          Catalogue your gear once, tag it by activity, and get a packing list
          on demand.
        </p>
      </header>

      <div className="grid-2">
        <Link href="/activities" className="card card-hoverable stack">
          <h2 className="card-title">Activities →</h2>
          <p className="card-muted">
            {activityCount === 0
              ? "Add your first activity."
              : `${activityCount} ${activityCount === 1 ? "activity" : "activities"} — tap one to see the gear you'll need.`}
          </p>
        </Link>

        <Link href="/inventory" className="card card-hoverable stack">
          <h2 className="card-title">Inventory →</h2>
          <p className="card-muted">
            {gearCount === 0
              ? "Add your first piece of gear."
              : `${gearCount} ${gearCount === 1 ? "item" : "items"} in your catalogue.`}
          </p>
        </Link>
      </div>
    </div>
  );
}