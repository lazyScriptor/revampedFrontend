import type { ReactNode } from "react";
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { BigAction, Icon, LetterFace, MachinePicture } from "@/components/ui/pictures";
import { formatDateTime } from "@/lib/dates";
import { equipmentName } from "@/lib/equipmentName";
import { BillSignatureButton } from "@/features/signatures/components/BillSignatureButton";
import { Gee } from "@/features/gee/Gee";
import { useGeeOn } from "@/features/gee/useGee";
import { useBillPrint } from "../../billPrint/useBillPrint";
import { calculateLineMath, type CartItem } from "../PosLedgerPanel";
import { ItemTag } from "./Hardware";
import type { CartFees, HardwareLine, SaleCartLine } from "../../store/posCartStore";
import { formatCustomerDisplayName } from "../visual/heldDocument";
import { GREEN, money, NUM, RED, SumRow, WARN } from "./shared";

const paper = { paper: { sx: { borderRadius: "18px" } } };

interface ConfirmProps {
  open: boolean;
  onClose: () => void;
  onGive: (print: boolean) => void;
  submitting: boolean;
  billDateIso: string | null;
  customer: any | null;
  onBehalfOf: any | null;
  rentals: CartItem[];
  sales: SaleCartLine[];
  hardware: HardwareLine[];
  fees: CartFees;
  total: number;
  balance: number;
}

function Line({ picture, name, qty, tag, amount }: { picture: ReactNode; name: string; qty: number; tag?: string; amount: number }) {
  return (
    <Box data-testid="confirm-line" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 13px" }}>
      {picture}
      <Box sx={{ flex: "1 1 120px", minWidth: 0, fontWeight: 700, fontSize: 15, overflowWrap: "anywhere" }}>{name}</Box>
      <Box sx={{ fontSize: 18, fontWeight: 800, ...NUM }}>×{qty}</Box>
      {tag && <Box sx={{ px: "10px", py: "5px", borderRadius: "9px", bgcolor: "var(--gg-warn-soft, #FEF0CC)", color: WARN, fontWeight: 800, fontSize: 14, ...NUM }}>{tag}</Box>}
      <Box sx={{ minWidth: 72, textAlign: "right", fontWeight: 800, fontSize: 15, ...NUM }}>{money(amount)}</Box>
    </Box>
  );
}

