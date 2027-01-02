import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Gee as LiveGee, GeeMode } from "./mascot.js";
import VIEWS from "./views.json";
import { useGeeOn } from "./useGee";

export type Pose = keyof typeof VIEWS;

// Gee, the mascot: a gear whose one piece goes out and comes back, like a rented machine.
//
// He only goes where the app already shows a picture, a message or an empty space. He never opens
// anything by himself, never covers a button and nobody waits for him.
// He is a still picture (public/gee, made by scripts/gee-stills.mjs, 3 kB). `play` moves him for that
// many seconds; then he stands still, so a screen left open costs the shop's computer nothing.

export const BODY = { x: -160, y: -165, w: 320, h: 350 };
export const place = ([x, y, w, h]: number[]): CSSProperties => ({
  position: "absolute",
  left: `${((x - BODY.x) / BODY.w) * 100}%`,
  top: `${((y - BODY.y) / BODY.h) * 100}%`,
  width: `${(w / BODY.w) * 100}%`,
  height: `${(h / BODY.h) * 100}%`,
  maxWidth: "none",
});
export const STAGE = place([-215, -205, 430, 430]);

export const loadGee = () => import("./mascot.js");

/** Fetch him while nothing else is going on, so he is ready for the first bill. */
export function warmGee() {
  void loadGee().catch(() => {});
  for (const pose of ["out", "back", "paid", "loading"]) new Image().src = `/gee/${pose}.svg`;
}

interface Props {
  pose: Pose;
  /** Width of his body in pixels. His piece may reach a little outside it. */
  size: number;
  /** Seconds to move for. Leave out for a still picture. */
  play?: number;
  /** Shown instead when Gee is switched off. */
  off?: ReactNode;
  style?: CSSProperties;
}

export function Gee({ off = null, ...props }: Props) {
  return useGeeOn() ? <Shown {...props} /> : <>{off}</>;
}

function Shown({ pose, size, play = 0, style }: Omit<Props, "off">) {
  const host = useRef<HTMLSpanElement>(null);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!play || !el || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let gee: LiveGee | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let gone = false;
    loadGee()
      .then(({ Gee: Live }) => {
        if (gone) return;
        const g = new Live(el, { size: 430, tiny: false, mode: VIEWS[pose].mode as GeeMode });
        gee = g;
        g.svg.removeAttribute("width");
        g.svg.removeAttribute("height");
        g.svg.style.cssText = "display:block;width:100%;height:100%;overflow:visible";
        setMoving(true);
        g.start();
        // Never leave him standing with his eyes shut.
        const rest = () => {
          if (g.t < g.blinkUntil) timer = setTimeout(rest, 120);
          else g.stop();
        };
        if (Number.isFinite(play)) timer = setTimeout(rest, play * 1000);
      })
      .catch(() => {}); // no network: the still picture stays
    return () => {
      gone = true;
      clearTimeout(timer);
      gee?.stop();
      el.replaceChildren();
      setMoving(false);
    };
  }, [pose, play]);

  return (
    <span aria-hidden="true" data-testid={`gee-${pose}`} style={{ position: "relative", display: "block", flexShrink: 0, width: size, height: (size * BODY.h) / BODY.w, pointerEvents: "none", ...style }}>
      <img src={`/gee/${pose}.svg`} alt="" draggable={false} decoding="async" style={{ ...place(VIEWS[pose].view), visibility: moving ? "hidden" : undefined }} />
      <span ref={host} style={STAGE} />
    </span>
  );
}
