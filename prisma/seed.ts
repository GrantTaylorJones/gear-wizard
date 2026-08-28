// Seed data for local dev. Runs via `npm run db:seed` (and, once wired into
// prisma.config.ts, via `prisma db seed`). Idempotent: safe to re-run.
//
// All rows are owned by DEV_USER_ID so they show up in local sessions.
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const DEV_USER_ID = process.env.DEV_USER_ID ?? "dev-user";

const ACTIVITIES = ["Hiking", "Bikepacking", "Climbing", "Ski Touring"] as const;

type GearSpec = {
  name: string;
  brand?: string;
  weightG?: number;
  quantity?: number;
  notes?: string;
  variants?: readonly string[];
  activities: ReadonlyArray<(typeof ACTIVITIES)[number]>;
};

// Overlap between activities is the whole point — most items span 2-3.
// A couple of items have `variants` populated to show the category → specific-
// option pattern (e.g. "Headlamp" as a category with two real products under it).
const GEAR: GearSpec[] = [
  { name: "Headlamp", brand: "Petzl Actik Core", weightG: 88, variants: ["Petzl Actik Core", "BioLite HeadLamp 425"], activities: ["Hiking", "Bikepacking", "Climbing", "Ski Touring"] },
  { name: "Puffy Jacket", brand: "Patagonia Micro Puff", weightG: 235, activities: ["Hiking", "Bikepacking", "Ski Touring"] },
  { name: "Rain Shell", brand: "Arc'teryx Beta LT", weightG: 350, activities: ["Hiking", "Bikepacking", "Climbing", "Ski Touring"] },
  { name: "Water Purifier", weightG: 85, variants: ["Sawyer Squeeze", "Katadyn BeFree", "Aquamira drops"], activities: ["Hiking", "Bikepacking"] },
  { name: "Climbing Harness", brand: "Black Diamond Momentum", weightG: 340, activities: ["Climbing"] },
  { name: "Belay Device", brand: "Black Diamond ATC-Guide", weightG: 88, activities: ["Climbing"] },
  { name: "Chalk Bag", weightG: 90, activities: ["Climbing"] },
  { name: "Ski Skins", brand: "Pomoca Climb 2.0", weightG: 520, activities: ["Ski Touring"] },
  { name: "Avalanche Beacon", brand: "Mammut Barryvox", weightG: 210, activities: ["Ski Touring"] },
  { name: "Repair Kit", weightG: 180, notes: "Multi-tool, patch kit, chain link", activities: ["Bikepacking"] },
  { name: "Frame Bag", brand: "Revelate Ranger", weightG: 400, activities: ["Bikepacking"] },
];

async function main() {
  console.log(`Seeding for user "${DEV_USER_ID}"…`);

  // Upsert activities so re-running seed doesn't create duplicates.
  const activityRows = await Promise.all(
    ACTIVITIES.map((name) =>
      prisma.activity.upsert({
        where: { userId_name: { userId: DEV_USER_ID, name } },
        update: {},
        create: { userId: DEV_USER_ID, name },
      }),
    ),
  );
  const activityIdByName = new Map(activityRows.map((a) => [a.name, a.id]));
  console.log(`  activities: ${activityRows.length}`);

  // Gear has no natural unique key (name isn't unique — you can own two
  // headlamps), so wipe-and-recreate is the cleanest idempotency strategy.
  // We only wipe rows for DEV_USER_ID so we don't touch anyone else's data.
  await prisma.gear.deleteMany({ where: { userId: DEV_USER_ID } });
  for (const spec of GEAR) {
    await prisma.gear.create({
      data: {
        userId: DEV_USER_ID,
        name: spec.name,
        brand: spec.brand,
        weightG: spec.weightG,
        quantity: spec.quantity ?? 1,
        notes: spec.notes,
        variants: spec.variants ? [...spec.variants] : [],
        activities: {
          connect: spec.activities.map((n) => ({
            id: activityIdByName.get(n)!,
          })),
        },
      },
    });
  }
  console.log(`  gear: ${GEAR.length}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });