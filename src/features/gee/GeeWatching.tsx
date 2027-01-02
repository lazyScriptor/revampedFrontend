import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Gee as LiveGee, GeeMode } from "./mascot.js";
import { BODY, STAGE, loadGee, place } from "./Gee";
import VIEWS from "./views.json";
import { useGeeOn } from "./useGee";

interface Props {
  size: number | string;
  mode: GeeMode;
  /** Where he looks, from -1 to 1 each way. Null: wherever he likes. */
  look: { x: number; y: number } | null;
  /** He keeps his eyes shut, while a password is typed. */
  shut: boolean;
  style?: CSSProperties;
}

/** After this long with nobody there he stands still, so a screen left open all day costs nothing. */
const ALONE_MS = 45_000;

/** Gee on the login screen: he comes together as you arrive and then watches what you do. */
export function GeeWatching(props: Props) {
  return useGeeOn() ? <Watching {...props} /> : null;
}

function Watching({ size, mode, look, shut, style }: Props) {
  const host = useRef<HTMLSpanElement>(null);
  const gee = useRef<LiveGee | null>(null);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let gone = false;
    let alone: ReturnType<typeof setTimeout> | undefined;
    const someone = () => {
      const g = gee.current;
      if (!g) return;
      clearTimeout(alone);
      if (!g.running) g.start();
      alone = setTimeout(() => g.stop(), ALONE_MS);
    };
    loadGee()
      .then(({ Gee: Live }) => {
        if (gone) return;
        const g = new Live(el, { size: 430, tiny: false, mode: "back" });
        g.stay = true;
        g.svg.removeAttribute("width");
        g.svg.removeAttribute("height");
        g.svg.style.cssText = "display:block;width:100%;height:100%;overflow:visible";
        gee.current = g;
        setMoving(true);
        someone();
      })
      .catch(() => {}); // no network: the still picture stays
    const signs = ["pointermove", "pointerdown", "keydown", "focus"] as const;
    for (const s of signs) window.addEventListener(s, someone, { passive: true });
    return () => {
      gone = true;
      clearTimeout(alone);
      for (const s of signs) window.removeEventListener(s, someone);
      gee.current?.stop();
      gee.current = null;
      el.replaceChildren();
    };
  }, []);

  const first = useRef(true);
  useEffect(() => {
    // He is still coming together when the page opens.
    if (first.current) first.current = false;
    else gee.current?.set(mode);
  }, [mode]);

  const x = look?.x;
  const y = look?.y;
  useEffect(() => {
    if (!gee.current) return;
    gee.current.pointer = x === undefined || y === undefined ? null : { x, y };
  }, [x, y, moving]);

  useEffect(() => {
    if (gee.current) gee.current.shut = shut;
  }, [shut, moving]);

  const poke = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    gee.current?.poke(Math.atan2(e.clientY - r.top - r.height * 0.47, e.clientX - r.left - r.width / 2));
  };

  return (
    <span aria-hidden="true" data-testid="gee-login" onPointerDown={poke} style={{ position: "relative", display: "block", width: size, aspectRatio: `${BODY.w} / ${BODY.h}`, ...style }}>
      <img src="/gee/happy.svg" alt="" draggable={false} style={{ ...place(VIEWS.happy.view), visibility: moving ? "hidden" : undefined }} />
      <span ref={host} style={STAGE} />
    </span>
  );
}
