import { PlanPart } from "@/features/plan/usePlan";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Accordion, AccordionDetails, AccordionSummary, Box, Button, ButtonBase, Chip, CircularProgress, InputBase, Typography } from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { useTranslation } from "react-i18next";
import { BigAction, Icon, LetterFace } from "@/components/ui/pictures";
import { prefetchInvoiceDetails, useInvoiceList, useInvoiceSearch, useToggleVault } from "../hooks/useInvoiceHooks";
import { formatDateTime, formatDisplayDate } from "@/lib/dates";
import { useInvoiceReviews } from "@/features/reviews/hooks/useInvoiceReviews";
import { ReviewThread } from "@/features/reviews/components/ReviewThread";
import { ReviewComposer } from "@/features/reviews/components/ReviewComposer";
import { summariseInvoice } from "../lib/lineCost";
import { iterationsFor, lastBackAt, returnTracesOf } from "../lib/lineTimes";
import { invoiceTotals } from "../lib/invoiceTotals";
import { billStatus } from "../lib/billStatus";
import { useRetailEnabled } from "@/features/retail/useRetailEnabled";
import { normalizeSaleLines } from "@/features/retail/api/pos.api";
import { BillStatusBoxes, NARROW } from "./BillStatusBoxes";
import { GiveBackDocDialog } from "./GiveBackDocDialog";
import { Goods, HardwareItems, Machines } from "./billWindow/BillLines";
import { linesOf } from "./billWindow/model";
import { Meta, rs } from "./billWindow/parts";
import { PickTile, focusRing } from "./newBill/shared";

const customerName = (inv: any) =>
  inv.Customer?.company_name || `${inv.Customer?.first_name || ""} ${inv.Customer?.last_name || ""}`.trim();

/** Goods on the bill: a basket and how many; the words are in the tooltip. */
function SoldMark({ kind, count }: { kind: string; count: number }) {
  const { t } = useTranslation();
  const words = [t(kind === "sale" ? "invoices.sale.saleChip" : "invoices.sale.mixedChip"), count > 0 ? t("invoices.sale.itemsSoldCount", { count }) : ""].filter(Boolean).join(" · ");
  return (
    <Box role="img" aria-label={words} title={words} data-testid="items-sold-count" sx={{ display: "flex", alignItems: "center", gap: "3px", fontSize: 13, fontWeight: 700, color: "text.secondary", fontVariantNumeric: "tabular-nums" }}>
      <Icon name="basket" size={15} />
      {count > 0 && count}
    </Box>
  );
}

