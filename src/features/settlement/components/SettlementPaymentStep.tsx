import { useState, type DragEvent } from "react";
import {
  Box,
  Button,
  IconButton,
  InputBase,
  Menu,
  MenuItem,
  Popover,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  alpha,
  useTheme,
} from "@mui/material";
import MoreHorizIcon from "@mui/icons-material/MoreHoriz";
import { useTranslation } from "react-i18next";
import { tk } from "@/i18n/marker";
import { ReasonChips, isReasonValid } from "@/components/ui/ReasonChips";
import type { ReasonValue } from "@/features/activity/types";
import { todayLocalStr } from "@/lib/dates";
import type { LeftoverMode, PreviewBill, QueueRule, SettlementDiscountInput } from "../types";
import { BillPaper } from "./paper/BillPaper";
import { Desk, Dock, DockFigure, Quiet, paperFromPreviewBill } from "./parts";
import { NUM, PAYMENT_METHODS, billNo, fmtAmount, fmtLkr, groupTyping, methodLabel, parseAmount, shortDate } from "../lib/format";

const QUEUE_RULES: Record<QueueRule, string> = {
  returned_first: tk("settlement.queueRule.returned_first"),
  biggest_first: tk("settlement.queueRule.biggest_first"),
  split_evenly: tk("settlement.queueRule.split_evenly"),
};

export interface PaymentBillView {
  bill: PreviewBill;
  today: number;
  orderNo: number | null;
  ageDays: number | null;
}

export interface SecondMethod {
  method: string;
  amount: number;
}

interface SettlementPaymentStepProps {
  bills: PaymentBillView[];
  amount: number | null;
  onAmountChange: (n: number | null) => void;
  method: string;
  onMethodChange: (m: string) => void;
  second: SecondMethod | null;
  onSecondChange: (s: SecondMethod | null) => void;
  payDate: string;
  onPayDateChange: (d: string) => void;
  payDateReason: ReasonValue | null;
  onPayDateReasonChange: (r: ReasonValue | null) => void;
  owedTotal: number;
  onPayAll: () => void;
  credit: number;
  useWallet: boolean;
  onUseWalletChange: (v: boolean) => void;
  walletUsed: number;
  onTapBill: (invoiceId: number) => void;
  onBillToday: (invoiceId: number, amount: number | null) => void;
  onPayFirst: (invoiceId: number) => void;
  onReorder: (draggedId: number, targetId: number) => void;
  queueRule: QueueRule;
  onQueueRuleChange: (r: QueueRule) => void;
  discounts: Record<number, SettlementDiscountInput>;
  onDiscountChange: (invoiceId: number, d: SettlementDiscountInput | null) => void;
  canDiscount: boolean;
  onViewBill: (invoiceId: number) => void;
  toPay: number;
  leftAfter: number;
  change: number;
  leftoverMode: LeftoverMode;
  onLeftoverModeChange: (m: LeftoverMode) => void;
  error?: string | null;
  onCheck: () => void;
  checkDisabled: boolean;
}

