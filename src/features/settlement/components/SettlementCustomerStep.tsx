import { useState } from "react";
import {
  Autocomplete,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Skeleton,
  TextField,
  Tooltip,
  Typography,
  alpha,
  useTheme,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import { useTranslation } from "react-i18next";
import { usePosCustomerSearch } from "@/features/invoices/hooks/usePosSearch";
import { WhatsAppButton } from "@/features/whatsapp/components/WhatsAppButton";
import { formatDisplayDate } from "@/lib/dates";
import type { SettlementOverview } from "../types";
import { NUM, billNo, fmtLkr } from "../lib/format";

interface SettlementCustomerStepProps {
  selectedCustomerId: number | null;
  onSelectCustomer: (customerId: number | null) => void;
  overview?: SettlementOverview;
  isOverviewLoading: boolean;
}

export function getCustomerDisplayName(c?: any | null): string {
  if (!c) return "";
  if (c.name) return c.name;
  if (c.company_name) return c.company_name;
  return `${c.first_name || ""} ${c.last_name || ""}`.trim() || `#${c.customer_id}`;
}

export function SettlementCustomerStep({
  selectedCustomerId,
  onSelectCustomer,
  overview,
  isOverviewLoading,
}: SettlementCustomerStepProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [inputValue, setInputValue] = useState("");
  const { data: searchResults = [], isLoading: searchLoading } = usePosCustomerSearch(inputValue);

  const customer = overview?.customer;
  const summary = overview?.summary;
  const billsBar = overview?.bills_bar ?? [];
  const owedBills = billsBar.filter((b) => b.owed > 0);
  const totalOwed = summary?.total_owed ?? 0;
  const allBack = Boolean(summary && summary.machines_out_count === 0);
  const allSettled = allBack && totalOwed <= 0.005;
  const ageColor = (bucket: string) =>
    bucket === "green" ? theme.palette.success.main : bucket === "amber" ? theme.palette.warning.main : theme.palette.error.main;

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Autocomplete
        size="small"
        options={searchResults}
        value={(customer as any) ?? null}
        inputValue={inputValue}
        onInputChange={(_, val) => setInputValue(val)}
        onChange={(_, val: any) => onSelectCustomer(val?.customer_id ?? null)}
        getOptionLabel={(opt: any) => getCustomerDisplayName(opt)}
        isOptionEqualToValue={(a: any, b: any) => a?.customer_id === b?.customer_id}
        filterOptions={(x) => x}
        loading={searchLoading}
        noOptionsText={t("settlement.customer.noMatches")}
        renderOption={(props, opt: any) => {
          const { key, ...rest } = props as any;
          return (
            <Box component="li" key={opt.customer_id ?? key} {...rest} sx={{ display: "block !important", py: 0.75 }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                {getCustomerDisplayName(opt)}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ ...NUM, fontSize: 12.5 }} noWrap component="div">
                {[opt.phone_number, opt.nic_number].filter(Boolean).join(" · ") || `#${opt.customer_id}`}
              </Typography>
            </Box>
          );
        }}
        renderInput={(params) => (
          <TextField
            {...params}
            placeholder={t("settlement.customer.searchPlaceholder")}
            slotProps={{
              htmlInput: params.slotProps?.htmlInput,
              input: {
                ...(params.slotProps?.input || {}),
                startAdornment: (
                  <>
                    <SearchIcon sx={{ color: "text.secondary", mr: 1, fontSize: 18 }} />
                    {params.slotProps?.input?.startAdornment}
                  </>
                ),
                endAdornment: (
                  <>
                    {searchLoading && <CircularProgress size={16} sx={{ mr: 1 }} />}
                    {params.slotProps?.input?.endAdornment}
                  </>
                ),
                sx: { bgcolor: "background.paper", color: "text.primary" },
              },
            }}
          />
        )}
      />

      {selectedCustomerId && isOverviewLoading && !overview && (
        <Box sx={{ p: 2, borderRadius: "12px", border: 1, borderColor: "divider", bgcolor: "background.paper" }}>
          <Skeleton variant="text" width="55%" height={28} />
          <Skeleton variant="text" width="80%" height={22} />
          <Skeleton variant="rectangular" height={10} sx={{ mt: 1.5, borderRadius: 1 }} />
        </Box>
      )}

      {selectedCustomerId && overview && customer && summary && (
        <Box
          data-testid="settlement-customer-card"
          sx={{
            p: 2,
            borderRadius: "12px",
            border: 1,
            borderColor: "divider",
            bgcolor: "background.paper",
            display: "flex",
            flexDirection: "column",
            gap: 1.5,
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
            <Avatar sx={{ width: 44, height: 44, bgcolor: "primary.main", color: "primary.contrastText", fontWeight: 700 }}>
              {getCustomerDisplayName(customer).charAt(0)}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700, fontSize: 17, lineHeight: 1.35, overflowWrap: "anywhere" }}>
                {getCustomerDisplayName(customer)}
              </Typography>
              <Typography sx={{ fontSize: 13, color: "text.secondary", ...NUM }}>
                {[customer.phone_number, customer.nic_number].filter(Boolean).join(" · ") || `#${customer.customer_id}`}
              </Typography>
            </Box>
          </Box>

          {/* Headline: money and machines in words */}
          <Box data-testid="settlement-customer-headline">
            {allSettled ? (
              <Typography sx={{ fontSize: 19, fontWeight: 700, color: "success.main", display: "flex", alignItems: "center", gap: 0.75 }}>
                <CheckCircleOutlinedIcon /> {t("settlement.customer.allSettled")}
              </Typography>
            ) : (
              <>
                {totalOwed > 0.005 && (
                  <Typography sx={{ fontSize: 19, fontWeight: 700, lineHeight: 1.35, ...NUM }}>
                    {t("settlement.customer.owes", { amount: fmtLkr(totalOwed), count: owedBills.length })}
                  </Typography>
                )}
                {allBack ? (
                  <Typography
                    data-testid="settlement-all-returned"
                    sx={{ fontSize: 15, fontWeight: 600, color: "success.main", display: "flex", alignItems: "center", gap: 0.75, mt: 0.25 }}
                  >
                    <CheckCircleOutlinedIcon sx={{ fontSize: 19 }} /> {t("settlement.customer.allReturned")}
                  </Typography>
                ) : (
                  <Typography sx={{ fontSize: 15, color: "text.secondary", mt: 0.25, ...NUM }}>
                    {t("settlement.customer.machinesOut", { count: summary.machines_out_count })}
                  </Typography>
                )}
              </>
            )}
          </Box>

          {owedBills.length > 0 && (
            <Box>
              <Box
                data-testid="settlement-age-bar"
                sx={{ display: "flex", height: 6, borderRadius: 3, overflow: "hidden", gap: "2px", bgcolor: alpha(theme.palette.text.primary, 0.08) }}
              >
                {owedBills.map((b) => (
                  <Tooltip key={b.invoice_id} title={`${billNo(b.invoice_id)} · ${fmtLkr(b.owed)} · ${t("settlement.paper.age", { count: b.age_days })}`}>
                    <Box sx={{ flex: `${Math.max(b.owed, totalOwed * 0.04)} 1 0`, bgcolor: ageColor(b.age_bucket) }} />
                  </Tooltip>
                ))}
              </Box>
              <Typography sx={{ fontSize: 12.5, color: "text.secondary", mt: 0.5 }}>{t("settlement.customer.ageLegend")}</Typography>
            </Box>
          )}

          <Box component="dl" sx={{ m: 0, display: "grid", gridTemplateColumns: "auto 1fr", columnGap: 1.5, rowGap: 0.5, fontSize: 13.5 }}>
            {summary.oldest_unpaid_bill_date && totalOwed > 0 && (
              <Fact label={t("settlement.customer.oldestUnpaid")} value={formatDisplayDate(summary.oldest_unpaid_bill_date)} />
            )}
            {summary.last_payment && (
              <Fact
                label={t("settlement.customer.lastPayment")}
                value={`${fmtLkr(summary.last_payment.amount)} · ${formatDisplayDate(summary.last_payment.date)}`}
              />
            )}
            {customer.deposit_balance > 0 && (
              <Fact label={t("settlement.customer.credit")} value={fmtLkr(customer.deposit_balance)} strong />
            )}
            {summary.id_cards_held_count > 0 && (
              <Fact label={t("settlement.customer.idCards")} value={t("settlement.customer.idCardsHeld", { count: summary.id_cards_held_count })} />
            )}
          </Box>

          {customer.phone_number && (
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
              <Button size="small" variant="outlined" component="a" href={`tel:${customer.phone_number}`}>
                {t("settlement.customer.call")}
              </Button>
              <WhatsAppButton
                variant="button"
                size="small"
                customerId={customer.customer_id}
                invoiceId={billsBar[0]?.invoice_id ?? 0}
                templateKey="payment_reminder"
                disabled={!billsBar.length}
              />
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}

function Fact({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <>
      <Box component="dt" sx={{ color: "text.secondary" }}>
        {label}
      </Box>
      <Box component="dd" sx={{ m: 0, fontWeight: strong ? 600 : 400, ...NUM, textAlign: "right" }}>
        {value}
      </Box>
    </>
  );
}
