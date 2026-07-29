"use client";
// Collapsible wrapper around <GearForm> for the "add new" case on the
// inventory page. Starts collapsed to keep the page clean; expands to the
// full form on click.
import { useState } from "react";
import { GearForm } from "./GearForm";
import type { ActivityOption } from "./ActivityMultiSelect";

export function AddGearForm({
  allActivities,
}: {
  allActivities: readonly ActivityOption[];
}) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => setOpen(true)}
      >
        + Add gear
      </button>
    );
  }
  return (
    <div className="card">
      <GearForm
        allActivities={allActivities}
        onDone={() => setOpen(false)}
      />
    </div>
  );
}