// /activities/[id] — activity name (renamable) + delete + list of gear tagged
// with this activity. This is the "packing list for a single activity" view.
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { GearCard } from "@/app/_components/GearCard";
import { RenameActivity } from "@/app/_components/RenameActivity";
import { ConfirmDeleteButton } from "@/app/_components/ConfirmDeleteButton";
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
  const activity = await prisma.activity.findFirst({
    where: { id, userId },
    select: {
      id: true,
      name: true,
      gear: {
        where: { retiredAt: null },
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
      },
    },
  });
  if (!activity) notFound();

  return (
    <div className="stack-lg">
      <div>
        <Link href="/activities" className="text-sm">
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
            onSuccessHref="/activities"
          />
        </div>
      </header>

      <p className="muted text-sm" style={{ margin: 0 }}>
        {activity.gear.length}{" "}
        {activity.gear.length === 1 ? "item" : "items"} · total{" "}
        {totalWeight(activity.gear)}
      </p>

      {activity.gear.length === 0 ? (
        <p className="muted">
          No gear tagged with this activity yet. Add or edit items on the{" "}
          <Link href="/inventory">Inventory</Link> page.
        </p>
      ) : (
        <div className="stack">
          {activity.gear.map((g) => (
            <div key={g.id} className="card">
              <GearCard gear={g} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}