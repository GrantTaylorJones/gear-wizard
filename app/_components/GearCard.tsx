// Pure presentation for a single gear item. Used both by the activity detail
// page (read-only) and the inventory page (wrapped in an editable row).
//
// No "use client" — this renders on the server whenever possible.
import { formatWeight } from "@/lib/format";

export type GearCardItem = {
  id: number;
  name: string;
  brand: string | null;
  weightG: number | null;
  quantity: number;
  notes: string | null;
  activities: { id: number; name: string }[];
};

export function GearCard({ gear }: { gear: GearCardItem }) {
  const perItem = formatWeight(gear.weightG);
  const showTotalLine = gear.quantity > 1 && gear.weightG != null;
  return (
    <div className="stack">
      <div className="row-between">
        <span className="card-title" style={{ margin: 0 }}>
          {gear.name}
          {gear.quantity > 1 ? ` × ${gear.quantity}` : ""}
        </span>
        <span className="muted text-sm">{perItem}</span>
      </div>
      {(gear.brand || showTotalLine) && (
        <div className="row-between text-sm muted">
          <span>{gear.brand ?? ""}</span>
          {showTotalLine && (
            <span>total {formatWeight((gear.weightG ?? 0) * gear.quantity)}</span>
          )}
        </div>
      )}
      {gear.notes && <p className="text-sm muted" style={{ margin: 0 }}>{gear.notes}</p>}
      {gear.activities.length > 0 && (
        <div className="row">
          {gear.activities.map((a) => (
            <span key={a.id} className="chip">
              {a.name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}