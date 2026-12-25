import React from "react";
import { Box, Tooltip, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import type { OpenInvoiceRow, OpenInvoicesView } from "@/features/dashboard/types";
import { WhatsAppButton } from "@/features/whatsapp/components/WhatsAppButton";
import { suggestedTemplateForOpenInvoice } from "@/features/whatsapp/lib/whatsapp";
import { LastCallLine } from "@/features/collections/components/LastCallLine";
import { RowCallControls } from "@/features/collections/components/RowCallControls";
import { useDashboardMoney } from "@/features/accounting/utils/currency";
import { Icon, LetterFace, MachinePicture } from "@/components/ui/pictures";
import { useDates } from "../../components/useDates";
import { ROW, ROW_ACTIONS } from "../../components/rows";
import { C, nums } from "../../components/look";
import { CustomerBadge } from "@/features/customers/components/CustomerBadge";
import { PaymentReturnIcons } from "./PaymentReturnIcons";

interface OpenInvoiceRowProps {
  row: OpenInvoiceRow;
  view: OpenInvoicesView;
  onRowClick: (invoiceId: number) => void;
}

const formatItemsOutSummary = (items: { name: string; qty: number }[], moreLabel: (n: number) => string) => {
  if (!items || items.length === 0) return "";
  const shown = items.slice(0, 2).map((it) => `${it.name} × ${it.qty}`);
  const extra = items.length - 2;
  return extra > 0 ? `${shown.join(", ")} ${moreLabel(extra)}` : shown.join(", ");
};

export const OpenInvoiceRowItem: React.FC<OpenInvoiceRowProps> = ({ row, view, onRowClick }) => {
  const { t } = useTranslation();
  const money = useDashboardMoney();
  const { format } = useDates();
  const isHighRisk = row.is_unpaid && row.has_items_out;
  const isOverdue = row.days_overdue > 0;
  const hasPhone = Boolean(row.customer.phone_number);
  const name = row.customer.name || t("invoices.ReadOnlyInvoiceModal.customer", "Customer");

  const templateKey = suggestedTemplateForOpenInvoice({ hasItemsOut: row.has_items_out, daysOverdue: row.days_overdue, isUnpaid: row.is_unpaid });
  const itemsSummary = formatItemsOutSummary(row.items_out, (n) => t("dashboard.openInvoices.moreItems", { count: n, defaultValue: `+${n} more` }));

  const whatsApp = (disabled?: boolean) => (
    <WhatsAppButton variant="icon" size="small" invoiceId={row.invoice_id} templateKey={templateKey} disabled={disabled} />
  );

  return (
    <Box
      role="button"
      tabIndex={0}
      onClick={() => onRowClick(row.invoice_id)}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onRowClick(row.invoice_id);
        }
      }}
      sx={{ ...ROW, cursor: "pointer", "&:hover": { bgcolor: "action.hover" }, "&:focus-visible": { outline: "3px solid", outlineColor: "text.primary" } }}
    >
      <LetterFace name={name} seed={row.customer.customer_id} size={40} />
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
          <Typography noWrap sx={{ fontWeight: 800, fontSize: 14, minWidth: 0 }}>{name}</Typography>
          <Typography component="span" sx={{ fontSize: 12, fontWeight: 700, color: "text.secondary", ...nums }}>{`INV-${row.invoice_id}`}</Typography>
          <CustomerBadge customer={row.customer.badge} placement="dashboard" small showOwed={false} />
          {isHighRisk && (
            <Box component="span" sx={{ fontSize: 12, fontWeight: 800, color: C.out, bgcolor: C.outSoft, borderRadius: "6px", px: "6px" }}>
              {t("dashboard.openInvoices.owesAndOut", "Owes + items out")}
            </Box>
          )}
        </Box>

        {view === "money" ? (
          <Box sx={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <Typography sx={{ fontSize: 13, color: "text.secondary", ...nums }}>
              {t("dashboard.openInvoices.daysAge", { count: row.age_days, defaultValue: `${row.age_days} days` })}
              {row.customer.phone_number ? ` · ${row.customer.phone_number}` : ""}
            </Typography>
            {row.accrued_charges > 0 && (
              <Typography sx={{ fontSize: 13, fontWeight: 700, color: C.warn, ...nums }}>
                {t("dashboard.openInvoices.chargesSoFar", { amount: money.full(row.accrued_charges), defaultValue: `+ ${money.full(row.accrued_charges)} charges so far` })}
              </Typography>
            )}
          </Box>
        ) : (
          <>
            {itemsSummary && (
              <Box sx={{ display: "flex", alignItems: "center", gap: "4px", minWidth: 0, my: "2px" }}>
                {row.items_out.slice(0, 2).map((it) => (
                  <MachinePicture key={it.name} name={it.name} size={24} />
                ))}
                <Typography noWrap sx={{ fontSize: 13, fontWeight: 600, minWidth: 0 }}>{itemsSummary}</Typography>
              </Box>
            )}
            <Box sx={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <Tooltip title={t("dashboard.simple.sinceBill")}>
                <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: 13, fontWeight: 700, ...nums }}>
                  <Icon name="clock" size={14} />
                  {t("dashboard.simple.daysOld", { count: row.age_days })}
                </Box>
              </Tooltip>
              <Typography component="span" sx={{ fontSize: 13, fontWeight: isOverdue ? 800 : 500, color: isOverdue ? C.out : "text.secondary", ...nums }}>
                {row.open_ended
                  ? t("dashboard.openInvoices.openEnded", "Open-ended")
                  : isOverdue
                    ? t("dashboard.openInvoices.daysOverdueLabel", { count: row.days_overdue, defaultValue: `${row.days_overdue} days overdue` })
                    : row.earliest_due_date
                      ? t("dashboard.openInvoices.dueDateLabel", { date: format(row.earliest_due_date), defaultValue: `due ${format(row.earliest_due_date)}` })
                      : t("dashboard.openInvoices.openEnded", "Open-ended")}
              </Typography>
            </Box>
          </>
        )}
        <LastCallLine lastCall={row.last_call} />
      </Box>

      <Box sx={ROW_ACTIONS} onClick={(e) => e.stopPropagation()}>
        {view === "money" && (
          <Typography sx={{ fontWeight: 800, fontSize: 15, color: C.out, whiteSpace: "nowrap", mr: "auto", ...nums }}>{money.full(row.owed)}</Typography>
        )}
        <PaymentReturnIcons isUnpaid={row.is_unpaid} hasItemsOut={row.has_items_out} unitsOut={row.units_out} owed={row.owed} />
        {hasPhone ? (
          whatsApp()
        ) : (
          <Tooltip title={t("dashboard.openInvoices.noPhoneTooltip", "No phone number on file")}>
            <span>{whatsApp(true)}</span>
          </Tooltip>
        )}
        <RowCallControls customerId={row.customer.customer_id} customerName={name} phone={row.customer.phone_number} invoiceIds={[row.invoice_id]} lastCall={row.last_call} />
      </Box>
    </Box>
  );
};
