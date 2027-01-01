import { useFeature } from "@/features/plan/usePlan";
import { TONE } from "@/app/tones";
import { useState, type ReactNode } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon, MoneyInput, NoteButtons, type IconName } from "@/components/ui/pictures";
import { ReasonChips } from "@/components/ui/ReasonChips";
import type { ReasonValue } from "@/features/activity/types";

export const GREEN = TONE.good;
export const RED = TONE.bad;
export const WARN = TONE.warn;
export const AMBER = "#F59E0B";
export const NUM = { fontVariantNumeric: "tabular-nums" } as const;
export const money = (n: number) => Number(n || 0).toLocaleString("en-LK", { maximumFractionDigits: 2 });
export const focusRing = { "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: "2px" } } as const;

/** Whether the column the cashier is on is Who (0), What (1) or How much (2). */
export const dispatchStep = (customer: any | null, lineCount: number): 0 | 1 | 2 =>
  !customer || customer.status === "Blacklisted" ? 0 : lineCount === 0 ? 1 : 2;

/** A tile with a picture and a word; pressed = chosen. */
export function PickTile({ pressed, onClick, children, disabled, label, testId }: { pressed: boolean; onClick: () => void; children: ReactNode; disabled?: boolean; label?: string; testId?: string }) {
  return (
    <ButtonBase
      focusRipple
      aria-pressed={pressed}
      aria-label={label}
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: "3px",
        minWidth: 0,
        minHeight: 54,
        px: "3px",
        py: "6px",
        borderRadius: "11px",
        bgcolor: pressed ? "secondary.main" : "surface.muted",
        color: pressed ? "secondary.contrastText" : "text.primary",
        fontWeight: 700,
        fontSize: 13,
        lineHeight: 1.2,
        textAlign: "center",
        overflowWrap: "anywhere",
        ...focusRing,
      }}
    >
      {children}
    </ButtonBase>
  );
}

/** A small text button with a picture ("+ New person"). */
export function LinkButton({ icon, children, onClick, ...rest }: { icon: IconName; children: ReactNode; onClick: () => void; "aria-label"?: string }) {
  return (
    <ButtonBase focusRipple onClick={onClick} {...rest} sx={{ display: "flex", alignItems: "center", gap: "7px", minHeight: 44, px: "4px", borderRadius: "8px", fontWeight: 700, fontSize: 14, color: "text.secondary", ...focusRing }}>
      <Icon name={icon} size={20} />
      {children}
    </ButtonBase>
  );
}

export function SumRow({ label, value, colour, testId, big }: { label: ReactNode; value: ReactNode; colour?: string; testId?: string; big?: boolean }) {
  return (
    <Box data-testid={testId} sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 1, fontWeight: 700, fontSize: 14, color: "text.secondary" }}>
      <span>{label}</span>
      <Box component="b" sx={{ fontSize: big ? 33 : 17, lineHeight: 1.15, color: colour || "text.primary", ...NUM }}>{value}</Box>
    </Box>
  );
}

interface FeeTilesProps {
  transport: number;
  discount: number;
  onChange: (field: "transport" | "discount", value: number) => void;
  reason: ReasonValue | null;
  onReasonChange: (reason: ReasonValue | null) => void;
  reasonMissing: boolean;
  /** Shown beside the discount (a manager has approved it). */
  discountNote?: ReactNode;
}

/** Transport and discount: two tiles; a tap opens the amount and the notes. */
export function FeeTiles({ transport, discount, onChange, reason, onReasonChange, reasonMissing, discountNote }: FeeTilesProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<"transport" | "discount" | null>(null);
  const transportOn = useFeature("invoices.transport");
  const discountOn = useFeature("invoices.discount");
  const fees = [
    { key: "transport" as const, icon: "truck" as const, label: t("invoices.transport"), value: transport, sign: "+" },
    { key: "discount" as const, icon: "cut" as const, label: t("common.discount"), value: discount, sign: "−" },
    // Left out of the plan: gone, unless there is something in it to take away.
  ].filter((f) => f.value > 0 || (f.key === "transport" ? transportOn : discountOn));
  if (fees.length === 0) return null;
  const current = fees.find((f) => f.key === open);
  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "9px" }}>
      <Box sx={{ display: "grid", gridTemplateColumns: fees.length > 1 ? "1fr 1fr" : "1fr", gap: 1 }}>
        {fees.map((f) => (
          <ButtonBase
            key={f.key}
            focusRipple
            data-testid={`fee-${f.key}`}
            aria-expanded={open === f.key}
            onClick={() => setOpen(open === f.key ? null : f.key)}
            sx={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "flex-start",
              alignItems: "center",
              gap: "9px",
              minWidth: 0,
              minHeight: 58,
              px: "10px",
              py: "7px",
              textAlign: "left",
              borderRadius: "12px",
              border: "2px solid",
              borderColor: open === f.key ? "text.primary" : "divider",
              fontSize: 13,
              fontWeight: 600,
              color: "text.secondary",
              ...focusRing,
            }}
          >
            <Icon name={f.icon} size={24} />
            <Box component="span" sx={{ minWidth: 0 }}>
              <Box component="span" sx={{ display: "block", overflowWrap: "anywhere" }}>{f.label}</Box>
              <Box component="b" sx={{ display: "block", fontSize: 17, color: "text.primary", ...NUM }}>
                {f.value ? `${f.sign}${money(f.value)}` : "0"}
              </Box>
            </Box>
          </ButtonBase>
        ))}
      </Box>
      {current && (
        <Box data-testid={`fee-editor-${current.key}`} sx={{ display: "flex", flexDirection: "column", gap: "9px" }}>
          <MoneyInput label={current.label} value={current.value} onChange={(v) => onChange(current.key, v)} />
          <NoteButtons onAdd={(n) => onChange(current.key, current.value + n)} />
        </Box>
      )}
      {discount > 0 && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <Typography sx={{ fontWeight: 800, fontSize: 15, display: "flex", justifyContent: "space-between" }}>
            {t("invoices.newBill.why")}
            {discountNote}
          </Typography>
          <ReasonChips list="discount" label="" value={reason} onChange={onReasonChange} required error={reasonMissing} />
        </Box>
      )}
    </Box>
  );
}
