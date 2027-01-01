import type { ReactNode } from "react";
import { Box, ButtonBase, Typography, alpha, darken, useTheme, type SxProps, type Theme } from "@mui/material";
import type { OpenBill, PreviewBill } from "../types";
import type { PaperItem, PaperModel } from "./paper/BillPaper";
import { NUM, machineName } from "../lib/format";

/** The grey desk the papers lie on. */
export function Desk({ children, testId, sx }: { children: ReactNode; testId?: string; sx?: SxProps<Theme> }) {
  const theme = useTheme();
  return (
    <Box
      data-testid={testId}
      sx={[
        {
          bgcolor: theme.palette.mode === "dark" ? alpha("#000", 0.22) : darken(theme.palette.background.default, 0.045),
          borderRadius: "12px",
          p: { xs: "16px 12px", sm: "22px" },
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(auto-fill, minmax(228px, 1fr))" },
          gap: { xs: "16px", sm: "22px" },
          alignItems: "start",
          alignContent: "start",
          // Fill the space above the dock, like the prototype's desk, instead of floating.
          flex: 1,
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </Box>
  );
}

/** Underlined text action: secondary things that should not compete with the papers. */
export function Quiet({
  children,
  onClick,
  testId,
  disabled,
  ariaExpanded,
  sx,
}: {
  children: ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  testId?: string;
  disabled?: boolean;
  ariaExpanded?: boolean;
  sx?: SxProps<Theme>;
}) {
  const theme = useTheme();
  return (
    <ButtonBase
      data-testid={testId}
      onClick={onClick}
      disabled={disabled}
      aria-expanded={ariaExpanded}
      sx={[
        {
          py: 1,
          px: 0.5,
          fontSize: 14,
          lineHeight: 1.4,
          color: "text.secondary",
          textDecoration: "underline",
          textUnderlineOffset: "3px",
          textDecorationColor: theme.palette.divider,
          borderRadius: 1,
          textAlign: "left",
          "&:hover": { color: "text.primary" },
          "&.Mui-focusVisible": { outline: 2, outlineColor: "primary.main" },
          "&.Mui-disabled": { opacity: 0.5 },
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {children}
    </ButtonBase>
  );
}

/** The sticky line at the bottom of each step: figures on the left, one main button on the right. */
export function Dock({
  children,
  actions,
  testId,
  wrapActions = false,
}: {
  children?: ReactNode;
  actions: ReactNode;
  testId?: string;
  /** Several actions: let them wrap under the figures on a phone instead of running off the side. */
  wrapActions?: boolean;
}) {
  return (
    <Box
      data-testid={testId}
      sx={{
        position: "sticky",
        bottom: 0,
        zIndex: 3,
        bgcolor: "background.default",
        borderTop: 1,
        borderColor: "divider",
        py: 1.5,
        px: 0.25,
        display: "flex",
        alignItems: "center",
        gap: { xs: 1.5, sm: 3 },
        flexWrap: wrapActions ? "wrap" : { xs: "nowrap", sm: "wrap" },
        mt: "auto",
      }}
    >
      <Box sx={{ display: "flex", alignItems: "baseline", gap: { xs: 1.5, sm: 3 }, flexWrap: "wrap", minWidth: 0, flex: 1 }}>
        {children}
      </Box>
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          flexShrink: wrapActions ? 1 : 0,
          minWidth: 0,
          flexWrap: "wrap",
          justifyContent: "flex-end",
          ...(wrapActions ? { flexBasis: { xs: "100%", md: "auto" } } : {}),
        }}
      >
        {actions}
      </Box>
    </Box>
  );
}

export function DockFigure({ label, value, testId, tone }: { label: string; value: ReactNode; testId?: string; tone?: "change" | "error" }) {
  return (
    <Typography
      component="p"
      data-testid={testId}
      sx={{
        m: 0,
        fontSize: 14,
        lineHeight: 1.4,
        color: tone === "change" ? "warning.dark" : tone === "error" ? "error.main" : "text.secondary",
        fontWeight: tone ? 600 : 400,
      }}
    >
      {label}{" "}
      <Box component="strong" sx={{ color: tone ? "inherit" : "text.primary", fontSize: 17, fontWeight: 700, ...NUM }}>
        {value}
      </Box>
    </Typography>
  );
}

// ─── Paper models ─────────────────────────────────────────────────────────────

export function paperFromOpenBill(b: OpenBill, lang: string): PaperModel {
  return {
    invoice_id: b.invoice_id,
    date: b.issued_date,
    age_days: b.age_days,
    id_card_held: b.id_card_held,
    items: b.machine_counts.map(
      (m): PaperItem => ({
        key: m.equipment_id,
        name: machineName(m, lang),
        qty: m.units_out > 0 ? m.units_out : m.borrow_quantity,
        returned: m.units_out === 0 && m.borrow_quantity > 0,
      }),
    ),
    total: b.live_total,
    paid_before: b.amount_paid,
    discount: b.discount_amount,
    late: 0,
    owed: b.balance,
  };
}

/** Group a preview bill's lines by machine. */
export function paperItemsFromPreview(b: PreviewBill, lang: string): PaperItem[] {
  const byEq = new Map<number, PaperItem & { returnedBefore: number }>();
  for (const l of b.lines) {
    const prev = byEq.get(l.equipment_id);
    if (prev) {
      prev.qty += l.out_before;
      prev.from = (prev.from ?? 0) + l.out_before;
      prev.to = (prev.to ?? 0) + l.out_after;
      prev.returnedBefore += l.returned_before;
    } else {
      byEq.set(l.equipment_id, {
        key: l.equipment_id,
        name: machineName(l, lang),
        qty: l.out_before,
        from: l.out_before,
        to: l.out_after,
        returnedBefore: l.returned_before,
      });
    }
  }
  return [...byEq.values()].map(({ returnedBefore, ...it }) => ({
    ...it,
    qty: it.qty > 0 ? it.qty : returnedBefore,
    returned: it.qty === 0 && returnedBefore > 0,
  }));
}

export function paperFromPreviewBill(
  b: PreviewBill,
  lang: string,
  opts: { ageDays?: number | null; discountReason?: string | null } = {},
): PaperModel {
  return {
    invoice_id: b.invoice_id,
    date: b.issued_date,
    age_days: opts.ageDays ?? null,
    id_card_held: b.id_card_held,
    items: paperItemsFromPreview(b, lang),
    total: b.after.give_back > 0 ? b.after.total : b.owed_now + b.before.paid,
    paid_before: b.before.paid,
    discount: b.after.discount,
    late: b.late_fee_added,
    extra_days: b.rental_days_added,
    early: b.early_credit,
    give_back: b.after.give_back,
    owed: b.owed_now,
    discount_reason: opts.discountReason ?? null,
  };
}
