import { memo, useEffect, useState } from "react";
import { Box, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { useTranslation } from "react-i18next";
import { MachinePicture } from "@/components/ui/pictures";
import { jingle, land } from "../../parts/sound";
import type { BillSceneProps } from "../../types";
import { Bow, LorryBody, LorrySide, Santa, Scenery } from "./art";
import { nextTrips, onLorry, type LorryItem, type Trip } from "./loadingQueue";

type Phase = "idle" | "carry" | "throw" | "back";
const LENGTH = { carry: 700, throw: 460, back: 520 } as const;
const NEXT = { carry: "throw", throw: "back", back: "idle" } as const;
const DRIVE = 1500;
/** More kinds than this are counted, not drawn. */
const ROOM = 8;
const FLAKES = [[6, 0, 7], [17, 3.4, 9], [29, 1.5, 6.5], [41, 5, 8], [53, 2.2, 7.4], [64, 6, 9.4], [76, 0.8, 8.2], [90, 4.1, 6.9]];

const MOTION = {
  "@keyframes xmasSnow": { from: { transform: "translateY(-10px)" }, to: { transform: "translateY(150px)" } },
  // On or off, no fading: fading redraws the whole picture sixty times a second.
  "@keyframes xmasBulb": { "50%": { opacity: 0.35 } },
  "@keyframes xmasLegA": { "0%,100%": { transform: "rotate(20deg)" }, "50%": { transform: "rotate(-20deg)" } },
  "@keyframes xmasLegB": { "0%,100%": { transform: "rotate(-20deg)" }, "50%": { transform: "rotate(20deg)" } },
  "@keyframes xmasBob": { "50%": { transform: "translateY(-2px)" } },
  "@keyframes xmasWave": { "0%,100%": { transform: "rotate(0)" }, "50%": { transform: "rotate(-24deg)" } },
  "@keyframes xmasPop": { from: { transform: "scale(0)" }, "70%": { transform: "scale(1.15)" }, to: { transform: "scale(1)" } },
  // sideways at one speed, up and then down: the two together make the throw
  "@keyframes xmasAcross": { from: { left: "28%" }, to: { left: "49%" } },
  "@keyframes xmasArc": { "0%": { transform: "translateY(0) rotate(0)" }, "45%": { transform: "translateY(-13px) rotate(10deg)" }, "100%": { transform: "translateY(10px) rotate(0)" } },
  "@keyframes xmasLand": { from: { transform: "translateY(-7px)" }, "55%": { transform: "translateY(0) scale(1.08,.9)" }, to: { transform: "none" } },
  "@keyframes xmasSag": { "35%": { transform: "translateY(2.5px)" }, "70%": { transform: "translateY(-1px)" } },
  "@keyframes xmasDrive": { "0%": { transform: "translateX(0)" }, "12%": { transform: "translateX(-2%)" }, "100%": { transform: "translateX(115%)" } },
  "@keyframes xmasSpin": { to: { transform: "rotate(360deg)" } },
  "@keyframes xmasArrive": { from: { opacity: 0 }, to: { opacity: 1 } },
  "& .xmas-bulb": { animation: "xmasBulb 1.6s steps(1, end) infinite" },
  "& .xmas-leg-a, & .xmas-leg-b": { transformBox: "fill-box", transformOrigin: "50% 0" },
  "& .xmas-walk": { animation: "xmasBob .26s ease-in-out infinite" },
  "& .xmas-walk .xmas-leg-a": { animation: "xmasLegA .4s linear infinite" },
  "& .xmas-walk .xmas-leg-b": { animation: "xmasLegB .4s linear infinite" },
  "& .xmas-wave": { animation: "xmasWave .5s ease-in-out 3" },
  "@media (prefers-reduced-motion: reduce)": { "& *": { animation: "none !important", transition: "none !important" } },
} as const;

function Present({ item, size }: { item: LorryItem; size: number }) {
  return (
    <Box component="span" sx={{ position: "relative", display: "block", width: size, height: size, "& > span": { borderRadius: "6px", border: "1.5px solid #fff", boxSizing: "border-box" } }}>
      <MachinePicture name={item.name} imageUrl={item.imageUrl} seed={item.equipmentId} size={size} />
      <Bow />
    </Box>
  );
}

/** Santa puts each machine added to the bill on a lorry. Decoration only: nothing here can be pressed. */
export const ChristmasLorry = memo(function ChristmasLorry({ items, isGiving = false }: BillSceneProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const still = useMediaQuery("(prefers-reduced-motion: reduce)", { noSsr: true });
  const [seen, setSeen] = useState({ items, isGiving });
  // On a phone this appears after the machines were picked, so Santa brings the last one again.
  const [trips, setTrips] = useState<Trip[]>(() => (still || !items.length ? [] : [{ id: 0, key: items[items.length - 1].key, n: items[items.length - 1].qty }]));
  const [nextId, setNextId] = useState(1);
  const [phase, setPhase] = useState<Phase>("idle");
  const [leaving, setLeaving] = useState<LorryItem[] | null>(null);

  if (seen.items !== items || seen.isGiving !== isGiving) {
    setSeen({ items, isGiving });
    if (seen.items !== items) {
      setTrips(still ? [] : nextTrips(trips, seen.items, items, nextId));
      setNextId(nextId + items.length);
      if (!items.length && seen.items.length && (isGiving || seen.isGiving) && !still) setLeaving(seen.items);
      else if (items.length) setLeaving(null);
    }
  }

  const trip = trips[0];
  const waiting = trips.length > 1;
  useEffect(() => {
    if (phase === "idle") {
      if (!trip) return;
      const id = setTimeout(() => setPhase("carry"), 40);
      return () => clearTimeout(id);
    }
    // the machine was taken off the bill on the way
    if (!trip && phase !== "back") {
      setPhase("back");
      return;
    }
    const id = setTimeout(() => {
      if (phase === "throw") {
        setTrips((all) => all.slice(1));
        land();
      }
      setPhase(NEXT[phase]);
    }, LENGTH[phase] * (waiting ? 0.55 : 1));
    return () => clearTimeout(id);
    // `waiting` is read when a step starts; a new machine must not restart the step
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, trip?.id]);

  useEffect(() => {
    if (!leaving) return;
    jingle();
    const id = setTimeout(() => setLeaving(null), DRIVE);
    return () => clearTimeout(id);
  }, [leaving]);

  const load = leaving ?? onLorry(items, trips);
  const shown = load.length > ROOM ? load.slice(-(ROOM - 1)) : load;
  const size = load.length > 3 ? 23 : 32;
  const carried = trip && phase !== "back" ? items.find((i) => i.key === trip.key) : undefined;
  const speed = waiting ? 0.55 : 1;
  const atLorry = phase === "carry" || phase === "throw";
  const count = items.reduce((n, i) => n + i.qty, 0);

  return (
    <Box
      role="img"
      aria-label={t("season.christmas.lorry", { count })}
      data-testid="christmas-lorry"
      data-phase={leaving ? "leaving" : phase}
      sx={{
        position: "relative",
        height: 118,
        flexShrink: 0,
        mt: "auto",
        borderRadius: "14px", overflow: "hidden", isolation: "isolate", pointerEvents: "none", userSelect: "none",
        // On a short screen this sits below the fold. It comes into view while Santa works,
        // and steps aside at once when the cashier is in this column. Not on phones: there the money buttons come first.
        ...(phase !== "idle" || leaving ? { "@media (hover: hover) and (min-width: 900px)": { "&&": { position: "sticky", bottom: 0, zIndex: 1 }, ":is(:hover, :focus-within) > &&": { position: "relative" } } } : {}),
        ...MOTION,
      }}
    >
      <Scenery />

      <Box
        key={leaving ? "leaving" : "here"}
        sx={{
          position: "absolute",
          right: "3%",
          bottom: 9,
          width: "63%",
          aspectRatio: "200 / 84",
          animation: leaving ? `xmasDrive ${DRIVE}ms cubic-bezier(.6,0,.9,.6) forwards` : "xmasArrive .5s",
          "& .xmas-wheel": leaving ? { animation: "xmasSpin .35s linear infinite" } : {},
        }}
      >
        <Box key={load.reduce((n, i) => n + i.qty, 0)} sx={{ position: "absolute", inset: 0, animation: load.length && !leaving ? "xmasSag .4s ease-out" : "none" }}>
          <LorryBody colour={theme.palette.primary.main} />
          <Box sx={{ position: "absolute", left: "3%", width: "61%", bottom: "45%", display: "flex", flexWrap: "wrap-reverse", justifyContent: "center", gap: "5px 2px" }}>
            {shown.map((i) => (
              <Box key={`${i.key}-${i.qty}`} data-testid="lorry-item" sx={{ position: "relative", animation: leaving ? "none" : "xmasLand .3s ease-out" }}>
                <Present item={i} size={size} />
                {i.qty > 1 && <Count>×{i.qty}</Count>}
              </Box>
            ))}
            {load.length > ROOM && (
              <Box data-testid="lorry-more" sx={{ width: size, height: size, borderRadius: "6px", bgcolor: "#1b2a4a", color: "#fff", display: "grid", placeItems: "center", fontSize: 12, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
                +{load.length - shown.length}
              </Box>
            )}
          </Box>
          <LorrySide />
        </Box>
      </Box>

      <Box
        sx={{
          position: "absolute",
          left: atLorry ? "19%" : "6%",
          bottom: 8,
          width: 42,
          height: 56,
          transition: `left ${(phase === "back" ? LENGTH.back : LENGTH.carry) * speed}ms linear`,
        }}
      >
        <Box sx={{ width: "100%", height: "100%", transform: phase === "back" ? "scaleX(-1)" : "none" }}>
          <Santa carrying={phase === "carry" || phase === "throw"} walking={phase === "carry" || phase === "back"} waving={phase === "idle"} />
        </Box>
        {carried && phase === "carry" && (
          <Box sx={{ position: "absolute", left: 6, bottom: 49, animation: `xmasPop ${220 * speed}ms ease-out` }}>
            <Present item={carried} size={31} />
          </Box>
        )}
      </Box>
      {carried && phase === "throw" && (
        <Box sx={{ position: "absolute", bottom: 57, ml: "-14px", left: "49%", animation: `xmasAcross ${LENGTH.throw * speed}ms linear` }}>
          <Box sx={{ animation: `xmasArc ${LENGTH.throw * speed}ms ease-in-out forwards` }}>
            <Present item={carried} size={31} />
          </Box>
        </Box>
      )}

      {FLAKES.map(([left, delay, time]) => (
        <Box key={left} sx={{ position: "absolute", top: 0, left: `${left}%`, width: 4, height: 4, borderRadius: "50%", bgcolor: "#fff", opacity: 0.9, animation: `xmasSnow ${time}s linear -${delay}s infinite` }} />
      ))}
    </Box>
  );
});

function Count({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ position: "absolute", right: -5, top: -5, px: "4px", borderRadius: "8px", bgcolor: "#1b2a4a", color: "#fff", fontSize: 11, fontWeight: 800, lineHeight: "15px", fontVariantNumeric: "tabular-nums" }}>
      {children}
    </Box>
  );
}
