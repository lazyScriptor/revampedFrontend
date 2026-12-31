import type { ReactNode } from "react";
import { Box, ButtonBase, IconButton, Tooltip, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon, METHOD_ICONS, type IconName } from "@/components/ui/pictures";
import { useActivitySettings } from "@/features/activity/hooks/useActivityHooks";
import { invoiceTotals } from "@/features/invoices/lib/invoiceTotals";
import { moneyState } from "@/features/invoices/lib/invoiceStatus";
import type { PaymentMethod } from "@/features/invoices/lib/paymentMethods";
import { heldDocumentLabelKey, resolveHeldDocument, type HeldDocumentType } from "@/features/invoices/components/visual/heldDocument";
import { resolveReasonLabel } from "@/features/invoices/components/visual/reasonLabel";
import { documentFacts, paidTotal, paymentRows, type PaymentRow } from "./model";
import { formatWhen } from "./formatWhen";
import { CARD, GREEN, Meta, RED, rs, Section } from "./parts";

const Row = ({ label, value, testId, colour }: { label: ReactNode; value: ReactNode; testId: string; colour?: string }) => (
  <Box data-testid={testId} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", fontWeight: 700, color: colour || "text.secondary" }}>
    <span>{label}</span>
    <Box component="b" sx={{ fontSize: 18, color: colour || "text.primary" }}>{value}</Box>
  </Box>
);

export function Money({ invoice }: { invoice: any }) {
  const { t, i18n } = useTranslation();
  const { data: settings } = useActivitySettings();
  const totals = invoiceTotals(invoice);
  const saleOnly = invoice.bill_kind === "sale";
  const rent = totals.mixed ? totals.rent : saleOnly ? 0 : totals.subTotal;
  const goods = totals.mixed ? totals.items : saleOnly ? totals.subTotal : 0;
  const paid = paidTotal(invoice);
  const { state, amount } = moneyState(totals.total, paid);
  const reason =
    totals.discount > 0 && (invoice.discount_reason_key || invoice.discount_reason_label)
      ? resolveReasonLabel(invoice.discount_reason_key, "discount", settings, i18n.language, invoice.discount_reason_label)
      : "";
  const reasonText = [reason, totals.discount > 0 ? invoice.discount_reason_note : ""].filter(Boolean).join(" — ");
  const share = totals.total > 0 ? Math.max(0, Math.min(100, (paid / totals.total) * 100)) : 100;
  const status = state === "owes" ? t("invoices.billWindow.owes") : state === "refund" ? t("invoices.billWindow.refund") : t("invoices.billWindow.allPaid");
  const colour = state === "settled" ? GREEN : RED;

  return (
    <Section icon="cash" title={t("invoices.billWindow.money")}>
      <Box data-testid="bill-money" sx={{ borderRadius: "14px", bgcolor: "surface.muted", px: "14px", py: "12px", fontVariantNumeric: "tabular-nums", display: "flex", flexDirection: "column", gap: "2px" }}>
        {rent > 0 && <Row testId="totals-rent" label={t("invoices.billWindow.rent")} value={rs(rent)} />}
        {goods > 0 && <Row testId="totals-items" label={t("invoices.billWindow.goods")} value={rs(goods)} />}
        {totals.hardware > 0 && <Row testId="totals-hardware" label={t("invoices.hardware.short")} value={rs(totals.hardware)} />}
        {totals.lateFees > 0 && <Row testId="totals-late" colour={RED} label={t("invoices.billWindow.lateFee")} value={rs(totals.lateFees)} />}
        {totals.transport > 0 && <Row testId="totals-transport" label={t("invoices.billWindow.transport")} value={rs(totals.transport)} />}
        {totals.discount > 0 && <Row testId="totals-discount" label={t("invoices.billWindow.discount")} value={`−${rs(totals.discount)}`} />}
        {reasonText && <Typography sx={{ fontSize: 13, color: "text.secondary", textAlign: "right" }}>{reasonText}</Typography>}
        {totals.returned > 0 && <Row testId="totals-returned" label={t("retail.returns.returnedRow")} value={`−${rs(totals.returned)}`} />}
        <Box data-testid="totals-total" sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", fontWeight: 700, color: "text.secondary" }}>
          <span>{t("invoices.billWindow.total")}</span>
          <Box component="b" sx={{ fontSize: 33, letterSpacing: "-.02em", color: "text.primary", lineHeight: 1.15 }}>{rs(totals.total)}</Box>
        </Box>
        <Row testId="totals-paid" label={t("invoices.billWindow.paid")} value={rs(paid)} />
        <Box aria-hidden="true" sx={{ height: 9, borderRadius: "5px", bgcolor: "background.paper", overflow: "hidden", my: "6px" }}>
          <Box sx={{ height: "100%", width: `${share}%`, bgcolor: GREEN }} />
        </Box>
        <Box data-testid="totals-balance" data-state={state} sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: colour, fontSize: 18, fontWeight: 800 }}>
          <span>{status}</span>
          {state === "settled" ? <Icon name="ok" /> : <span>{rs(amount)}</span>}
        </Box>
      </Box>
    </Section>
  );
}

export const useMethodName = () => {
  const { t } = useTranslation();
  return (method: string) => {
    const names: Record<string, string> = {
      Cash: t("pictures.cash"),
      Card: t("pictures.card"),
      Transfer: t("pictures.bank"),
      Cheque: t("pictures.cheque"),
      WalletDeposit: t("invoices.billWindow.wallet"),
    };
    return names[method] || method;
  };
};