/** Who gets what, and the money, before it is saved. */
export function ConfirmGiveDialog({ open, onClose, onGive, submitting, billDateIso, customer, onBehalfOf, rentals, sales, hardware, fees, total, balance }: ConfirmProps) {
  const { t, i18n } = useTranslation();
  const name = formatCustomerDisplayName(customer);
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth slotProps={paper}>
      <DialogTitle component="h2" sx={{ display: "flex", alignItems: "center", gap: "12px", fontSize: 20, fontWeight: 800 }}>
        <LetterFace name={name} seed={customer?.customer_id} size={46} />
        <Box sx={{ minWidth: 0 }}>
          {name}
          <Box sx={{ fontSize: 13, fontWeight: 500, color: "text.secondary", ...NUM }}>{customer?.phone_number}</Box>
        </Box>
      </DialogTitle>
      <DialogContent sx={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        {billDateIso && (
          <Alert severity="warning" sx={{ ...NUM }}>
            {t("pages.Invoices.billDatedAt", { when: formatDateTime(billDateIso, { today: t("time.today"), yesterday: t("time.yesterday") }) })}
          </Alert>
        )}
        {onBehalfOf && (
          <Box sx={{ display: "flex", alignItems: "center", gap: "10px", fontSize: 14, fontWeight: 700 }}>
            <LetterFace name={formatCustomerDisplayName(onBehalfOf)} seed={onBehalfOf.customer_id} size={32} />
            {t("customers.onBehalfOf")}: {formatCustomerDisplayName(onBehalfOf)}
          </Box>
        )}
        {rentals.map((item) => {
          const { totalDays, lineCost } = calculateLineMath(item);
          return (
            <Line
              key={item.cart_id}
              picture={<MachinePicture name={item.equipment_name} imageUrl={item.image_url} seed={item.equipment_id} size={48} />}
              name={equipmentName(item, i18n.language)}
              qty={item.borrow_quantity}
              tag={item.track_overdue ? `${totalDays} ${t(totalDays === 1 ? "invoices.newBill.day" : "invoices.newBill.days")}` : t("invoices.newBill.noReturnDate")}
              amount={lineCost}
            />
          );
        })}
        {sales.map((l) => (
          <Line key={l.cart_id} picture={<MachinePicture name={l.description} imageUrl={l.image_url} seed={l.cart_id} size={48} />} name={l.description} qty={l.qty} amount={l.line_total} />
        ))}
        {hardware.map((h, i) => (
          <Box key={h.id} data-testid="confirm-hardware" sx={{ display: "flex", alignItems: "center", gap: "13px" }}>
            <Box sx={{ width: 48, height: 48, flexShrink: 0, display: "grid", placeItems: "center", borderRadius: "11px", bgcolor: "surface.muted" }}><Icon name="nut" size={26} /></Box>
            <Box sx={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: 15, overflowWrap: "anywhere" }}>{h.name}</Box>
            <ItemTag n={i + 1} />
            <Box sx={{ minWidth: 72, textAlign: "right", fontWeight: 800, fontSize: 15, ...NUM }}>{money(h.amount)}</Box>
          </Box>
        ))}
        <Box sx={{ borderRadius: "14px", bgcolor: "surface.muted", p: "12px 14px" }}>
          {fees.transport > 0 && <SumRow label={t("invoices.transport")} value={`+${money(fees.transport)}`} />}
          {fees.discount > 0 && <SumRow label={t("common.discount")} value={`−${money(fees.discount)}`} />}
          <SumRow big label={t("invoices.newBill.total")} value={money(total)} />
          {fees.advance > 0 && <SumRow label={t("invoices.newBill.paidNow")} value={money(fees.advance)} />}
          <SumRow testId="confirm-balance" label={t("invoices.newBill.leftToPay")} value={money(balance)} colour={balance > 0 ? RED : GREEN} />
        </Box>
        {/* Money first is the shop's choice, never a must: say it, and let them go on. */}
        {total > 0 && !(fees.advance > 0) && (
          <Alert severity="warning" data-testid="nothing-paid">{t("invoices.newBill.nothingPaid")}</Alert>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, flexWrap: "wrap", gap: 1, "& > :not(style) ~ :not(style)": { ml: 0 } }}>
        <Button color="inherit" onClick={onClose} disabled={submitting} sx={{ minHeight: 44, mr: "auto" }}>
          {t("common.cancel")}
        </Button>
        <Box sx={{ display: "flex", gap: 1, flex: "1 1 320px" }}>
          <BigAction tone="soft" label={submitting ? t("invoices.PosCheckoutPanel.processing") : t("invoices.newBill.give")} disabled={submitting} onClick={() => onGive(false)} />
          <BigAction icons={[<Icon key="print" name="print" size={28} />]} label={t("invoices.newBill.givePrint")} disabled={submitting} onClick={() => onGive(true)} sx={{ flex: 1.5 }} />
        </Box>
      </DialogActions>
    </Dialog>
  );
}

