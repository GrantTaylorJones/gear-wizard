"use client";
// Chip multi-select over the user's activities, with an inline "+ new
// activity" text input that creates and auto-selects a new one.
//
// This is a controlled component: parent owns `value` (array of activity ids)
// and `onChange`. It also owns `all` (the list of every activity to show).
// When we create a new activity, we call the parent's `onChange` with the new
// id and also `onActivityCreated` so the parent can refresh its list.
import { useState } from "react";

export type ActivityOption = { id: number; name: string };

export function ActivityMultiSelect({
  all,
  value,
  onChange,
  onActivityCreated,
}: {
  all: readonly ActivityOption[];
  value: readonly number[];
  onChange: (next: number[]) => void;
  onActivityCreated?: (created: ActivityOption) => void;
}) {
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selected = new Set(value);

  function toggle(id: number) {
    if (selected.has(id)) {
      onChange(value.filter((v) => v !== id));
    } else {
      onChange([...value, id]);
    }
  }

  async function createNew() {
    const trimmed = newName.trim();
    if (trimmed.length === 0) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/activities", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      const created = (await res.json()) as ActivityOption;
      onChange([...value, created.id]);
      onActivityCreated?.(created);
      setNewName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="stack" style={{ gap: "var(--space-2)" }}>
      {all.length > 0 && (
        <div className="row">
          {all.map((a) => {
            const isOn = selected.has(a.id);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => toggle(a.id)}
                className={`chip chip-btn ${isOn ? "chip-selected" : ""}`}
                aria-pressed={isOn}
              >
                {a.name}
              </button>
            );
          })}
        </div>
      )}
      <div className="row">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              createNew();
            }
          }}
          placeholder="+ new activity"
          disabled={creating}
          aria-label="New activity name"
        />
        <button
          type="button"
          className="btn btn-sm"
          disabled={creating || newName.trim().length === 0}
          onClick={createNew}
        >
          {creating ? "Adding…" : "Add"}
        </button>
      </div>
      {error && (
        <span className="text-sm" style={{ color: "var(--color-danger)" }}>
          {error}
        </span>
      )}
    </div>
  );
}