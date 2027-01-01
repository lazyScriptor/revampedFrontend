import { useMemo, useState } from "react";
import { Alert, Box, Button, Checkbox, CircularProgress, FormControlLabel, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import type { PreviewBill, SavedSettlement, SettlementPreview } from "../types";
import { BillPaper, Highlight } from "./paper/BillPaper";
import { Desk, Dock, Quiet, paperFromPreviewBill } from "./parts";
import type { SettledOpenBill } from "./SettlementBillsStep";
import { NUM, billNo, fmtAmount, fmtLkr, methodLabel } from "../lib/format";

interface SettlementReviewStepProps {
  preview: SettlementPreview | null;
  saved: SavedSettlement | null;
  /** Bills whose figures moved in a 409 reply, with words for what changed. */
  moved: Record<number, string>;
  ageDays: Record<number, number>;
  isSaving: boolean;
  canSave: boolean;
  blockedReason?: string | null;
  saveError?: string | null;
  onSave: () => void;
  onOpenReceipt: () => void;
  onWhatsApp: () => void;
  onCloseBills: (ids: number[], releaseIdCard: boolean) => void;
  isClosing: boolean;
  completedIds: number[];
  settledOpenBills: SettledOpenBill[];
  onCloseSettledBill: (b: SettledOpenBill) => void;
  onNextCustomer: () => void;
  onAnother: () => void;
}

export function SettlementReviewStep(p: SettlementReviewStepProps) {
  const { t, i18n } = useTranslation();
  const [showUnchanged, setShowUnchanged] = useState(false);
  const [giveBackId, setGiveBackId] = useState(true);
  const data: SettlementPreview | null = p.saved ?? p.preview;

  const received = useMemo(() => {
    const byMethod = new Map<string, number>();
    for (const b of data?.bills ?? []) for (const a of b.allocations) byMethod.set(a.is_wallet ? "WalletDeposit" : a.method, (byMethod.get(a.is_wallet ? "WalletDeposit" : a.method) ?? 0) + a.amount);
    return byMethod;
  }, [data]);

  if (!data) {
    return (
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2, flex: 1 }}>
        <Typography sx={{ color: "text.secondary", py: 4 }}>{p.blockedReason || t("settlement.review.waiting")}</Typography>
      </Box>
    );
  }

  const changed = data.bills.filter((b) => b.changed);
  const unchanged = data.bills.filter((b) => !b.changed);
  const totalIn = data.totals.payment_total + data.totals.wallet_used;
  const leftover = data.totals.leftover_amount;
  const closeable = p.saved ? p.saved.bills.filter((b) => b.ready_to_close && !p.completedIds.includes(b.invoice_id)) : [];
  const closeHoldsId = closeable.some((b) => b.id_card_held);

  const paper = (b: PreviewBill) => (
    <BillPaper
      key={b.invoice_id}
      mode="review"
      testId={`review-bill-card-${b.invoice_id}`}
      model={paperFromPreviewBill(b, i18n.language, {
        ageDays: p.ageDays[b.invoice_id] ?? null,
        discountReason: i18n.language.startsWith("si") ? b.discount_reason_si : b.discount_reason_en,
      })}
      today={b.payment_applied}
      was={{ total: b.before.total, owed: b.before.balance, discount: b.before.discount, late: 0 }}
      moved={Boolean(p.moved[b.invoice_id])}
    />
  );

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75, flex: 1 }}>
      {/* Ledger strip between two rules */}
      <Box
        data-testid="settlement-ledger"
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(auto-fit, minmax(180px, 1fr))" },
          borderBlock: 1,
          borderColor: "text.primary",
          py: 1.5,
          px: 0.25,
          gap: { xs: "10px 16px", sm: "8px 28px" },
          mt: 0.5,
        }}
      >
        <Ledger label={t("settlement.review.owed")}>
          {data.totals.owed_before !== data.totals.owed_after ? (
            <>
              <Box component="span" sx={{ textDecoration: "line-through", color: "text.secondary", fontWeight: 400, mr: 0.75, fontSize: 16 }}>
                {fmtAmount(data.totals.owed_before)}
              </Box>
              <Highlight>{fmtAmount(data.totals.owed_after)}</Highlight>
            </>
          ) : (
            fmtAmount(data.totals.owed_after)
          )}
        </Ledger>
        <Ledger
          label={t("settlement.review.received")}
          note={[...received.entries()].map(([m, a]) => `${methodLabel(t, m)} ${fmtAmount(a)}`).join(" · ")}
        >
          {fmtLkr(totalIn)}
        </Ledger>
        <Ledger label={t("settlement.review.machinesOut")}>
          {data.totals.machines_out_before !== data.totals.machines_out_after
            ? `${data.totals.machines_out_before} → ${data.totals.machines_out_after}`
            : data.totals.machines_out_after}
        </Ledger>
        {data.totals.give_back > 0 && (
          <Ledger label={t("settlement.review.giveBack")} note={t("settlement.review.giveBackHow")} testId="settlement-ledger-give-back">
            <Highlight>{fmtLkr(data.totals.give_back)}</Highlight>
          </Ledger>
        )}
        {leftover > 0 && (
          <Ledger label={data.totals.leftover_mode === "credit" ? t("settlement.review.keptCredit") : t("settlement.review.changeToGive")} testId="settlement-ledger-change">
            {fmtLkr(leftover)}
          </Ledger>
        )}
      </Box>

      {Object.keys(p.moved).length > 0 && !p.saved && (
        <Alert severity="warning" data-testid="settlement-conflict-alert" sx={{ "& .MuiAlert-message": { width: "100%" } }}>
          <Typography sx={{ fontWeight: 600, fontSize: 14 }}>{t("settlement.review.changedTitle")}</Typography>
          {Object.entries(p.moved).map(([id, words]) => (
            <Typography key={id} sx={{ fontSize: 14, ...NUM }}>
              {words}
            </Typography>
          ))}
        </Alert>
      )}
      {p.saved && (
        <Alert severity="success" data-testid="settlement-saved-alert">
          {t("settlement.review.saved", { id: p.saved.settlement_id })}
        </Alert>
      )}

      {changed.length === 0 ? (
        <Typography sx={{ color: "text.secondary", py: 2 }} data-testid="settlement-nothing-changed">
          {t("settlement.review.nothingChanges")}
        </Typography>
      ) : (
        <Desk testId="settlement-review-desk">{changed.map(paper)}</Desk>
      )}

      {unchanged.length > 0 && (
        <Quiet onClick={() => setShowUnchanged((v) => !v)} ariaExpanded={showUnchanged} sx={{ alignSelf: "flex-start" }} testId="settlement-toggle-unchanged">
          {showUnchanged ? t("settlement.review.hideUnchanged") : t("settlement.review.showUnchanged", { count: unchanged.length })}
        </Quiet>
      )}
      {showUnchanged && <Desk>{unchanged.map(paper)}</Desk>}

      {p.settledOpenBills.length > 0 && !p.saved && (
        <Box>
          {p.settledOpenBills.map((b) => (
            <Typography key={b.invoice_id} sx={{ fontSize: 14, color: "text.secondary" }}>
              {t("settlement.bills.paidAndReturned", { bill: billNo(b.invoice_id) })}{" "}
              <Quiet onClick={() => p.onCloseSettledBill(b)} disabled={p.isClosing} sx={{ py: 0 }}>
                {t("settlement.bills.closeBill")}
              </Quiet>
            </Typography>
          ))}
        </Box>
      )}

      {p.completedIds.length > 0 && (
        <Typography sx={{ fontSize: 14, color: "success.main" }} data-testid="settlement-closed-words">
          {t("settlement.review.closed", { count: p.completedIds.length })}
        </Typography>
      )}

      {p.saved ? (
        <Dock
          testId="settlement-after-save-dock"
          wrapActions
          actions={
            <>
              <Button variant="outlined" onClick={p.onOpenReceipt} data-testid="settlement-open-receipt-btn">
                {t("settlement.review.receipt")}
              </Button>
              <Button variant="outlined" onClick={p.onWhatsApp} data-testid="settlement-whatsapp-btn">
                {t("settlement.review.whatsapp")}
              </Button>
              <Button variant="outlined" onClick={p.onAnother} data-testid="settlement-another-btn">
                {t("settlement.review.another")}
              </Button>
              <Button variant={closeable.length ? "outlined" : "contained"} onClick={p.onNextCustomer} data-testid="settlement-next-customer-btn">
                {t("settlement.review.nextCustomer")}
              </Button>
            </>
          }
        >
          {closeable.length > 0 && (
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
              <Button
                variant="contained"
                onClick={() => p.onCloseBills(closeable.map((b) => b.invoice_id), closeHoldsId && giveBackId)}
                disabled={p.isClosing}
                data-testid="settlement-close-bills-btn"
              >
                {p.isClosing ? <CircularProgress size={18} color="inherit" /> : t("settlement.review.closeBills", { count: closeable.length })}
              </Button>
              {closeHoldsId && (
                <FormControlLabel
                  control={<Checkbox checked={giveBackId} onChange={(e) => setGiveBackId(e.target.checked)} data-testid="settlement-give-back-id" />}
                  label={<Typography sx={{ fontSize: 14 }}>{t("settlement.review.giveBackId")}</Typography>}
                />
              )}
            </Box>
          )}
        </Dock>
      ) : (
        <Dock
          testId="settlement-review-dock"
          actions={
            <Button
              variant="contained"
              onClick={p.onSave}
              disabled={!p.canSave || p.isSaving}
              data-testid="settlement-save-btn"
              sx={{ px: 3, py: 1.25, minWidth: 120 }}
            >
              {p.isSaving ? (
                <>
                  <CircularProgress size={18} color="inherit" sx={{ mr: 1 }} />
                  {t("settlement.review.saving")}
                </>
              ) : Object.keys(p.moved).length > 0 ? (
                t("settlement.review.saveNew")
              ) : (
                t("settlement.review.save")
              )}
            </Button>
          }
        >
          <Typography sx={{ fontSize: 14, color: "text.secondary" }}>
            {changed.length > 0 ? t("settlement.review.billsChange", { count: changed.length }) : t("settlement.review.noChangeYet")}
          </Typography>
          {(p.saveError || p.blockedReason) && (
            <Typography role="alert" sx={{ fontSize: 14, color: "error.main" }}>
              {p.saveError || p.blockedReason}
            </Typography>
          )}
        </Dock>
      )}
    </Box>
  );
}

function Ledger({ label, children, note, testId }: { label: string; children: React.ReactNode; note?: string; testId?: string }) {
  return (
    <Box data-testid={testId} sx={{ minWidth: 0 }}>
      <Typography component="span" sx={{ display: "block", fontSize: 13, color: "text.secondary" }}>
        {label}
      </Typography>
      <Typography component="b" sx={{ fontSize: { xs: 19, sm: 22 }, fontWeight: 700, letterSpacing: "-.02em", ...NUM }}>
        {children}
      </Typography>
      {note && <Typography sx={{ fontSize: 12.5, color: "text.secondary", ...NUM }}>{note}</Typography>}
    </Box>
  );
}
