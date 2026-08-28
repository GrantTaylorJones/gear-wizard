"use client";
// A single gear item on the inventory page. Default view: card + Edit/Delete
// buttons. Click Edit → replaces contents with <GearForm> in edit mode.
import { useState } from "react";
import { GearCard, type GearCardItem } from "./GearCard";
import { GearForm } from "./GearForm";
import { ConfirmDeleteButton } from "./ConfirmDeleteButton";
import type { ActivityOption } from "./ActivityMultiSelect";

export function GearRow({
  gear,
  allActivities,
}: {
  gear: GearCardItem;
  allActivities: readonly ActivityOption[];
}) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <div className="card">
        <GearForm
          allActivities={allActivities}
          initial={{
            id: gear.id,
            name: gear.name,
            brand: gear.brand,
            weightG: gear.weightG,
            quantity: gear.quantity,
            notes: gear.notes,
            variants: gear.variants,
            activityIds: gear.activities.map((a) => a.id),
          }}
          onDone={() => setEditing(false)}
        />
      </div>
    );
  }

  return (
    <div className="card stack">
      <GearCard gear={gear} />
      <div className="row">
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => setEditing(true)}
        >
          Edit
        </button>
        <ConfirmDeleteButton url={`/api/gear/${gear.id}`} />
      </div>
    </div>
  );
}