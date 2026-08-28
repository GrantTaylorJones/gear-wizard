"use client";
// One form used for both adding a new gear item and editing an existing one.
// Mode is inferred from whether `initial` is present.
//
// The form owns its own local activity list so it can add newly-created
// activities to the picker without waiting for the parent's server component
// to re-render. On successful submit we still call router.refresh() so the
// wider page picks up the change.
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ActivityMultiSelect,
  type ActivityOption,
} from "./ActivityMultiSelect";

export type GearFormInitial = {
  id: number;
  name: string;
  brand: string | null;
  weightG: number | null;
  quantity: number;
  notes: string | null;
  variants: string[];
  activityIds: number[];
};

export function GearForm({
  initial,
  allActivities,
  defaultActivityIds,
  onDone,
}: {
  initial?: GearFormInitial;
  allActivities: readonly ActivityOption[];
  /** Pre-selected activities when adding a new item (ignored in edit mode). */
  defaultActivityIds?: readonly number[];
  /** Called after a successful save (parent typically toggles back to view). */
  onDone?: () => void;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? "");
  const [brand, setBrand] = useState(initial?.brand ?? "");
  const [weightG, setWeightG] = useState<string>(
    initial?.weightG != null ? String(initial.weightG) : "",
  );
  const [quantity, setQuantity] = useState<string>(
    String(initial?.quantity ?? 1),
  );
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [activityIds, setActivityIds] = useState<number[]>(
    initial?.activityIds ?? [...(defaultActivityIds ?? [])],
  );
  // Variants: specific-product options within this generic gear category
  // (e.g. category "Water purifier" → ["Sawyer Squeeze", "Katadyn BeFree"]).
  // Purely display strings; the server normalizes/dedupes on save.
  const [variants, setVariants] = useState<string[]>(initial?.variants ?? []);
  const [variantDraft, setVariantDraft] = useState("");
  // Locally-augmented activity list — the picker can add to it before the
  // server round-trip completes.
  const [localActivities, setLocalActivities] =
    useState<ActivityOption[]>([...allActivities]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = initial != null;

  function addVariant() {
    const trimmed = variantDraft.trim();
    if (trimmed.length === 0) return;
    // Client-side dedup mirrors the server rule (case-insensitive). Prevents
    // the UI from showing a doomed duplicate that the server will silently
    // strip on save.
    const key = trimmed.toLowerCase();
    if (variants.some((v) => v.toLowerCase() === key)) {
      setVariantDraft("");
      return;
    }
    setVariants((prev) => [...prev, trimmed]);
    setVariantDraft("");
  }

  function removeVariant(index: number) {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length === 0) return;

    const parsedWeight = weightG.trim() === "" ? null : Number(weightG);
    if (parsedWeight != null && !Number.isFinite(parsedWeight)) {
      setError("Weight must be a number");
      return;
    }
    const parsedQty = Number(quantity);
    if (!Number.isFinite(parsedQty) || parsedQty < 1) {
      setError("Quantity must be at least 1");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const body = {
        name: trimmed,
        brand: brand.trim(),
        weightG: parsedWeight,
        quantity: parsedQty,
        notes: notes.trim(),
        variants,
        activityIds,
      };
      const res = await fetch(
        isEdit ? `/api/gear/${initial!.id}` : "/api/gear",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        throw new Error(errBody.error ?? `HTTP ${res.status}`);
      }
      router.refresh();
      onDone?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="stack">
      <label className="stack" style={{ gap: "var(--space-1)" }}>
        <span className="text-sm muted">Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Headlamp"
          disabled={busy}
          required
        />
      </label>
      <label className="stack" style={{ gap: "var(--space-1)" }}>
        <span className="text-sm muted">Brand (optional)</span>
        <input
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          placeholder="e.g. Petzl"
          disabled={busy}
        />
      </label>
      <div className="row">
        <label className="stack" style={{ gap: "var(--space-1)", flex: 1 }}>
          <span className="text-sm muted">Weight (g)</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            value={weightG}
            onChange={(e) => setWeightG(e.target.value)}
            placeholder="e.g. 85"
            disabled={busy}
          />
        </label>
        <label className="stack" style={{ gap: "var(--space-1)", flex: 1 }}>
          <span className="text-sm muted">Quantity</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            disabled={busy}
          />
        </label>
      </div>
      <label className="stack" style={{ gap: "var(--space-1)" }}>
        <span className="text-sm muted">Notes (optional)</span>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          disabled={busy}
        />
      </label>
      <div className="stack" style={{ gap: "var(--space-1)" }}>
        <span className="text-sm muted">
          Specific options (optional)
        </span>
        <span className="text-sm muted" style={{ marginTop: "calc(-1 * var(--space-1))" }}>
          Real products under this generic item, e.g. &quot;Sawyer Squeeze&quot;
          under &quot;Water purifier&quot;.
        </span>
        <div className="row">
          <input
            value={variantDraft}
            onChange={(e) => setVariantDraft(e.target.value)}
            onKeyDown={(e) => {
              // Enter inside the sub-input adds a variant instead of
              // submitting the whole form — matches the mental model of a
              // chip list.
              if (e.key === "Enter") {
                e.preventDefault();
                addVariant();
              }
            }}
            placeholder="Add an option and press Enter"
            disabled={busy}
            maxLength={60}
            aria-label="New variant name"
          />
          <button
            type="button"
            className="btn btn-sm"
            onClick={addVariant}
            disabled={busy || variantDraft.trim().length === 0}
          >
            Add
          </button>
        </div>
        {variants.length > 0 && (
          <div className="row" style={{ flexWrap: "wrap" }}>
            {variants.map((v, i) => (
              <span
                key={`${v}-${i}`}
                className="chip"
                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
              >
                {v}
                <button
                  type="button"
                  onClick={() => removeVariant(i)}
                  disabled={busy}
                  aria-label={`Remove ${v}`}
                  style={{
                    background: "transparent",
                    border: 0,
                    padding: 0,
                    cursor: "pointer",
                    color: "inherit",
                    fontSize: "1em",
                    lineHeight: 1,
                  }}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="stack" style={{ gap: "var(--space-1)" }}>
        <span className="text-sm muted">Activities</span>
        <ActivityMultiSelect
          all={localActivities}
          value={activityIds}
          onChange={setActivityIds}
          onActivityCreated={(a) =>
            setLocalActivities((prev) =>
              prev.some((p) => p.id === a.id) ? prev : [...prev, a],
            )
          }
        />
      </div>
      {error && (
        <p className="text-sm" style={{ color: "var(--color-danger)" }}>
          {error}
        </p>
      )}
      <div className="row">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={busy || name.trim().length === 0}
        >
          {busy ? "Saving…" : isEdit ? "Save changes" : "Add gear"}
        </button>
        {onDone && (
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={onDone}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}