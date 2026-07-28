// Home page — server component that queries Postgres directly via Prisma.
//
// In the App Router, a component with no "use client" directive runs on the
// server for every request. That means we can `await prisma.gear.findMany`
// right in the render function; no fetch, no useEffect, no loading state.
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/auth";

export const dynamic = "force-dynamic"; // don't cache — data is per-user

export default async function HomePage() {
  const userId = await getUserId();
  const gear = await prisma.gear.findMany({
    where: { userId, retiredAt: null },
    orderBy: { name: "asc" },
    include: { activities: { select: { id: true, name: true } } },
  });

  const totalWeightG = gear.reduce(
    (sum, g) => sum + (g.weightG ?? 0) * g.quantity,
    0,
  );

  return (
    <main
      style={{
        fontFamily: "system-ui, sans-serif",
        maxWidth: "48rem",
        margin: "2rem auto",
        padding: "0 1rem",
        lineHeight: 1.5,
      }}
    >
      <h1 style={{ marginBottom: "0.25rem" }}>Gear Wizard</h1>
      <p style={{ color: "#666", marginTop: 0 }}>
        {gear.length} item{gear.length === 1 ? "" : "s"} · total{" "}
        {(totalWeightG / 1000).toFixed(2)} kg
      </p>

      {gear.length === 0 ? (
        <p>
          No gear yet. Run <code>npm run db:seed</code> to load sample data, or
          POST to <code>/api/gear</code>.
        </p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0 }}>
          {gear.map((item) => (
            <li
              key={item.id}
              style={{
                border: "1px solid #e0e0e0",
                borderRadius: "0.5rem",
                padding: "0.75rem 1rem",
                marginBottom: "0.5rem",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  gap: "1rem",
                }}
              >
                <strong>{item.name}</strong>
                <span style={{ color: "#666", fontSize: "0.9em" }}>
                  {item.weightG != null ? `${item.weightG} g` : ""}
                  {item.quantity > 1 ? ` × ${item.quantity}` : ""}
                </span>
              </div>
              {item.brand && (
                <div style={{ color: "#666", fontSize: "0.9em" }}>
                  {item.brand}
                </div>
              )}
              {item.activities.length > 0 && (
                <div style={{ marginTop: "0.5rem" }}>
                  {item.activities.map((a) => (
                    <span
                      key={a.id}
                      style={{
                        display: "inline-block",
                        background: "#f0f4ff",
                        color: "#2337a6",
                        borderRadius: "999px",
                        padding: "0.15rem 0.6rem",
                        fontSize: "0.8em",
                        marginRight: "0.35rem",
                      }}
                    >
                      {a.name}
                    </span>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}