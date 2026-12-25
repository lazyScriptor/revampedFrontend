import { useState } from "react";
import { Box, Button, Dialog, IconButton, Tooltip, Typography, useMediaQuery } from "@mui/material";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import { useTranslation } from "react-i18next";
import { BigAction, Icon, LetterFace } from "@/components/ui/pictures";
import { SkeletonCard, SkeletonListRows } from "@/components/ui/loading";
import { WhatsAppButton } from "@/features/whatsapp/components/WhatsAppButton";
import { suggestedTemplate } from "@/features/whatsapp/lib/whatsapp";
import type { TemplateKey } from "@/features/whatsapp/api/whatsapp.api";
import { useInvoiceDetails } from "@/features/invoices/hooks/useInvoiceHooks";
import { summariseInvoice } from "@/features/invoices/lib/lineCost";
import { ReceiptPrintDialog } from "./ReceiptPrintDialog";
import { BillBody, customerNameOf } from "./billWindow/BillBody";
import { linesOf } from "./billWindow/model";
import { Tag } from "./billWindow/parts";

export interface ReadOnlyInvoiceModalProps {
  open: boolean;
  onClose: () => void;
  invoice: any | null;
  onOpenInvoice?: () => void;
  whatsAppTemplate?: TemplateKey;
}

/** One bill, complete and read only, on top of whatever is open. */
export function ReadOnlyInvoiceModal(props: ReadOnlyInvoiceModalProps) {
  if (!props.invoice || !props.open) return null;
  return <BillWindow {...props} invoice={props.invoice} />;
}

