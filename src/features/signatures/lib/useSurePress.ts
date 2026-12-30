import { useRef, type PointerEvent } from "react";

/** How far a finger may slide off the button and still count, in pixels. */
const SLIP_PX = 28;
/** The browser's own click for the same press comes within this time. */
const SAME_PRESS_MS = 800;

/**
 * Makes one press of a finger enough. A browser gives no `click` when the finger slides a little,
 * or when a palm or a second finger is still on the glass, which is normal just after signing, so
 * the button seemed dead and had to be pressed again. This listens to the finger itself. Mouse and
 * keyboard use the normal click.
 */
export function useSurePress(onPress: () => void) {
  const finger = useRef<{ id: number; box: DOMRect } | null>(null);
  const handledAt = useRef(-Infinity);

  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse") return;
      finger.current = { id: e.pointerId, box: e.currentTarget.getBoundingClientRect() };
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const f = finger.current;
      if (!f || f.id !== e.pointerId) return;
      finger.current = null;
      const { left, right, top, bottom } = f.box;
      const inside = e.clientX >= left - SLIP_PX && e.clientX <= right + SLIP_PX && e.clientY >= top - SLIP_PX && e.clientY <= bottom + SLIP_PX;
      if (!inside) return;
      handledAt.current = performance.now();
      onPress();
    },
    // The page started to scroll: not a press.
    onPointerCancel: () => {
      finger.current = null;
    },
    onClick: () => {
      if (performance.now() - handledAt.current < SAME_PRESS_MS) return;
      onPress();
    },
  };
}