// ============================================================================
// PANE 1: INVOICE ROSTER (search + status filter + live list)
// ============================================================================
export function ManageSearchPanel({
  onSelectInvoice,
  selectedInvoiceId = null,
}: {
  onSelectInvoice: (id: number) => void;
  selectedInvoiceId?: number | null;
}) {
  const { t } = useTranslation();
  const retailEnabled = useRetailEnabled();
  const dayWords = { today: t("time.today"), yesterday: t("time.yesterday") };
  const [searchInput, setSearchInput] = useState("");
  // Resting the pointer on a row for a moment starts loading that bill, so the click feels
  // instant. Sweeping across rows doesn't fire a request per row.
  const queryClient = useQueryClient();
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearHover = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  };
  const hoverInvoice = (id: number) => {
    clearHover();
    hoverTimer.current = setTimeout(() => void prefetchInvoiceDetails(queryClient, id).catch(() => {}), 200);
  };
  useEffect(() => clearHover, []);
  const [statusFilter, setStatusFilter] = useState<"All" | "Active" | "Completed">("All");
  const [billKind, setBillKind] = useState<"all" | "rental" | "sale" | "mixed">("all");
  const [pageSize, setPageSize] = useState(25);

  const { data: searchResults = [], isLoading: searching } = useInvoiceSearch(searchInput);
  const statusArg = statusFilter === "All" ? undefined : statusFilter;
  const billKindArgs: [string?] = retailEnabled && billKind !== "all" ? [billKind] : [];
  const { data: listData, isLoading: listLoading, isFetching } = useInvoiceList(
    1,
    pageSize,
    statusArg,
    ...billKindArgs
  );

  const isSearchMode = searchInput.length > 0;
  const displayInvoices: any[] = isSearchMode
    ? searchResults
    : listData?.invoices || [];
  const isLoading = isSearchMode ? searching : listLoading;

  const counts = listData?.counts || { all: 0, active: 0, completed: 0 };
  const currentFilterTotal =
    statusFilter === "All"
      ? counts.all
      : statusFilter === "Active"
        ? counts.active
        : counts.completed;

  const filters = [
    { key: "All" as const, testId: "filter-all", icon: "list" as const, label: t("invoices.newBill.all"), count: counts.all },
    { key: "Active" as const, testId: "filter-open", icon: "clock" as const, label: t("invoices.newBill.open"), count: counts.active },
    { key: "Completed" as const, testId: "filter-done", icon: "ok" as const, label: t("invoices.newBill.done"), count: counts.completed },
  ];

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "9px", minWidth: 0 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 48, px: "12px", borderRadius: "12px", bgcolor: "surface.muted", color: "text.secondary", "&:focus-within": { outline: "2px solid", outlineColor: "text.primary" } }}>
        <Icon name="find" size={20} />
        <InputBase
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder={t("invoices.findOrderPlaceholder")}
          slotProps={{ input: { "aria-label": t("invoices.findOrderPlaceholder") } }}
          sx={{ flex: 1, minWidth: 0, fontSize: 15 }}
        />
        {isLoading && <CircularProgress size={16} />}
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "7px" }}>
        {filters.map((f) => (
          <PickTile
            key={f.key}
            testId={f.testId}
            pressed={statusFilter === f.key}
            onClick={() => {
              setStatusFilter(f.key);
              setPageSize(25);
            }}
          >
            <Icon name={f.icon} size={22} />
            <Box component="span" sx={{ fontVariantNumeric: "tabular-nums" }}>{f.label} {f.count}</Box>
          </PickTile>
        ))}
      </Box>

      {retailEnabled && !isSearchMode && (
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: "6px" }} role="group" aria-label={t("invoices.sale.billKindFilter")}>
          {(["all", "rental", "sale", "mixed"] as const).map((k) => (
            <Chip
              key={k}
              clickable
              label={
                k === "all"
                  ? t("common.all")
                  : k === "rental"
                    ? t("retail.pos.tabRent")
                    : k === "sale"
                      ? t("invoices.sale.saleChip")
                      : t("invoices.sale.mixedChip")
              }
              data-testid={`bill-kind-${k}`}
              aria-pressed={billKind === k}
              color={billKind === k ? "primary" : "default"}
              variant={billKind === k ? "filled" : "outlined"}
              onClick={() => {
                setBillKind(k);
                setPageSize(25);
              }}
              sx={{ fontWeight: 700, fontSize: 13, height: 36 }}
            />
          ))}
        </Box>
      )}

      {!isLoading && displayInvoices.length === 0 && (
        <Typography sx={{ py: 3, textAlign: "center", color: "text.secondary", fontWeight: 600, fontSize: 14 }}>
          {isSearchMode ? t("invoices.ManageInvoiceViews.noInvoicesMatchYourSearch") : t("invoices.ManageInvoiceViews.noInvoicesFound")}
        </Typography>
      )}

      {!isLoading &&
        displayInvoices.map((inv: any) => {
          const name = customerName(inv) || t("invoices.ManageInvoiceViews.unknown");
          const isSelected = inv.invoice_id === selectedInvoiceId;
          const sold = inv.bill_kind === "sale" || inv.bill_kind === "mixed";
          return (
            <ButtonBase
              key={inv.invoice_id}
              focusRipple
              data-testid="bill-row"
              aria-current={isSelected ? "true" : undefined}
              onClick={() => {
                clearHover();
                onSelectInvoice(inv.invoice_id);
              }}
              onMouseEnter={() => hoverInvoice(inv.invoice_id)}
              onMouseLeave={clearHover}
              sx={{ display: "flex", flexDirection: "column", alignItems: "stretch", gap: "7px", width: "100%", textAlign: "left", p: "9px", borderRadius: "12px", border: "2px solid", borderColor: isSelected ? "text.primary" : "divider", ...focusRing }}
            >
              <Box sx={{ containerType: "inline-size", minWidth: 0 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: "9px", minWidth: 0 }}>
                  <Box sx={{ display: "flex", [NARROW]: { display: "none" } }}>
                    <LetterFace name={name} seed={inv.Customer?.customer_id ?? inv.customer_id} size={38} />
                  </Box>
                  <Box sx={{ flex: 1, minWidth: 0, display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gridTemplateAreas: '"name total" "meta meta"', alignItems: "baseline", columnGap: "6px", [NARROW]: { gridTemplateColumns: "auto minmax(0, 1fr)", gridTemplateAreas: '"name name" "total meta"' } }}>
                    <Typography title={name} sx={{ gridArea: "name", fontWeight: 800, fontSize: 14, minWidth: 0, overflowWrap: "break-word", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{name}</Typography>
                    <Typography sx={{ gridArea: "total", fontWeight: 800, fontSize: 15, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{rs(Number(inv.total_amount) || 0)}</Typography>
                    <Box sx={{ gridArea: "meta", display: "flex", alignItems: "center", gap: "6px", minWidth: 0, flexWrap: "wrap" }}>
                      <Meta parts={[`INV-${inv.invoice_id}`, formatDateTime(inv.issued_date || inv.createdAt, dayWords)]} />
                      {sold && <SoldMark kind={inv.bill_kind} count={Number(inv.items_sold_count) || 0} />}
                    </Box>
                  </Box>
                </Box>
              </Box>
              <BillStatusBoxes invoice={inv} size="small" />
            </ButtonBase>
          );
        })}

      {!isSearchMode && displayInvoices.length < currentFilterTotal && (
        <Button
          variant="outlined"
          color="inherit"
          onClick={() => setPageSize((prev) => prev + 25)}
          disabled={isFetching}
          startIcon={isFetching ? <CircularProgress size={14} /> : undefined}
          sx={{ minHeight: 44, borderRadius: "10px", fontWeight: 700, borderColor: "divider", fontVariantNumeric: "tabular-nums" }}
        >
          {t("invoices.ManageInvoiceViews.loadMoreInvoicesRemaining", { value: currentFilterTotal - displayInvoices.length })}
        </Button>
      )}
    </Box>
  );
}

// ============================================================================
// PANE 2: WHAT: the three boxes, who has it, each machine and the goods
// ============================================================================
export function ManageLedgerPanel({
  invoice,
  onOpenReturn,
  onOpenMoney,
}: {
  invoice: any;
  onOpenReturn: () => void;
  onOpenMoney?: () => void;
}) {
  const { t } = useTranslation();
  const vaultMutation = useToggleVault();
  const [giveBackOpen, setGiveBackOpen] = useState(false);
  useEffect(() => setGiveBackOpen(false), [invoice?.invoice_id]);
  if (!invoice)
    return (
      <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 1.5, p: 2, color: "text.secondary", textAlign: "center" }}>
        <Icon name="list" size={48} />
        <Typography sx={{ fontWeight: 600, fontSize: 14 }}>{t("invoices.ManageInvoiceViews.selectAnInvoiceFromThe")}</Typography>
      </Box>
    );

  const lines = linesOf(invoice);
  const saleLines = normalizeSaleLines(invoice);
  const saleOnly = invoice.bill_kind === "sale" || (lines.length === 0 && saleLines.length > 0);
  const returnTraces = returnTracesOf(invoice);
  const summary = summariseInvoice(lines, undefined, {
    issuedAt: invoice.issued_date || invoice.createdAt,
    backAtFor: (line) => lastBackAt(line, iterationsFor(line.line_id, returnTraces)),
  });
  const status = billStatus(invoice);
  const canTakeBack = invoice.status === "Active" && !saleOnly;
  const canGiveBack = status.id.state === "held" && invoice.status !== "Completed";
  const name = customerName(invoice) || t("invoices.ManageInvoiceViews.unknown");

  return (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", p: "12px", display: "flex", flexDirection: "column", gap: "14px", "& > *": { flexShrink: 0 } }}>
        <BillStatusBoxes
          invoice={invoice}
          size="big"
          onPress={{
            money: onOpenMoney,
            machines: canTakeBack && status.machines.out > 0 ? onOpenReturn : undefined,
            id: canGiveBack ? () => setGiveBackOpen(true) : undefined,
          }}
        />

        <Box sx={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <LetterFace name={name} seed={invoice.Customer?.customer_id ?? invoice.customer_id} size={50} />
          <Box sx={{ flex: "1 1 120px", minWidth: 0 }}>
            <Typography sx={{ fontSize: 18, fontWeight: 800, overflowWrap: "break-word" }}>{name}</Typography>
            <Meta parts={[invoice.Customer?.phone_number]} />
          </Box>
          <Box sx={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
            <Typography sx={{ fontSize: 13, color: "text.secondary" }}>{saleOnly ? t("invoices.billWindow.total") : t("orders.ledger.costToday")}</Typography>
            <Typography data-testid="cost-today" sx={{ fontSize: 22, fontWeight: 800 }}>{rs(saleOnly ? invoiceTotals(invoice).total : summary.costToday)}</Typography>
          </Box>
        </Box>

        <Box>
          <Meta
            parts={[
              !saleOnly && summary.earliestOut && t("orders.ledger.outSince", { date: formatDisplayDate(summary.earliestOut) }),
              summary.outCount > 0 && t("orders.ledger.machinesOut", { count: summary.outCount }),
              summary.returnedCount > 0 && t("orders.ledger.machinesReturned", { count: summary.returnedCount }),
              summary.overdueCount > 0 && t("orders.ledger.overdueCount", { count: summary.overdueCount }),
            ]}
          />
          <Meta
            parts={[
              invoice.job_site && `${t("invoices.billWindow.jobSite")}: ${invoice.job_site}`,
              invoice.customer_po && `${t("invoices.billWindow.po")}: ${invoice.customer_po}`,
            ]}
          />
          {summary.lateFeeToday > 0 && <Meta parts={[t("orders.ledger.lateFeeNote", { amount: rs(summary.lateFeeToday) })]} />}
          {summary.extraDaysToday > 0 && <Meta parts={[t("orders.ledger.extraDaysNote", { amount: rs(summary.extraDaysToday) })]} />}
        </Box>

        <Machines invoice={invoice} lines={lines} info={summary.lines} />
        <Goods invoice={invoice} onBeforeReturn={() => {}} />
        <HardwareItems invoice={invoice} />

        {/* Reviews thread — staff-only ratings + comments for this invoice */}
        <PlanPart feature="invoices.reviews"><InvoiceReviewsSection invoiceId={invoice.invoice_id} /></PlanPart>
      </Box>

      {canTakeBack && (
        <Box sx={{ flexShrink: 0, display: "flex", p: "12px", borderTop: "1px solid", borderColor: "divider" }}>
          <BigAction data-testid="take-back-btn" icons={[<Icon key="w" name="what" size={28} />]} label={t("invoices.pay.takeBack")} onClick={onOpenReturn} />
        </Box>
      )}

      <GiveBackDocDialog invoice={invoice} open={giveBackOpen} onClose={() => setGiveBackOpen(false)} onConfirm={() => vaultMutation.mutate(invoice.invoice_id)} />
    </Box>
  );
}

// Reviews section embedded into the ledger so the operator can record a star
// rating + note without leaving the manage panel. The composer triggers
// recomputation of Customer.rating in the backend.
function InvoiceReviewsSection({ invoiceId }: { invoiceId: number }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const { data: reviews = [], isLoading } = useInvoiceReviews(invoiceId);
  return (
    <Accordion
      expanded={expanded}
      onChange={() => setExpanded(!expanded)}
      disableGutters
      elevation={0}
      sx={{
        border: "1px solid",
        borderColor: "divider",
        borderRadius: "12px !important",
        overflow: "hidden",
        "&:before": { display: "none" },
      }}
    >
      <AccordionSummary
        expandIcon={<ExpandMoreIcon />}
        sx={{
          px: 2,
          py: 0.5,
          minHeight: 44,
          "&.Mui-expanded": { minHeight: 44, borderBottom: "1px solid", borderColor: "divider" },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, width: "100%", pr: 1 }}>
          <Typography sx={{ fontWeight: 800, fontSize: 14 }}>{t("orders.reviewsHeader")}</Typography>
          <Chip
            size="small"
            label={t("invoices.entries", { count: reviews.length })}
            sx={{ fontSize: 12, fontWeight: 700 }}
          />
        </Box>
      </AccordionSummary>
      <AccordionDetails sx={{ p: 2, display: "flex", flexDirection: "column", gap: 1.5, maxHeight: 320, overflowY: "auto" }}>
        <ReviewThread invoiceId={invoiceId} reviews={reviews} isLoading={isLoading} />
        <ReviewComposer invoiceId={invoiceId} />
      </AccordionDetails>
    </Accordion>
  );
}

// ============================================================================
// PANE 3: FINANCIAL PANEL — lives in ./ManageFinancialPanel.tsx
// ============================================================================
export { ManageFinancialPanel } from "./ManageFinancialPanel";