function BillWindow({ open, onClose, invoice: given, onOpenInvoice, whatsAppTemplate }: ReadOnlyInvoiceModalProps & { invoice: any }) {
  const { t } = useTranslation();
  const narrow = useMediaQuery("(max-width:920px)");
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const id = Number(given.invoice_id) || null;

  // Some callers hand over a list row. Only the full bill (the one that carries its print count) is
  // complete enough to show; a row is used for the header while the full bill loads.
  const details = useInvoiceDetails(id);
  const fresh = details.data && !details.isPlaceholderData ? details.data : null;
  const invoice = fresh || (given.print_count !== undefined ? given : null);
  const head = invoice || given;

  const customer = head.Customer || head.customer;
  const name = customerNameOf(customer) || t("invoices.ReadOnlyInvoiceModal.customer");
  const done = head.status === "Completed";
  const late = !done && summariseInvoice(linesOf(head), undefined, { issuedAt: head.issued_date }).overdueCount > 0;
  const hasPhone = Boolean(customer?.phone_number);
  const printCount = Number(invoice?.print_count) || 0;
  const openLabel = t("dashboard.openInvoices.openInvoice", "Open invoice");

  const whatsApp = id && (
    <WhatsAppButton
      variant="icon"
      size="medium"
      invoiceId={id}
      templateKey={whatsAppTemplate ?? suggestedTemplate(head.status)}
      disabled={onOpenInvoice ? !hasPhone : false}
    />
  );

  return (
    <>
      <Dialog
        open={open}
        onClose={onClose}
        fullScreen={narrow}
        maxWidth={false}
        transitionDuration={still ? 0 : undefined}
        aria-labelledby="bill-window-title"
        slotProps={{
          paper: {
            sx: {
              width: narrow ? "100%" : "min(920px, calc(100% - 24px))",
              m: narrow ? 0 : "12px",
              height: narrow ? "100%" : "auto",
              maxHeight: narrow ? "none" : "calc(100dvh - 24px)",
              borderRadius: narrow ? 0 : "18px",
              bgcolor: "background.paper",
              boxShadow: "none",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            },
          },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: "10px", px: 2, py: "14px", pt: narrow ? "max(14px, env(safe-area-inset-top))" : "14px", borderBottom: "1px solid", borderColor: "divider", flexShrink: 0 }}>
          <LetterFace name={name} seed={customer?.customer_id} size={46} />
          <Box component="h2" id="bill-window-title" sx={{ m: 0, flex: 1, minWidth: 0, fontVariantNumeric: "tabular-nums" }}>
            <Box component="span" data-testid="bill-number" sx={{ display: "block", fontSize: 28, lineHeight: 1.1, fontWeight: 800 }}>{head.invoice_id}</Box>
            <Box component="span" sx={{ display: "block", fontSize: 15, fontWeight: 700, lineHeight: 1.25, overflowWrap: "anywhere" }}>{name}</Box>
          </Box>
          {(head.bill_kind === "sale" || head.bill_kind === "mixed") && (
            <Tag tone="plain">{head.bill_kind === "sale" ? t("invoices.sale.saleChip") : t("invoices.sale.mixedChip")}</Tag>
          )}
          <Tag tone={done ? "back" : late ? "late" : "out"} icon={done ? "ok" : undefined}>
            {done ? t("invoices.billWindow.done") : late ? t("invoices.billWindow.late") : t("invoices.billWindow.open")}
          </Tag>
          <IconButton
            aria-label={t("invoices.billWindow.close")}
            onClick={onClose}
            sx={{ width: 48, height: 48, borderRadius: "10px", border: "1px solid", borderColor: "divider", color: "text.secondary", flexShrink: 0 }}
          >
            <Icon name="x" size={23} />
          </IconButton>
        </Box>

        {invoice ? (
          <BillBody invoice={invoice} narrow={narrow} onClose={onClose} />
        ) : details.isError || (details.isSuccess && !details.data) ? (
          <Box role="alert" sx={{ flex: 1, p: 4, display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }}>
            <Typography sx={{ fontWeight: 700 }}>{t("invoices.billWindow.loadFailed")}</Typography>
            <Button variant="outlined" onClick={() => details.refetch()} sx={{ minHeight: 44 }}>{t("invoices.billWindow.retry")}</Button>
          </Box>
        ) : (
          <Box data-testid="bill-loading" aria-busy="true" sx={{ flex: 1, p: 2, display: "flex", flexDirection: "column", gap: 2 }}>
            <SkeletonCard height={96} />
            <SkeletonListRows rows={4} />
          </Box>
        )}

        <Box sx={{ display: "flex", gap: 1, p: "12px", pb: narrow ? "max(12px, env(safe-area-inset-bottom))" : "12px", borderTop: "1px solid", borderColor: "divider", flexShrink: 0 }}>
          {whatsApp && (
            <Tooltip title={onOpenInvoice && !hasPhone ? t("dashboard.openInvoices.noPhoneTooltip", "No phone number on file") : ""}>
              <Box component="span" sx={{ display: "grid", placeItems: "center", minWidth: 62, height: 62, borderRadius: "10px", border: "1px solid", borderColor: "divider", "&:empty": { display: "none" }, "& .MuiIconButton-root": { width: 60, height: 60 } }}>
                {whatsApp}
              </Box>
            </Tooltip>
          )}
          {onOpenInvoice && (
            <Tooltip title={openLabel}>
              <Button
                onClick={onOpenInvoice}
                aria-label={openLabel}
                startIcon={<OpenInNewIcon />}
                sx={{ height: 62, minWidth: 62, borderRadius: "12px", bgcolor: "surface.muted", color: "text.primary", fontWeight: 700, textTransform: "none", px: narrow ? 0 : 2, "& .MuiButton-startIcon": { mr: narrow ? 0 : 1, ml: 0 } }}
              >
                {narrow ? null : openLabel}
              </Button>
            </Tooltip>
          )}
          <BigAction
            icons={[<Icon key="p" name="print" size={32} />]}
            label={t("invoices.billWindow.printBill")}
            count={printCount}
            disabled={!invoice}
            onClick={() => setIsPrintOpen(true)}
          />
        </Box>
      </Dialog>

      {isPrintOpen && invoice && (
        <ReceiptPrintDialog
          open={isPrintOpen}
          onClose={() => {
            setIsPrintOpen(false);
            // the print count may have gone up
            void details.refetch();
          }}
          invoice={invoice}
        />
      )}
    </>
  );
}
