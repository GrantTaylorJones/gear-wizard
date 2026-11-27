// /activities/[id] — activity name (renamable) + delete + gear list.
//
// Two ways to add gear to this activity:
//   1. Primary: pick from your existing inventory (AddExistingGearToActivity).
//   2. Secondary "+ new" link in the header for the rare case where the item
//      isn't in your catalogue yet.
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { GearCard } from "@/app/_components/GearCard";
import { RenameActivity } from "@/app/_components/RenameActivity";
import { ConfirmDeleteButton } from "@/app/_components/ConfirmDeleteButton";
import { AddGearForm } from "@/app/_components/AddGearForm";
import { AddExistingGearToActivity } from "@/app/_components/AddExistingGearToActivity";
import { totalWeight } from "@/lib/format";

export default async function ActivityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = Number.parseInt(rawId, 10);
  if (!Number.isFinite(id)) notFound();

  const userId = await getUserId();
  const [activity, allActivities, untaggedGear] = await Promise.all([
    prisma.activity.findFirst({
      where: { id, userId },
      select: {
        id: true,
        name: true,
        gear: {
          // userId here is defense in depth: even if a foreign gear row were
          // ever linked to this activity, it must not render for this user.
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
            activities: { select: { id: true, name: true } },
          },
        },
      },
    }),
    prisma.activity.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    // "Untagged for THIS activity" — everything the user owns that isn't
    // already in this activity's list. `none` is Prisma's way of saying
    // "the relation contains no rows matching this filter".
    prisma.gear.findMany({
      where: {
        userId,
        retiredAt: null,
        activities: { none: { id } },
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        brand: true,
        weightG: true,
      },
    }),
  ]);
  if (!activity) notFound();

  return (
    <div className="stack-lg">
      <div>
        <Link href="/" className="text-sm">
          ← All activities
        </Link>
      </div>

      <header className="row-between">
        <h1 className="section-title">{activity.name}</h1>
        <div className="row">
          <RenameActivity id={activity.id} initialName={activity.name} />
          <ConfirmDeleteButton
            url={`/api/activities/${activity.id}`}
            label="Delete activity"
            onSuccessHref="/"
          />
        </div>
      </header>

      <p className="muted text-sm" style={{ margin: 0 }}>
        {activity.gear.length}{" "}
        {activity.gear.length === 1 ? "item" : "items"} · total{" "}
        {totalWeight(activity.gear)}
      </p>

      <AddExistingGearToActivity
        activityId={activity.id}
        activityName={activity.name}
        availableGear={untaggedGear}
      />

      <details>
        <summary
          className="text-sm muted"
          style={{ cursor: "pointer", userSelect: "none" }}
        >
          …or add a brand new piece of gear
        </summary>
        <div style={{ marginTop: "var(--space-3)" }}>
          <AddGearForm
            allActivities={allActivities}
            defaultActivityIds={[activity.id]}
            buttonLabel="+ New gear"
          />
        </div>
      </details>

      {activity.gear.length === 0 ? (
        <p className="muted">
          No gear tagged with this activity yet. Add one above.
        </p>
      ) : (
        <div className="stack">
          {activity.gear.map((g) => (
            <div key={g.id} className="card">
              <GearCard gear={g} showActivities={false} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}