export function SettlementPaymentStep(p: SettlementPaymentStepProps) {
  const { t, i18n } = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);
  const [dateOpen, setDateOpen] = useState(p.payDate !== todayLocalStr());
  const [menu, setMenu] = useState<{ anchor: HTMLElement; id: number } | null>(null);
  const [discountFor, setDiscountFor] = useState<{ anchor: HTMLElement; bill: PreviewBill } | null>(null);
  const [orderAnchor, setOrderAnchor] = useState<HTMLElement | null>(null);
  const [dragId, setDragId] = useState<number | null>(null);
  const backDated = p.payDate < todayLocalStr();

  const amountText = draft ?? (p.amount !== null && p.amount > 0 ? fmtAmount(p.amount) : "");

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75, flex: 1 }}>
      {/* Till: the one place money is typed */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "minmax(220px, auto) 1fr auto" },
          gap: { xs: 1.5, md: "12px 28px" },
          alignItems: "end",
          pt: 0.5,
        }}
      >
        <Box>
          <Typography component="label" htmlFor="settlement-amount" sx={{ display: "block", fontSize: 13, color: "text.secondary", mb: "2px" }}>
            {t("settlement.payment.amountLabel")}
          </Typography>
          <Box
            sx={{
              display: "flex",
              alignItems: "baseline",
              gap: 1,
              borderBottom: 2,
              borderColor: "text.primary",
              width: { xs: "100%", md: 270 },
              "&:focus-within": { borderColor: "primary.main" },
            }}
          >
            <Typography component="span" sx={{ fontSize: 20, color: "text.secondary" }}>
              {t("settlement.payment.rs")}
            </Typography>
            <InputBase
              id="settlement-amount"
              value={amountText}
              placeholder="0"
              onFocus={(e) => {
                setDraft(p.amount ? fmtAmount(p.amount) : "");
                requestAnimationFrame(() => e.target.select());
              }}
              onBlur={() => setDraft(null)}
              onChange={(e) => {
                // Group as they type (12,000), keeping the caret after the same digit.
                const el = e.target as HTMLInputElement;
                const g = groupTyping(el.value, el.selectionStart ?? el.value.length);
                setDraft(g.text);
                requestAnimationFrame(() => el.setSelectionRange?.(g.caret, g.caret));
                p.onAmountChange(parseAmount(g.text));
              }}
              slotProps={{ input: { inputMode: "decimal", autoComplete: "off", "aria-label": t("settlement.payment.amountAria") } }}
              sx={{
                flex: 1,
                "& input": {
                  fontSize: 40,
                  lineHeight: 1.15,
                  fontWeight: 700,
                  letterSpacing: "-.02em",
                  p: 0,
                  height: "auto",
                  ...NUM,
                  "&::placeholder": { color: "text.disabled", opacity: 1 },
                },
              }}
            />
          </Box>
        </Box>

        <Box sx={{ display: "grid", gap: 0.5, minWidth: 0 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
            <Segmented value={p.method} onChange={p.onMethodChange} label={t("settlement.payment.methodAria")} />
            {p.credit > 0 && (
              <Quiet onClick={() => p.onUseWalletChange(!p.useWallet)} testId="settlement-use-credit">
                {p.useWallet
                  ? t("settlement.payment.usingCredit", { amount: fmtLkr(p.walletUsed) })
                  : t("settlement.payment.useCredit", { amount: fmtLkr(p.credit) })}
              </Quiet>
            )}
          </Box>
          <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
            <Quiet onClick={() => setDateOpen((o) => !o)} ariaExpanded={dateOpen} testId="settlement-pay-date-toggle">
              {backDated ? t("settlement.payment.paidOn", { date: shortDate(p.payDate, i18n.language) }) : t("settlement.payment.today")}
            </Quiet>
            <Quiet
              onClick={() => p.onSecondChange(p.second ? null : { method: p.method === "Card" ? "Cash" : "Card", amount: 0 })}
              ariaExpanded={Boolean(p.second)}
              testId="settlement-second-method-toggle"
            >
              {p.second ? t("settlement.payment.removeSecond") : t("settlement.payment.addSecond")}
            </Quiet>
          </Box>
        </Box>

        <Button variant="outlined" onClick={p.onPayAll} disabled={p.owedTotal <= 0} data-testid="settlement-pay-all" sx={{ ...NUM, whiteSpace: "nowrap" }}>
          {t("settlement.payment.payAll", { amount: fmtLkr(p.owedTotal) })}
        </Button>
      </Box>

      {dateOpen && (
        <Box sx={{ display: "grid", gap: 1, maxWidth: 520 }}>
          <TextField
            type="date"
            size="small"
            label={t("settlement.payment.payDate")}
            value={p.payDate}
            onChange={(e) => p.onPayDateChange(e.target.value || todayLocalStr())}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: todayLocalStr(), "data-testid": "settlement-pay-date" } }}
            sx={{ maxWidth: 220 }}
          />
          {backDated && <ReasonChips list="backdate" value={p.payDateReason} onChange={p.onPayDateReasonChange} label={t("settlement.payment.backdateReason")} />}
        </Box>
      )}

      {p.second && (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }} data-testid="settlement-second-method">
          <Typography sx={{ fontSize: 14, color: "text.secondary" }}>{t("settlement.payment.ofWhich")}</Typography>
          <Segmented
            value={p.second.method}
            onChange={(m) => p.onSecondChange({ ...p.second!, method: m })}
            label={t("settlement.payment.secondMethodAria")}
            exclude={p.method}
          />
          <InputBase
            value={p.second.amount ? String(p.second.amount) : ""}
            placeholder="0"
            onChange={(e) => p.onSecondChange({ ...p.second!, amount: parseAmount(e.target.value) ?? 0 })}
            slotProps={{ input: { inputMode: "decimal", "aria-label": t("settlement.payment.secondAmountAria") } }}
            sx={{ width: 140, borderBottom: 1, borderColor: "text.primary", "& input": { fontSize: 18, fontWeight: 600, ...NUM } }}
          />
        </Box>
      )}

      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Typography sx={{ fontSize: 14, color: "text.secondary" }}>{t("settlement.payment.tapHint")}</Typography>
        <Box sx={{ flex: 1 }} />
        <Quiet onClick={(e) => setOrderAnchor(e.currentTarget)} testId="settlement-order-rule" ariaExpanded={Boolean(orderAnchor)}>
          {t("settlement.payment.order", { rule: t(QUEUE_RULES[p.queueRule]) })} ▾
        </Quiet>
        <Menu open={Boolean(orderAnchor)} anchorEl={orderAnchor} onClose={() => setOrderAnchor(null)}>
          {(["returned_first", "biggest_first", "split_evenly"] as QueueRule[]).map((r) => (
            <MenuItem
              key={r}
              selected={p.queueRule === r}
              onClick={() => {
                p.onQueueRuleChange(r);
                setOrderAnchor(null);
              }}
            >
              {t(QUEUE_RULES[r])}
            </MenuItem>
          ))}
        </Menu>
      </Box>

      {p.bills.length === 0 ? (
        <Desk sx={{ gridTemplateColumns: "1fr" }}>
          <Typography sx={{ color: "text.secondary", textAlign: "center", py: 4 }}>{t("settlement.payment.nothingOwed")}</Typography>
        </Desk>
      ) : (
        <Desk testId="settlement-payment-desk">
          {p.bills.map(({ bill, today, orderNo, ageDays }) => (
            <BillPaper
              key={bill.invoice_id}
              mode="payment"
              model={paperFromPreviewBill(bill, i18n.language, {
                ageDays,
                discountReason: i18n.language.startsWith("si") ? bill.discount_reason_si : bill.discount_reason_en,
              })}
              today={today}
              selectable
              onToggle={() => p.onTapBill(bill.invoice_id)}
              onTodayChange={(n) => p.onBillToday(bill.invoice_id, n)}
              orderNo={orderNo}
              onDiscountClick={
                p.canDiscount && p.discounts[bill.invoice_id] ? (el: HTMLElement) => setDiscountFor({ anchor: el, bill }) : undefined
              }
              draggable
              onDragStart={(e: DragEvent) => {
                if ((e.target as HTMLElement).closest("input")) return e.preventDefault();
                setDragId(bill.invoice_id);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e: DragEvent) => {
                if (dragId !== null) e.preventDefault();
              }}
              onDrop={(e: DragEvent) => {
                e.preventDefault();
                if (dragId !== null && dragId !== bill.invoice_id) p.onReorder(dragId, bill.invoice_id);
                setDragId(null);
              }}
              menu={
                <IconButton
                  size="small"
                  aria-label={t("settlement.payment.billMenu", { bill: billNo(bill.invoice_id) })}
                  onClick={(e) => setMenu({ anchor: e.currentTarget, id: bill.invoice_id })}
                  data-testid={`bill-menu-${bill.invoice_id}`}
                >
                  <MoreHorizIcon fontSize="small" />
                </IconButton>
              }
            />
          ))}
        </Desk>
      )}

      <Menu open={Boolean(menu)} anchorEl={menu?.anchor} onClose={() => setMenu(null)}>
        <MenuItem
          onClick={() => {
            if (menu) p.onPayFirst(menu.id);
            setMenu(null);
          }}
        >
          {t("settlement.payment.payFirst")}
        </MenuItem>
        {p.canDiscount && (
          <MenuItem
            data-testid="settlement-add-discount"
            onClick={() => {
              const bill = p.bills.find((b) => b.bill.invoice_id === menu?.id)?.bill;
              if (bill && menu) setDiscountFor({ anchor: menu.anchor, bill });
              setMenu(null);
            }}
          >
            {menu && p.discounts[menu.id] ? t("settlement.payment.editDiscount") : t("settlement.payment.addDiscount")}
          </MenuItem>
        )}
        <MenuItem
          onClick={() => {
            if (menu) p.onViewBill(menu.id);
            setMenu(null);
          }}
        >
          {t("settlement.paper.viewBill")}
        </MenuItem>
      </Menu>

      {discountFor && (
        <DiscountPopover
          anchor={discountFor.anchor}
          bill={discountFor.bill}
          current={p.discounts[discountFor.bill.invoice_id] ?? null}
          onClose={() => setDiscountFor(null)}
          onApply={(d) => {
            p.onDiscountChange(discountFor.bill.invoice_id, d);
            setDiscountFor(null);
          }}
        />
      )}

      <Dock
        testId="settlement-payment-dock"
        actions={
          <Button variant="contained" onClick={p.onCheck} disabled={p.checkDisabled} data-testid="settlement-check-btn" sx={{ px: 2.75, py: 1.25 }}>
            {t("settlement.payment.check")}
          </Button>
        }
      >
        <DockFigure label={t("settlement.dock.toPay")} value={fmtLkr(p.toPay)} testId="settlement-dock-topay" />
        <DockFigure label={t("settlement.dock.leftAfter")} value={fmtLkr(p.leftAfter)} testId="settlement-dock-left" />
        {p.change > 0 && (
          <Box sx={{ display: "flex", alignItems: "baseline", gap: 1, flexWrap: "wrap" }}>
            <DockFigure
              tone="change"
              testId="settlement-dock-change"
              label={p.leftoverMode === "credit" ? t("settlement.dock.keepCredit") : t("settlement.dock.giveChange")}
              value={fmtLkr(p.change)}
            />
            <Quiet onClick={() => p.onLeftoverModeChange(p.leftoverMode === "credit" ? "change" : "credit")} sx={{ py: 0 }} testId="settlement-leftover-toggle">
              {p.leftoverMode === "credit" ? t("settlement.dock.giveChangeInstead") : t("settlement.dock.keepAsCredit")}
            </Quiet>
          </Box>
        )}
        {p.error && (
          <Typography role="alert" sx={{ fontSize: 14, color: "error.main", flexBasis: "100%" }}>
            {p.error}
          </Typography>
        )}
      </Dock>
    </Box>
  );
}