/** Saved: print, or on to the next person. */
export function AfterGiveDialog({ open, onClose, invoice }: { open: boolean; onClose: () => void; invoice: any | null }) {
  const { t } = useTranslation();
  const printing = useBillPrint(invoice?.invoice_id);
  const gee = useGeeOn();
  const sale = invoice?.bill_kind === "sale";
  const name = formatCustomerDisplayName(invoice?.Customer);
  const first = invoice?.InvoiceLines?.[0];
  const firstName = first?.Equipment?.equipment_name || first?.equipment_name || invoice?.SaleLines?.[0]?.description || "";
  const machines = invoice?.InvoiceLines?.reduce((sum: number, l: any) => sum + (l.borrow_quantity || 1), 0) || 0;
  const goods = invoice?.SaleLines?.length || 0;
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth slotProps={paper}>
      <DialogTitle component="h2" sx={{ textAlign: "center", fontSize: 20, fontWeight: 800 }}>
        {t("invoices.newBill.given")}
        <Typography sx={{ fontSize: 14, color: "text.secondary", ...NUM }}>INV-{invoice?.invoice_id}</Typography>
      </DialogTitle>
      <DialogContent sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
        <Box aria-hidden="true" sx={{ display: "flex", alignItems: "center", gap: "14px", p: "8px" }}>
          <MachinePicture name={firstName} seed={firstName} size={64} />
          {/* Gee sends his piece over to the customer. */}
          <Gee pose="out" size={80} play={6} style={{ marginRight: 8 }} off={<Icon name="go" size={32} />} />
          <LetterFace name={name} seed={invoice?.Customer?.customer_id} size={64} />
          {!gee && (
            <Box sx={{ width: 52, height: 52, borderRadius: "50%", bgcolor: "#047857", color: "#fff", display: "grid", placeItems: "center" }}>
              <Icon name="ok" size={32} />
            </Box>
          )}
        </Box>
        <Box sx={{ textAlign: "center" }}>
          <Typography sx={{ fontWeight: 700 }}>{name}</Typography>
          <Typography sx={{ fontSize: 14, color: "text.secondary", ...NUM }}>
            {[!sale && t("pages.Invoices.machinesCount", { count: machines }), goods > 0 && t("invoices.lineItem", { count: goods })].filter(Boolean).join(" · ")}
          </Typography>
          <Typography sx={{ fontSize: 22, fontWeight: 800, ...NUM }}>Rs. {money(Number(invoice?.total_amount || 0))}</Typography>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1, flexWrap: "wrap", "& > :not(style) ~ :not(style)": { ml: 0 } }}>
        <BigAction tone="soft" icons={[<Icon key="print" name={printing.icon} size={28} />]} label={printing.label} disabled={printing.busy} onClick={() => printing.print({ invoice })} />
        {!sale && Number(invoice?.invoice_id) > 0 && (
          <BillSignatureButton invoiceId={Number(invoice.invoice_id)}>
            {({ signed, label, onClick }) => <BigAction tone="soft" icons={[<Icon key="sign" name={signed ? "ok" : "sign"} size={28} />]} label={label} onClick={onClick} />}
          </BillSignatureButton>
        )}
        <BigAction icons={[<Icon key="who" name="who" size={28} />]} label={t("invoices.newBill.next")} onClick={onClose} sx={{ flex: "1 1 100%" }} />
      </DialogActions>
    </Dialog>
  );
}

export function ClearCartDialog({ open, onClose, onClear }: { open: boolean; onClose: () => void; onClear: () => void }) {
  const { t } = useTranslation();
  return (
    <Dialog open={open} onClose={onClose} slotProps={paper}>
      <DialogTitle sx={{ fontWeight: 800 }}>{t("pages.Invoices.clearCart2")}</DialogTitle>
      <DialogContent>
        <Typography sx={{ fontSize: 14, color: "text.secondary" }}>{t("pages.Invoices.allItemsAndAdjustmentsWill")}</Typography>
      </DialogContent>
      <DialogActions sx={{ p: 2, pt: 0 }}>
        <Button onClick={onClose} color="inherit" sx={{ minHeight: 44 }}>
          {t("common.cancel")}
        </Button>
        <Button onClick={onClear} color="error" variant="contained" disableElevation sx={{ minHeight: 44, fontWeight: 700 }}>
          {t("pages.Invoices.clearEverything")}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
