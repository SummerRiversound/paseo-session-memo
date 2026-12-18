export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type Side = "below" | "above";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi));

/**
 * Where a popover of `panel` size goes next to `anchor` in a `win` window, kept `margin` inside it:
 * on the `keep` side while it still fits there (so it does not jump as it grows or shrinks), else below when it fits, else above.
 */
export function place(anchor: Rect, panel: { width: number; height: number }, win: { width: number; height: number }, keep?: Side, margin = 8, gap = 4) {
  const below = anchor.y + anchor.height + gap;
  const above = anchor.y - gap - panel.height;
  const fitsBelow = below + panel.height <= win.height - margin;
  const side: Side = keep === "above" && above >= margin ? "above" : fitsBelow ? "below" : "above";
  return {
    side,
    left: clamp(anchor.x, margin, win.width - margin - panel.width),
    top: clamp(side === "below" ? below : above, margin, win.height - margin - panel.height),
  };
}
