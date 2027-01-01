import { Box, ButtonBase, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { useFeature } from "@/features/plan/usePlan";
import { NumberInput } from "@/components/ui/NumberInput";
import { Icon, MachinePicture, type IconName } from "@/components/ui/pictures";
import { formatDisplayDate } from "@/lib/dates";

/** One machine in the handover: how many come back, how many of those are damaged. Both are typeable. */
export interface HandoverLine {
  line_id: number;
  equipment_name: string;
  borrow_qty: number;
  remaining_qty: number;
  good_qty: number;
  defective_qty: number;
  track_overdue: boolean;
  _orig_tracked: boolean;
  expected_return?: string;
  /** Out date, minimum-days package and whether the line was dispatched with no return date (billed by days out). */
  borrow_date?: string;
  min_days?: number;
  open_ended?: boolean;
  /** Return grace locked on this line when it went out (minutes). */
  grace_minutes?: number;
  /** Running charge the server holds for the units still out. */
  accrued_charge?: number;
  /** ISO moment the machine went out (bill time on the out date); days are counted from here. */
  out_at?: string;
  locked_extra_rate: number;
}

interface Props {
  line: HandoverLine;
  daysLate: number;
  lateFee: number;
  /** Back before its return date: the days agreed, the days used and what comes off. */
  early?: { agreed_days: number; used_days: number; credit: number };
  onChange: (updates: Partial<HandoverLine>) => void;
  /** What the screen calls the machine; the line keeps the name the server is sent. */
  shownName?: string;
  imageUrl?: string | null;
  seed?: number;
}

const ring = { "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: "2px" } } as const;

/** A big − number + with its picture and word: green "Good", red "Broken". */
function QtyField({ label, icon, colour, value, max, onChange }: { label: string; icon: IconName; colour: string; value: number; max: number; onChange: (n: number) => void }) {
  const set = (n: number) => onChange(Math.max(0, Math.min(max, n)));
  const button = (sign: "−" | "+", next: number, blocked: boolean) => (
    <ButtonBase focusRipple aria-label={`${label} ${sign}1`} disabled={blocked} onClick={() => set(next)} sx={{ width: 44, height: 48, flexShrink: 0, fontSize: 24, fontWeight: 800, borderRadius: "10px", "&.Mui-disabled": { opacity: 0.3 }, ...ring }}>
      {sign}
    </ButtonBase>
  );
  return (
    <Box sx={{ minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: "4px", p: "6px", borderRadius: "12px", border: "2px solid", borderColor: value > 0 ? colour : "divider" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: "5px", color: colour, fontWeight: 800, fontSize: 14 }}>
        <Icon name={icon} size={22} />
        {label}
      </Box>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", bgcolor: "surface.muted", borderRadius: "10px", width: "100%" }}>
        {button("−", value - 1, value <= 0)}
        <NumberInput
          value={value}
          onChange={(n) => set(n === "" ? 0 : n)}
          min={0}
          max={max}
          emptyAsZeroOnBlur
          size="small"
          aria-label={label}
          slotProps={{ htmlInput: { "aria-label": label, style: { textAlign: "center", fontWeight: 800, fontSize: 22, fontVariantNumeric: "tabular-nums", padding: "8px 0" } } }}
          sx={{ flex: 1, minWidth: 36, maxWidth: 70, "& fieldset": { border: "none" } }}
        />
        {button("+", value + 1, value >= max)}
      </Box>
    </Box>
  );
}

export function HandoverLineCard({ line, daysLate, lateFee, early, onChange, shownName, imageUrl, seed }: Props) {
  const { t } = useTranslation();
  // Damaged machines go to the repair queue, so without Maintenance there's nowhere for them to go.
  const canMarkDamaged = useFeature("maintenance");
  const tracked = line.track_overdue !== false;
  const isWaived = line._orig_tracked && !tracked;
  const isLate = daysLate > 0;
  const name = shownName || line.equipment_name;

  // Good and broken together are never more than what is outside: raising one lowers the other.
  const setGood = (n: number) => onChange({ good_qty: n, defective_qty: Math.min(line.defective_qty, line.remaining_qty - n) });
  const setBroken = (n: number) => onChange({ defective_qty: n, good_qty: Math.min(line.good_qty, line.remaining_qty - n) });

  const feeWords = isLate
    ? line.open_ended
      ? t("invoices.ReturnSettlementDialog.dExtraRs", { days: daysLate, fee: lateFee.toLocaleString() })
      : t("invoices.ReturnSettlementDialog.dLateRs", { daysLate, lineLF: lateFee.toLocaleString() })
    : "";

  return (
    <Box data-testid="handover-line" sx={{ border: "1px solid", borderColor: isLate && !line.open_ended ? "var(--gg-bad, #B91C1C)" : "divider", borderRadius: "14px", p: "12px", display: "flex", flexDirection: "column", gap: "10px" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <MachinePicture name={line.equipment_name} imageUrl={imageUrl} seed={seed} size={56} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontSize: 17, fontWeight: 800, overflowWrap: "anywhere" }}>{name}</Typography>
          <Typography sx={{ fontSize: 14, fontWeight: 800, color: "var(--gg-warn, #B45309)", fontVariantNumeric: "tabular-nums" }}>
            {t("invoices.status3.outside")} {line.remaining_qty}
            {line.borrow_qty > line.remaining_qty ? ` / ${line.borrow_qty}` : ""}
          </Typography>
          {tracked && line.expected_return && !isLate && (
            <Typography sx={{ fontSize: 13, color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>
              {t("orders.ledger.dueOn", { date: formatDisplayDate(line.expected_return) })}
            </Typography>
          )}
          {line.open_ended && <Typography sx={{ fontSize: 13, color: "text.secondary" }}>{t("orders.ledger.noDueDate")}</Typography>}
        </Box>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: canMarkDamaged ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)", gap: "8px" }}>
        <QtyField label={t("invoices.billWindow.good")} icon="ok" colour="var(--gg-good, #047857)" value={line.good_qty} max={line.remaining_qty} onChange={setGood} />
        {canMarkDamaged && <QtyField label={t("invoices.billWindow.broken")} icon="broke" colour="var(--gg-bad, #B91C1C)" value={line.defective_qty} max={line.remaining_qty} onChange={setBroken} />}
      </Box>

      {early && (
        <Box data-testid="line-early" sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, p: "8px 10px", borderRadius: "10px", bgcolor: "surface.muted", fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
          <Box component="span" sx={{ fontSize: 14 }}>{t("invoices.handover.agreedUsed", { agreed: early.agreed_days, used: early.used_days })}</Box>
          <Box component="span" sx={{ fontSize: 17, color: "var(--gg-good, #047857)", whiteSpace: "nowrap" }}>−{early.credit.toLocaleString()}</Box>
        </Box>
      )}

      {(isLate || isWaived) && (
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
          {isLate ? (
            <Box data-testid="line-fee" role="img" aria-label={feeWords} title={feeWords} sx={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 800, fontSize: 17, color: line.open_ended ? "text.primary" : "var(--gg-bad, #B91C1C)", fontVariantNumeric: "tabular-nums" }}>
              <Icon name="clock" size={20} />
              {lateFee.toLocaleString()}
            </Box>
          ) : (
            <Typography sx={{ fontSize: 14, fontWeight: 700, color: "var(--gg-warn, #B45309)" }}>{t("invoices.ReturnSettlementDialog.lateFeesWaived")}</Typography>
          )}
          {((isLate && !line.open_ended) || isWaived) && line._orig_tracked && (
            <ButtonBase focusRipple onClick={() => onChange({ track_overdue: isWaived })} sx={{ minHeight: 44, px: "10px", borderRadius: "8px", bgcolor: "surface.muted", fontWeight: 700, fontSize: 13, gap: "6px", ...ring }}>
              <Icon name="cut" size={18} />
              {isWaived ? t("invoices.ReturnSettlementDialog.restoreLateFees") : t("invoices.ReturnSettlementDialog.waiveLateFees")}
            </ButtonBase>
          )}
        </Box>
      )}
    </Box>
  );
}
