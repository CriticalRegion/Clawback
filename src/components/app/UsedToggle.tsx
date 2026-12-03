import type { SavedCheck } from "@/lib/store";
import { money } from "@/lib/store";

/** Savings only count once the user confirms they actually bought at the cheaper price. */
export function UsedToggle({ check, onToggle }: { check: SavedCheck | null; onToggle: () => void }) {
  if (!check || check.saved <= 0) return null;
  return (
    <label className="flex cursor-pointer items-center gap-3 border border-border p-4 text-sm hover:border-primary/50">
      <input type="checkbox" checked={Boolean(check.used)} onChange={onToggle} className="size-4 accent-[var(--primary)]" />
      <span>I used this deal. Add <span className="tabular-nums text-success">{money(check.saved, check.currency)}</span> to my savings.</span>
    </label>
  );
}
