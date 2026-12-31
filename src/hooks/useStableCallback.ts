import { useCallback, useLayoutEffect, useRef } from "react";

/** A function that never changes identity but always runs the latest version: lets memoised children skip a redraw. */
export function useStableCallback<A extends unknown[], R>(fn: (...args: A) => R): (...args: A) => R {
  const latest = useRef(fn);
  useLayoutEffect(() => {
    latest.current = fn;
  });
  return useCallback((...args: A) => latest.current(...args), []);
}
