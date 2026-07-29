// Presentation helpers. Pure functions; safe to import from server or client
// components.

/**
 * Format a mass in grams for display. Under 1000g shows as "820 g"; 1000g and
 * over shows as "1.24 kg". Null/undefined shows as "—" (em dash).
 *
 * When we add a user preference for lb/kg later, this is the one place it
 * needs to change.
 */
export function formatWeight(grams: number | null | undefined): string {
  if (grams == null) return "—";
  if (grams < 1000) return `${grams} g`;
  return `${(grams / 1000).toFixed(2)} kg`;
}

/**
 * Sum an array of gear items into a single display string. Ignores items
 * whose weight isn't known so the total is a lower bound rather than a lie.
 */
export function totalWeight(
  gear: readonly { weightG: number | null; quantity: number }[],
): string {
  const totalG = gear.reduce(
    (sum, g) => sum + (g.weightG ?? 0) * (g.quantity ?? 1),
    0,
  );
  return formatWeight(totalG);
}