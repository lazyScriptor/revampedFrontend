import { useEffect, useRef, useState } from "react";
import { Box, Typography, alpha, useTheme } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import { useReducedMotion } from "@/features/settlement/hooks/useSettlementHooks";

const MONO = "'JetBrains Mono', monospace";
const DURATION_MS = 380;

const floatDelta = keyframes`
  0% { opacity: 0; transform: translateY(4px) scale(0.95); }
  18% { opacity: 1; transform: translateY(-2px) scale(1); }
  75% { opacity: 1; transform: translateY(-10px) scale(1); }
  100% { opacity: 0; transform: translateY(-16px) scale(0.98); }
`;

interface AnimatedAmountProps {
  value: number;
  prefix?: string;
  sign?: "+" | "−" | "";
  showDelta?: boolean;
  /** When true, negative deltas (e.g. a discount increasing or balance dropping) tint as success. */
  decreaseIsGood?: boolean;
  sx?: object;
  component?: "span" | "div" | "p";
  testId?: string;
}

const formatRsValue = (n: number) => {
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded)
    ? rounded.toLocaleString()
    : rounded.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

/**
 * Counts smoothly (~380ms) when the amount changes and floats a one-shot "+Rs 500" / "−Rs 200"
 * chip using transform & opacity only. Zero animation work while idle; instant under reduced motion.
 */
export function AnimatedAmount({
  value,
  prefix = "Rs. ",
  sign = "",
  showDelta = true,
  decreaseIsGood = false,
  sx,
  component = "span",
  testId,
}: AnimatedAmountProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const safeTarget = Number.isFinite(value) ? value : 0;

  const [displayValue, setDisplayValue] = useState(safeTarget);
  const [deltaEvent, setDeltaEvent] = useState<{ id: number; diff: number } | null>(null);
  const prevTargetRef = useRef(safeTarget);
  const displayRef = useRef(safeTarget);
  const rafRef = useRef<number | null>(null);
  const deltaIdRef = useRef(0);

  useEffect(() => {
    const prev = prevTargetRef.current;
    prevTargetRef.current = safeTarget;

    if (Math.abs(safeTarget - prev) < 0.005) {
      displayRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    if (reduced) {
      displayRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    if (showDelta) {
      const id = ++deltaIdRef.current;
      setDeltaEvent({ id, diff: safeTarget - prev });
    }

    const from = displayRef.current;
    const start = performance.now();

    const step = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / DURATION_MS);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const next = from + (safeTarget - from) * eased;
      displayRef.current = next;
      setDisplayValue(t >= 1 ? safeTarget : Math.round(next));
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        displayRef.current = safeTarget;
        rafRef.current = null;
      }
    };

    if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [safeTarget, reduced, showDelta]);

  useEffect(() => {
    if (!deltaEvent) return;
    const timer = setTimeout(() => setDeltaEvent(null), 950);
    return () => clearTimeout(timer);
  }, [deltaEvent]);

  const deltaPositive = (deltaEvent?.diff ?? 0) > 0;
  const deltaGood = decreaseIsGood ? !deltaPositive : deltaPositive;
  const deltaColor = deltaGood ? theme.palette.success.dark : theme.palette.error.main;
  const deltaBg = alpha(deltaGood ? theme.palette.success.main : theme.palette.error.main, 0.14);

  return (
    <Box
      component="span"
      sx={{ position: "relative", display: "inline-flex", alignItems: "baseline", whiteSpace: "nowrap" }}
    >
      <Typography
        component={component}
        data-testid={testId}
        sx={{
          fontFamily: MONO,
          fontVariantNumeric: "tabular-nums",
          fontWeight: "inherit",
          fontSize: "inherit",
          lineHeight: "inherit",
          color: "inherit",
          ...sx,
        }}
      >
        {sign ? `${sign} ` : ""}
        {prefix}
        {formatRsValue(displayValue)}
      </Typography>

      {deltaEvent && !reduced && (
        <Box
          key={deltaEvent.id}
          aria-hidden
          sx={{
            position: "absolute",
            right: 0,
            top: -16,
            px: 0.75,
            py: "1px",
            borderRadius: "6px",
            bgcolor: deltaBg,
            color: deltaColor,
            fontFamily: MONO,
            fontVariantNumeric: "tabular-nums",
            fontSize: "12.5px",
            fontWeight: 700,
            pointerEvents: "none",
            whiteSpace: "nowrap",
            animation: `${floatDelta} 0.9s cubic-bezier(.22,.8,.3,1) 1 forwards`,
            zIndex: 3,
          }}
        >
          {deltaPositive ? "+" : "−"}Rs {formatRsValue(Math.abs(deltaEvent.diff))}
        </Box>
      )}
    </Box>
  );
}
