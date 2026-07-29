// /activities — list all activities with a gear count, plus an inline add
// form. Click an activity → /activities/[id].
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { AddActivityForm } from "@/app/_components/AddActivityForm";

export default async function ActivitiesPage() {
  const userId = await getUserId();
  const activities = await prisma.activity.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      _count: { select: { gear: true } },
    },
  });

  return (
    <div className="stack-lg">
      <header className="row-between">
        <h1 className="section-title">Activities</h1>
        <span className="muted text-sm">
          {activities.length} total
        </span>
      </header>

      <AddActivityForm />

      {activities.length === 0 ? (
        <p className="muted">
          No activities yet. Add one above to get started.
        </p>
      ) : (
        <div className="stack">
          {activities.map((a) => (
            <Link
              key={a.id}
              href={`/activities/${a.id}`}
              className="card card-hoverable row-between"
            >
              <span className="card-title" style={{ margin: 0 }}>
                {a.name}
              </span>
              <span className="muted text-sm">
                {a._count.gear} {a._count.gear === 1 ? "item" : "items"}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}