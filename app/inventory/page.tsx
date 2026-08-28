// /inventory — full gear catalogue with add / edit / delete / tag controls.
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";
import { AddGearForm } from "@/app/_components/AddGearForm";
import { GearRow } from "@/app/_components/GearRow";
import { totalWeight } from "@/lib/format";

export default async function InventoryPage() {
  const userId = await getUserId();
  const [gear, activities] = await Promise.all([
    prisma.gear.findMany({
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
    }),
    prisma.activity.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <div className="stack-lg">
      <div>
        <Link href="/" className="text-sm">
          ← Back to activities
        </Link>
      </div>

      <header className="row-between">
        <h1 className="section-title">Inventory</h1>
        <span className="muted text-sm">
          {gear.length} {gear.length === 1 ? "item" : "items"} · total{" "}
          {totalWeight(gear)}
        </span>
      </header>

      <AddGearForm allActivities={activities} />

      {gear.length === 0 ? (
        <p className="muted">
          No gear yet. Add your first item above.
        </p>
      ) : (
        <div className="stack">
          {gear.map((g) => (
            <GearRow key={g.id} gear={g} allActivities={activities} />
          ))}
        </div>
      )}
    </div>
  );
}