"use client";
// A single text input + submit that POSTs to /api/activities. On success we
// clear the field and call router.refresh() so the surrounding server
// component re-runs and picks up the new row.
import { useState } from "react";
import { useRouter } from "next/navigation";

export function AddActivityForm() {
  const router = useRouter();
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
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="stack">
      <div className="row">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New activity name (e.g. Bikepacking)"
          disabled={submitting}
          aria-label="New activity name"
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={submitting || name.trim().length === 0}
        >
          {submitting ? "Adding…" : "Add"}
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