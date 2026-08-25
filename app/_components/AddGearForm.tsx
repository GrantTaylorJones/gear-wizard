"use client";
// Collapsible wrapper around <GearForm> for the "add new" case on the
// inventory page. Starts collapsed to keep the page clean; expands to the
// full form on click.
import { useState } from "react";
import { GearForm } from "./GearForm";
import type { ActivityOption } from "./ActivityMultiSelect";

export function AddGearForm({
  allActivities,
  defaultActivityIds,
  buttonLabel = "+ Add gear",
}: {
  allActivities: readonly ActivityOption[];
  /** Pre-tag the new item with these activities (e.g. when adding from an
   * activity detail page). */
  defaultActivityIds?: readonly number[];
  buttonLabel?: string;
}) {
  const [open, setOpen] = useState(false);

  if (!open) {
    return (
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => setOpen(true)}
      >
        {buttonLabel}
      </button>
    );
  }
  return (
    <div className="card">
      <GearForm
        allActivities={allActivities}
        defaultActivityIds={defaultActivityIds}
        onDone={() => setOpen(false)}
      />
    </div>
  );
}