function Segmented({ value, onChange, label, exclude }: { value: string; onChange: (m: string) => void; label: string; exclude?: string }) {
  const { t } = useTranslation();
  const theme = useTheme();
  return (
    <ToggleButtonGroup
      exclusive
      value={value}
      onChange={(_, v) => v && onChange(v)}
      aria-label={label}
      size="small"
      sx={{
        flexWrap: { xs: "wrap", sm: "nowrap" },
        bgcolor: "background.paper",
        borderRadius: "8px",
        // Square inside, 8px at the two ends (as in the prototype), not pill ends.
        "& .MuiToggleButtonGroup-grouped": { borderRadius: 0 },
        "& .MuiToggleButtonGroup-firstButton": { borderRadius: "8px 0 0 8px" },
        "& .MuiToggleButtonGroup-lastButton": { borderRadius: "0 8px 8px 0" },
        "& .MuiToggleButton-root": {
          px: 1.75,
          py: 1,
          fontSize: 14,
          fontWeight: 400,
          lineHeight: 1.4,
          color: "text.primary",
          borderColor: "divider",
          "&.Mui-selected": {
            bgcolor: "text.primary",
            color: "background.paper",
            fontWeight: 600,
            "&:hover": { bgcolor: alpha(theme.palette.text.primary, 0.88) },
          },
        },
      }}
    >
      {PAYMENT_METHODS.filter((m) => m !== exclude).map((m) => (
        <ToggleButton key={m} value={m} data-testid={`method-${m}`}>
          {methodLabel(t, m)}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

function DiscountPopover({
  anchor,
  bill,
  current,
  onClose,
  onApply,
}: {
  anchor: HTMLElement;
  bill: PreviewBill;
  current: SettlementDiscountInput | null;
  onClose: () => void;
  onApply: (d: SettlementDiscountInput | null) => void;
}) {
  const { t } = useTranslation();
  const [unit, setUnit] = useState<"rs" | "pct">(current?.pct ? "pct" : "rs");
  const [value, setValue] = useState<string>(current ? String(current.pct ?? current.amount ?? "") : "");
  const [reason, setReason] = useState<ReasonValue | null>(current?.reason ?? null);
  const n = parseAmount(value) ?? 0;
  const max = unit === "pct" ? 100 : bill.owed_now;
  // One day of what is still out or just came back (out before today's returns).
  const dayRate = (bill.lines || []).reduce((s, l) => s + (l.extra_daily_rate || 0) * (l.out_before || 0), 0);
  const valid = n > 0 && n <= max && isReasonValid(reason);
  return (
    <Popover open anchorEl={anchor} onClose={onClose} anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }}>
      <Box sx={{ p: 2, width: 320, maxWidth: "calc(100vw - 32px)", display: "grid", gap: 1.5 }} data-testid="settlement-discount-popover">
        <Typography sx={{ fontWeight: 600, fontSize: 15 }}>{t("settlement.discount.title", { bill: billNo(bill.invoice_id) })}</Typography>
        <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
          <ToggleButtonGroup exclusive size="small" value={unit} onChange={(_, v) => v && setUnit(v)} aria-label={t("settlement.discount.unitAria")}>
            <ToggleButton value="rs">{t("settlement.payment.rs")}</ToggleButton>
            <ToggleButton value="pct">%</ToggleButton>
          </ToggleButtonGroup>
          <TextField
            size="small"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            error={n > max}
            helperText={n > max ? t("settlement.discount.tooBig") : undefined}
            slotProps={{ htmlInput: { inputMode: "decimal", "aria-label": t("settlement.discount.amountAria"), "data-testid": "settlement-discount-amount" } }}
            sx={{ flex: 1, "& input": NUM }}
          />
        </Box>
        <ReasonChips
          list="discount"
          value={reason}
          onChange={setReason}
          label={t("settlement.discount.reason")}
          dayRate={dayRate}
          onQuickAmount={(a) => {
            setUnit("rs");
            setValue(String(a));
          }}
        />
        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
          {current ? (
            <Button color="error" onClick={() => onApply(null)}>
              {t("settlement.discount.remove")}
            </Button>
          ) : (
            <span />
          )}
          <Button
            variant="contained"
            disabled={!valid}
            data-testid="settlement-discount-apply"
            onClick={() => onApply({ invoice_id: bill.invoice_id, ...(unit === "pct" ? { pct: n } : { amount: n }), reason: reason! })}
          >
            {t("settlement.discount.apply")}
          </Button>
        </Box>
      </Box>
    </Popover>
  );
}
