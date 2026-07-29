"use client";
// Two-click delete button. First click shows a "Really?" state; second click
// actually performs the request. Beats a browser confirm() dialog for mobile.
// The parent supplies where to navigate on success (or "refresh" for stay-in-place).
import { useState } from "react";
import { useRouter } from "next/navigation";

export function ConfirmDeleteButton({
  url,
  label = "Delete",
  onSuccessHref,
}: {
  url: string;
  label?: string;
  /** If set, navigate here after delete. Otherwise router.refresh() in place. */
  onSuccessHref?: string;
}) {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function doDelete() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, { method: "DELETE" });
      if (!res.ok && res.status !== 204) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error ?? `HTTP ${res.status}`);
      }
      if (onSuccessHref) {
        router.push(onSuccessHref);
        router.refresh();
      } else {
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete");
      setArmed(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ gap: "var(--space-1)" }}>
      <button
        type="button"
        className="btn btn-danger btn-sm"
        disabled={busy}
        onClick={() => (armed ? doDelete() : setArmed(true))}
        onBlur={() => setArmed(false)}
      >
        {busy ? "Deleting…" : armed ? "Click again to confirm" : label}
      </button>
      {error && (
        <span className="text-sm" style={{ color: "var(--color-danger)" }}>
          {error}
        </span>
      )}
    </div>
  );
}