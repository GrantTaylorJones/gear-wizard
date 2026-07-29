"use client";
// Inline rename widget for an Activity. Click "Rename" → shows an input +
// Save/Cancel. Save PATCHes and router.refresh()es.
import { useState } from "react";
import { useRouter } from "next/navigation";

export function RenameActivity({
  id,
  initialName,
}: {
  id: number;
  initialName: string;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const trimmed = name.trim();
    if (trimmed.length === 0 || trimmed === initialName) {
      setEditing(false);
      setName(initialName);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/activities/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to rename");
    } finally {
      setBusy(false);
    }
  }

  if (!editing) {
    return (
      <button
        type="button"
        className="btn btn-sm"
        onClick={() => setEditing(true)}
      >
        Rename
      </button>
    );
  }

  return (
    <div className="stack" style={{ gap: "var(--space-1)", flex: 1 }}>
      <div className="row">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={busy}
          aria-label="Activity name"
          autoFocus
        />
        <button
          type="button"
          className="btn btn-primary btn-sm"
          disabled={busy}
          onClick={save}
        >
          {busy ? "Saving…" : "Save"}
        </button>
        <button
          type="button"
          className="btn btn-sm"
          disabled={busy}
          onClick={() => {
            setEditing(false);
            setName(initialName);
            setError(null);
          }}
        >
          Cancel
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