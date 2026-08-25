"use client";
// Collapsible chooser: tag existing inventory items with the current activity.
// Displays every gear item NOT already tagged with this activity, each as a
// checkbox row. Search filters by name/brand. On save, one bulk POST to
// /api/activities/[id]/gear.
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { formatWeight } from "@/lib/format";

export type UntaggedGearOption = {
  id: number;
  name: string;
  brand: string | null;
  weightG: number | null;
};

export function AddExistingGearToActivity({
  activityId,
  activityName,
  availableGear,
}: {
  activityId: number;
  activityName: string;
  availableGear: readonly UntaggedGearOption[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length === 0) return availableGear;
    return availableGear.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        (g.brand?.toLowerCase().includes(q) ?? false),
    );
  }, [availableGear, query]);

  function toggle(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function save() {
    if (selected.size === 0) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/activities/${activityId}/gear`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ gearIds: Array.from(selected) }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      setSelected(new Set());
      setQuery("");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => setOpen(true)}
        disabled={availableGear.length === 0}
        title={
          availableGear.length === 0
            ? "All of your gear is already tagged with this activity"
            : undefined
        }
      >
        + Add gear to {activityName}
      </button>
    );
  }

  return (
    <div className="card stack">
      <div className="row-between">
        <span className="card-title" style={{ margin: 0 }}>
          Add existing gear
        </span>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => {
            setOpen(false);
            setSelected(new Set());
            setQuery("");
            setError(null);
          }}
          disabled={busy}
        >
          Cancel
        </button>
      </div>

      {availableGear.length > 5 && (
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search inventory…"
          aria-label="Search inventory"
          disabled={busy}
        />
      )}

      {filtered.length === 0 ? (
        <p className="muted text-sm">
          {query
            ? "No matches."
            : "You have no untagged inventory to add."}
        </p>
      ) : (
        <ul
          className="stack"
          style={{
            listStyle: "none",
            padding: 0,
            margin: 0,
            maxHeight: 320,
            overflowY: "auto",
          }}
        >
          {filtered.map((g) => {
            const isOn = selected.has(g.id);
            return (
              <li key={g.id}>
                <label
                  className="row"
                  style={{
                    padding: "var(--space-2)",
                    borderRadius: "var(--radius-md)",
                    background: isOn
                      ? "var(--color-surface-hover)"
                      : "transparent",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isOn}
                    onChange={() => toggle(g.id)}
                    disabled={busy}
                    style={{
                      width: 20,
                      height: 20,
                      minHeight: "auto",
                      margin: 0,
                      flex: "0 0 auto",
                    }}
                  />
                  <span style={{ flex: 1 }}>
                    <span>{g.name}</span>
                    {g.brand && (
                      <span className="muted text-sm"> · {g.brand}</span>
                    )}
                  </span>
                  <span className="muted text-sm">
                    {formatWeight(g.weightG)}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}

      {error && (
        <p className="text-sm" style={{ color: "var(--color-danger)" }}>
          {error}
        </p>
      )}

      <div className="row-between">
        <span className="muted text-sm">
          {selected.size} selected
        </span>
        <button
          type="button"
          className="btn btn-primary"
          onClick={save}
          disabled={busy || selected.size === 0}
        >
          {busy
            ? "Adding…"
            : `Add ${selected.size || ""} item${selected.size === 1 ? "" : "s"}`.trim()}
        </button>
      </div>
    </div>
  );
}