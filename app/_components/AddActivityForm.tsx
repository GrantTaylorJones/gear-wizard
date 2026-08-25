"use client";
// Collapsible add-activity control. Default state: a "+" button. When
// expanded, shows a text input + Add/Cancel. On success, collapses back to
// the "+" and router.refresh()es so the surrounding list picks up the new row.
import { useState } from "react";
import { useRouter } from "next/navigation";

export function AddActivityForm() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length === 0) return;

    setSubmitting(true);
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
      setName("");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="btn btn-primary"
        onClick={() => setOpen(true)}
        aria-label="Add activity"
      >
        + New activity
      </button>
    );
  }

  return (
    <form onSubmit={onSubmit} className="stack">
      <div className="row">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Activity name (e.g. Bikepacking)"
          disabled={submitting}
          aria-label="New activity name"
          autoFocus
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={submitting || name.trim().length === 0}
        >
          {submitting ? "Adding…" : "Add"}
        </button>
        <button
          type="button"
          className="btn"
          disabled={submitting}
          onClick={() => {
            setOpen(false);
            setName("");
            setError(null);
          }}
        >
          Cancel
        </button>
      </div>
      {error && (
        <p className="text-sm" style={{ color: "var(--color-danger)" }}>
          {error}
        </p>
      )}
    </form>
  );
}