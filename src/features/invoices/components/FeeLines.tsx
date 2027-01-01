import { useState } from "react";
import { Box, Button, ButtonBase, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { MoneyInput, NoteButtons } from "@/components/ui/pictures";
import { ReasonChips, isReasonValid } from "@/components/ui/ReasonChips";
import type { ReasonValue } from "@/features/activity/types";
import { formatWhen } from "./billWindow/formatWhen";

const num = { fontVariantNumeric: "tabular-nums" } as const;
export type FeeKind = "discount" | "transport";
export interface FeeLine {
  id: number;
  kind: FeeKind;
  change: number;
  before: number;
  after: number;
  reason: { key: string; note?: string | null; label_en?: string; label_si?: string } | null;
  at: string;
  by: string | null;
}

/** Everything added to or taken off one amount, for the shop only. The customer's bill shows the total. */
export function FeeLineList({ lines, kind }: { lines: FeeLine[]; kind: FeeKind }) {
  const { t, i18n } = useTranslation();
  const own = lines.filter((l) => l.kind === kind);
  if (!own.length) return null;
  const si = i18n.language?.startsWith("si");
  return (
    <Box component="ul" data-testid={`fee-lines-${kind}`} sx={{ m: 0, p: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "6px" }}>
      <Box component="li" sx={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "text.secondary", ...num }}>
        <span>{t("invoices.feeLines.first")}</span>
        <b>{own[0].before.toLocaleString()}</b>
      </Box>
      {own.map((l) => (
        <Box component="li" key={l.id} sx={{ display: "flex", justifyContent: "space-between", gap: 1, fontSize: 13, ...num }}>
          <Box component="span" sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
            {[l.reason?.note || (si ? l.reason?.label_si : l.reason?.label_en), l.by, formatWhen(l.at, i18n.language)].filter(Boolean).join(" · ")}
          </Box>
          <b style={{ whiteSpace: "nowrap" }}>{`${l.change > 0 ? "+" : "−"}${Math.abs(l.change).toLocaleString()}`}</b>
        </Box>
      ))}
    </Box>
  );
}

/** Add to an amount, or take some off, always with a reason. What was there before is never typed over. */
export function FeeLineEditor({ kind, label, current, lines, busy, onCancel, onSave }: {
  kind: FeeKind;
  label: string;
  current: number;
  lines: FeeLine[];
  busy: boolean;
  onCancel: () => void;
  onSave: (line: { kind: FeeKind; change: number; reason: ReasonValue }) => void;
}) {
  const { t } = useTranslation();
  const [way, setWay] = useState<1 | -1>(1);
  const [amount, setAmount] = useState(0);
  const [reason, setReason] = useState<ReasonValue | null>(null);
  const after = current + way * amount;
  const tooMuch = after < 0;
  const ok = amount > 0 && !tooMuch && isReasonValid(reason, true);

  return (
    <Box data-testid={`fee-line-editor-${kind}`} sx={{ display: "flex", flexDirection: "column", gap: "9px" }}>
      <FeeLineList lines={lines} kind={kind} />
      <Box role="group" aria-label={label} sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
        {([1, -1] as const).map((w) => (
          <ButtonBase
            key={w}
            focusRipple
            aria-pressed={way === w}
            disabled={w === -1 && current <= 0}
            onClick={() => setWay(w)}
            sx={{ minHeight: 50, gap: "8px", borderRadius: "12px", border: "2px solid", borderColor: way === w ? "text.primary" : "divider", bgcolor: way === w ? "surface.muted" : "transparent", fontWeight: 800, fontSize: 15, "&.Mui-disabled": { opacity: 0.45 }, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: "2px" } }}
          >
            <Box component="span" aria-hidden sx={{ fontSize: 22, lineHeight: 1 }}>{w > 0 ? "+" : "−"}</Box>
            {t(w > 0 ? "invoices.feeLines.add" : "invoices.feeLines.takeOff")}
          </ButtonBase>
        ))}
      </Box>
      <MoneyInput label={label} value={amount} onChange={setAmount} />
      <NoteButtons onAdd={(n) => setAmount((a) => a + n)} />
      <Typography data-testid="fee-line-after" role={tooMuch ? "alert" : undefined} sx={{ fontSize: 14, fontWeight: 700, color: tooMuch ? "error.main" : "text.primary", ...num }}>
        {tooMuch ? t("invoices.feeLines.tooMuch", { amount: current.toLocaleString() }) : t("invoices.feeLines.newTotal", { label, before: current.toLocaleString(), after: after.toLocaleString() })}
      </Typography>
      <ReasonChips list="discount" value={reason} onChange={setReason} required error={amount > 0 && !isReasonValid(reason, true)} />
      <Box sx={{ display: "flex", gap: 1, justifyContent: "flex-end" }}>
        <Button color="inherit" onClick={onCancel} sx={{ minHeight: 44, fontWeight: 600 }}>{t("common.cancel")}</Button>
        <Button variant="contained" disableElevation disabled={busy || !ok} onClick={() => reason && onSave({ kind, change: way * amount, reason })} sx={{ minHeight: 44, fontWeight: 700 }}>
          {t("common.save")}
        </Button>
      </Box>
    </Box>
  );
}
