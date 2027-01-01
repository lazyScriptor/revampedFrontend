import { onPaper } from "@/features/season/LookArea";
import { useMemo, useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  GlobalStyles,
  IconButton,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { formatDisplayDate } from "@/lib/dates";
import type { SavedSettlement } from "../types";
import { MONO, NUM, billNo, fmtLkr, machineName } from "../lib/format";
import { changeLabel } from "../lib/changeLabel";

interface SettlementReceiptDialogProps {
  open: boolean;
  onClose: () => void;
  settlement: SavedSettlement | null;
}

/** The WhatsApp message: the same before → after as the receipt, from the normalised reply. */
export function buildSettlementWhatsAppText(s: SavedSettlement, t: TFunction, lang: "en" | "si" = "en"): string {
  const o = { lng: lang };
  const lines: string[] = [];
  lines.push(`*${t("settlement.receipt.header", o)} #S-${s.settlement_id}*`);
  lines.push(`${s.customer_name} · ${formatDisplayDate(s.settled_at)}`);
  lines.push("");
  lines.push(`${t("settlement.receipt.owed", o)} ~${fmtLkr(s.totals.owed_before, lang)}~ → *${fmtLkr(s.totals.owed_after, lang)}*`);
  if (s.totals.machines_out_before !== s.totals.machines_out_after) {
    lines.push(`${t("settlement.receipt.machinesOut", o)} ~${s.totals.machines_out_before}~ → *${s.totals.machines_out_after}*`);
  }
  lines.push("");
  for (const b of s.bills.filter((x) => x.changed)) {
    lines.push(`• *${billNo(b.invoice_id)}* ~${fmtLkr(b.before.balance, lang)}~ → *${fmtLkr(b.after.balance, lang)}*`);
    for (const c of b.changes) lines.push(`   - ${changeLabel(t, c, lang)}`);
    for (const l of b.lines.filter((x) => x.returned_qty > 0)) {
      lines.push(`   - ${machineName(l, lang)}: ${t("settlement.paper.outFromTo", { ...o, from: l.out_before, to: l.out_after })}`);
    }
  }
  if (s.totals.give_back > 0) lines.push("", t("settlement.receipt.toGiveBack", { ...o, amount: fmtLkr(s.totals.give_back, lang) }));
  if (s.totals.leftover_amount > 0) {
    lines.push("");
    lines.push(
      s.totals.leftover_mode === "credit"
        ? t("settlement.receipt.keptCredit", { ...o, amount: fmtLkr(s.totals.leftover_amount, lang) })
        : t("settlement.receipt.changeGiven", { ...o, amount: fmtLkr(s.totals.leftover_amount, lang) }),
    );
  }
  return lines.join("\n");
}

export function openWhatsApp(phone: string | null | undefined, text: string) {
  const digits = String(phone || "").replace(/\D/g, "");
  const normalized = digits.startsWith("0") ? `94${digits.slice(1)}` : digits;
  const url = normalized ? `https://wa.me/${normalized}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

export const SettlementReceiptDialog = onPaper(function SettlementReceiptDialog({ open, onClose, settlement }: SettlementReceiptDialogProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [lang, setLang] = useState<"en" | "si">(i18n.language?.startsWith("si") ? "si" : "en");
  const changed = useMemo(() => (settlement?.bills ?? []).filter((b) => b.changed), [settlement]);
  if (!settlement) return null;
  const o = { lng: lang };
  const s = settlement;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth fullScreen={isMobile} slotProps={{ paper: { sx: { borderRadius: isMobile ? 0 : "12px" } } }}>
      {/* Print only the receipt, not the page behind the dialog. */}
      {open && (
        <GlobalStyles
          styles={{
            "@media print": {
              "body *": { visibility: "hidden !important" },
              "#printable-settlement-receipt, #printable-settlement-receipt *": { visibility: "visible !important" },
              "#printable-settlement-receipt": {
                position: "fixed !important",
                left: "0 !important",
                top: "0 !important",
                width: "72mm !important",
                margin: "0 !important",
                boxShadow: "none !important",
                border: "0 !important",
              },
              "@page": { margin: "4mm" },
            },
          }}
        />
      )}
      <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, fontWeight: 700, fontSize: 17 }}>
        {t("settlement.receipt.title", { id: s.settlement_id })}
        <IconButton size="small" onClick={onClose} aria-label={t("settlement.receipt.close")}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        <ToggleButtonGroup size="small" exclusive value={lang} onChange={(_, v) => v && setLang(v)} sx={{ alignSelf: "flex-start" }}>
          <ToggleButton value="en">English</ToggleButton>
          <ToggleButton value="si">සිංහල</ToggleButton>
        </ToggleButtonGroup>

        <Box
          id="printable-settlement-receipt"
          data-testid="settlement-receipt-preview"
          sx={{ p: 2, mx: "auto", width: "100%", maxWidth: 320, bgcolor: "#ffffff", color: "#0f172a", border: 1, borderColor: "divider", fontFamily: MONO, fontSize: 12.5, lineHeight: 1.5, ...NUM }}
        >
          <Typography sx={{ fontWeight: 700, textAlign: "center", fontFamily: "inherit", fontSize: 13 }}>
            {t("settlement.receipt.header", o)} #S-{s.settlement_id}
          </Typography>
          <Typography sx={{ textAlign: "center", color: "#475569", fontFamily: "inherit", fontSize: 12.5 }}>
            {s.customer_name} · {formatDisplayDate(s.settled_at)}
          </Typography>
          <Divider sx={{ my: 1, borderColor: "#0f172a" }} />
          <Row label={t("settlement.receipt.owed", o)} was={fmtLkr(s.totals.owed_before, lang)} now={fmtLkr(s.totals.owed_after, lang)} />
          {s.totals.machines_out_before !== s.totals.machines_out_after && (
            <Row label={t("settlement.receipt.machinesOut", o)} was={String(s.totals.machines_out_before)} now={String(s.totals.machines_out_after)} />
          )}
          <Divider sx={{ my: 1, borderStyle: "dashed" }} />
          {changed.map((b) => (
            <Box key={b.invoice_id} sx={{ pb: 1, mb: 1, borderBottom: "1px dashed #cbd5e1" }}>
              <Row label={billNo(b.invoice_id)} was={fmtLkr(b.before.balance, lang)} now={fmtLkr(b.after.balance, lang)} bold />
              {b.changes.map((c, i) => (
                <div key={i}>· {changeLabel(t, c, lang)}</div>
              ))}
              {b.lines
                .filter((l) => l.returned_qty > 0)
                .map((l) => (
                  <div key={l.line_id}>
                    · {machineName(l, lang)}: {t("settlement.paper.outFromTo", { ...o, from: l.out_before, to: l.out_after })}
                  </div>
                ))}
            </Box>
          ))}
          {s.totals.give_back > 0 && <div>{t("settlement.receipt.toGiveBack", { ...o, amount: fmtLkr(s.totals.give_back, lang) })}</div>}
          {s.totals.leftover_amount > 0 && (
            <div>
              {s.totals.leftover_mode === "credit"
                ? t("settlement.receipt.keptCredit", { ...o, amount: fmtLkr(s.totals.leftover_amount, lang) })
                : t("settlement.receipt.changeGiven", { ...o, amount: fmtLkr(s.totals.leftover_amount, lang) })}
            </div>
          )}
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 2.5, py: 1.5 }}>
        <Button onClick={onClose}>{t("settlement.receipt.close")}</Button>
        <Button variant="contained" onClick={() => window.print()} data-testid="settlement-print-btn">
          {t("settlement.receipt.print")}
        </Button>
      </DialogActions>
    </Dialog>
  );
});

function Row({ label, was, now, bold = false }: { label: string; was: string; now: string; bold?: boolean }) {
  return (
    <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, fontWeight: bold ? 700 : 400 }}>
      <span>{label}</span>
      <span>
        {was !== now && <span style={{ textDecoration: "line-through", color: "#64748b", marginRight: 6 }}>{was}</span>}
        <strong>{now}</strong>
      </span>
    </Box>
  );
}