export const methodIcon = (method: string): IconName => (method === "WalletDeposit" ? "wallet" : METHOD_ICONS[method as PaymentMethod] || "cash");

export const useKindName = () => {
  const { t } = useTranslation();
  return (p: PaymentRow) => (p.refund ? t("invoices.billWindow.givenBack") : p.advance ? t("invoices.billWindow.advance") : t("invoices.billWindow.payment"));
};

export const signed = (amount: number) => `${amount < 0 ? "−" : "+"}${rs(Math.abs(amount))}`;

export interface PaymentActions {
  /** Cancel a valid payment. */
  onCancel?: (row: PaymentRow) => void;
  /** Bring a cancelled payment back. */
  onUndo?: (row: PaymentRow) => void;
}

export function Payments({ invoice, onCancel, onUndo }: { invoice: any } & PaymentActions) {
  const { t, i18n } = useTranslation();
  const si = i18n.language?.startsWith("si");
  const methodName = useMethodName();
  const kindName = useKindName();
  const when = (v: unknown) => formatWhen(v, i18n.language);
  const rows = paymentRows(invoice);
  if (rows.length === 0) return null;
  return (
    <Section icon="card" title={t("invoices.billWindow.payments")}>
      {rows.map((p) => (
        <Box key={p.id} data-testid="bill-payment" data-voided={p.voided ? "true" : undefined} sx={{ display: "flex", gap: "10px", borderTop: "1px solid", borderColor: "divider", pt: "10px", color: p.voided ? "text.secondary" : "text.primary" }}>
          <Box sx={{ color: "text.secondary", mt: "1px" }}>
            <Icon name={methodIcon(p.method)} size={21} />
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, fontWeight: 700, textDecoration: p.voided ? "line-through" : "none", fontVariantNumeric: "tabular-nums" }}>
              <span>{[methodName(p.method), kindName(p)].filter(Boolean).join(" · ")}</span>
              <Box component="b" sx={{ whiteSpace: "nowrap", color: p.voided ? "inherit" : p.refund ? RED : GREEN }}>{signed(p.amount)}</Box>
            </Box>
            <Meta parts={[when(p.at), p.by && `${p.refund ? t("invoices.billWindow.givenBy") : t("invoices.billWindow.receivedBy")}: ${p.by}`]} />
            {p.enteredAt && <Meta parts={[`${t("invoices.billWindow.entered")} ${when(p.enteredAt)}`]} />}
            {p.voided && (
              <Meta parts={[<b key="c">{t("invoices.billWindow.cancelled")}</b>, when(p.voidedAt), p.cancelledBy, (si && p.reason.si) || p.reason.en, p.reason.note]} />
            )}
            {p.restoredAt && (
              <Meta parts={[<b key="r">{t("invoices.pay.restored")}</b>, when(p.restoredAt), p.restoredBy && `${t("invoices.pay.approvedBy")}: ${p.restoredBy}`]} />
            )}
          </Box>
          {onCancel && !p.voided && p.paymentId && (
            <Tooltip title={t("invoices.pay.cancelThis")}>
              <IconButton aria-label={`${t("invoices.pay.cancelThis")} ${signed(p.amount)}`} onClick={() => onCancel(p)} sx={{ width: 44, height: 44, flexShrink: 0 }}>
                <Icon name="x" size={18} />
              </IconButton>
            </Tooltip>
          )}
          {onUndo && p.voided && p.paymentId && p.cancelledByPerson && (
            <ButtonBase focusRipple aria-label={`${t("invoices.pay.undo")} ${signed(p.amount)}`} onClick={() => onUndo(p)} sx={{ minWidth: 44, height: 44, px: "10px", gap: "5px", borderRadius: "8px", bgcolor: "surface.muted", color: "text.primary", fontWeight: 700, fontSize: 13, flexShrink: 0 }}>
              <Icon name="undo" size={18} />
              {t("invoices.pay.undo")}
            </ButtonBase>
          )}
        </Box>
      ))}
    </Section>
  );
}

export const DOC_ICONS: Record<NonNullable<HeldDocumentType>, IconName> = { nic: "nic", driving_licence: "lic", passport: "pass" };

export function KeptDocument({ invoice }: { invoice: any }) {
  const { t, i18n } = useTranslation();
  const when = (v: unknown) => formatWhen(v, i18n.language);
  const { type, held, returnedAt } = resolveHeldDocument(invoice);
  if (!type) return null;
  const facts = documentFacts(invoice);
  const name = t(heldDocumentLabelKey(type));
  return (
    <Section icon={DOC_ICONS[type]} title={t("invoices.billWindow.kept")}>
      <Box data-testid="bill-document" sx={{ ...CARD, display: "flex", alignItems: "center", gap: "12px" }}>
        <Icon name={DOC_ICONS[type]} size={34} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 700 }}>{name}</Typography>
          <Meta parts={[facts.takenAt && `${t("invoices.billWindow.kept")}: ${when(facts.takenAt)}`, facts.takenBy]} />
          {!held && (
            <Meta
              parts={[
                <Box component="b" key="b" sx={{ color: GREEN }}>
                  {t("invoices.billWindow.givenBack")}
                  {returnedAt ? `: ${when(returnedAt)}` : ""}
                </Box>,
                facts.returnedBy,
              ]}
            />
          )}
        </Box>
      </Box>
    </Section>
  );
}
