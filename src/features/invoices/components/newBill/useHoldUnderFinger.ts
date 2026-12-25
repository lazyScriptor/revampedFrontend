import { useLayoutEffect, useRef, type MouseEvent } from "react";

/**
 * Adding from the pictures puts a line into the order list above them. This keeps the tapped tile
 * under the finger: the column scrolls by exactly as much as the tile moved, before it is painted.
 * Only taps on `[data-add]` count, so changing a quantity on the order itself scrolls nothing.
 */
export function useHoldUnderFinger(order: unknown) {
  const ref = useRef<HTMLDivElement>(null);
  const held = useRef<{ el: Element; top: number } | null>(null);
  const onClickCapture = (e: MouseEvent) => {
    const el = (e.target as Element).closest?.("[data-add]");
    held.current = el ? { el, top: el.getBoundingClientRect().top } : null;
  };
  useLayoutEffect(() => {
    const tapped = held.current;
    held.current = null;
    if (!tapped || !ref.current || !tapped.el.isConnected) return;
    const moved = tapped.el.getBoundingClientRect().top - tapped.top;
    if (moved) ref.current.scrollTop += moved;
  }, [order]);
  return { ref, onClickCapture, "data-ledger-scroll": true };
}
