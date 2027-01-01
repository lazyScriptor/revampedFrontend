import { equipmentName } from "@/lib/equipmentName";
import { BillStatusBoxes } from "./BillStatusBoxes";
import { memo, useState, useEffect, useId, useMemo, useRef, type KeyboardEvent } from "react";
import { formatDateTime } from "@/lib/dates";
import {
  Box,
  Typography,
  CircularProgress,
  IconButton,
  Tooltip,
  Button,
  ButtonBase,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  InputBase,
  Alert,
} from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { CustomerFormDialog } from "@/features/customers/components/CustomerFormDialog";

import { usePosCustomerSearch } from "../hooks/usePosSearch";
import { SearchProgress, SkeletonListRows } from "@/components/ui/loading";
import { useCustomerDetails, useCustomerInvoices } from "@/features/customers/hooks/useCustomerHooks";
import { ReadOnlyInvoiceModal } from "./ReadOnlyInvoiceModal";
import { useCanPerform } from "@/components/auth/Can";
import { usePlanChecker } from "@/features/plan/usePlan";
import {
  usePhoneContactSearch,
  useUsePhoneContact,
} from "@/features/phone-assistant/hooks/usePhoneContacts";
import type { PhoneContactMatch } from "@/features/phone-assistant/api/phoneAssistantApi";
import { useTranslation } from "react-i18next";
import { isContactSearch, MIN_CONTACT_SEARCH_DIGITS } from "@/lib/phoneSearch";
import { CustomerPriceLevelChip, PosWalkInButton } from "@/features/retail/pos/PosWalkInControl";
import { CustomerPhotoButton } from "@/features/customers/photos/CustomerPhotos";
import { RiskCard } from "@/features/customers/risk/RiskCard";
import { useNewBillRisk } from "@/features/customers/risk/risk.api";
import { CustomerBadge } from "@/features/customers/components/CustomerBadge";
import { usePosCartStore } from "../store/posCartStore";
import { Icon, LetterFace } from "@/components/ui/pictures";
import { focusRing, LinkButton, money, NUM, PickTile, RED, WARN, AMBER } from "./newBill/shared";

const contactPhone = (contact: PhoneContactMatch) =>
  contact.raw_phone ||
  (contact.phone_e164.startsWith("94") && contact.phone_e164.length === 11
    ? `0${contact.phone_e164.slice(2)}`
    : contact.phone_e164);

const ROW = {
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-start",
  gap: "11px",
  width: "100%",
  minHeight: 60,
  p: "8px",
  borderRadius: "12px",
  textAlign: "left",
} as const;

interface PosCustomerPanelProps {
  selectedCustomer: any | null;
  onSelectCustomer: (customer: any | null) => void;
  onBehalfOfCustomer?: any | null;
  onChangeOnBehalfOfCustomer?: (c: any | null) => void;
}

export const PosCustomerPanel = memo(function PosCustomerPanel({
  selectedCustomer,
  onSelectCustomer,
  onBehalfOfCustomer,
  onChangeOnBehalfOfCustomer,
}: PosCustomerPanelProps) {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const canPlan = usePlanChecker();
  const canSearchPhoneContacts = useCanPerform("phone_contacts:view") && canPlan("phone_assistant");

  const [inputValue, setInputValue] = useState("");
  // D2: a machine picked for the walk-in waits in the cart store while we ask for a named customer.
  const customerPrompt = usePosCartStore((s) => s.customerPrompt);
  const heldMachine = usePosCartStore((s) => s.pendingRental);
  const cancelCustomerPrompt = usePosCartStore((s) => s.cancelCustomerPrompt);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const listId = useId();
  // The row the arrow keys are on; -1 = none, so a stray Enter picks nobody.
  const [activeRow, setActiveRow] = useState(-1);
  useEffect(() => {
    if (!customerPrompt) return;
    setInputValue("");
    searchRef.current?.focus();
  }, [customerPrompt]);
  const [newCustomerOpen, setNewCustomerOpen] = useState(false);
  const [selectedPreviewInvoice, setSelectedPreviewInvoice] = useState<any | null>(null);
  const [pendingContact, setPendingContact] = useState<PhoneContactMatch | null>(null);
  const [contactPrefill, setContactPrefill] = useState<
    { first_name: string; last_name: string; phone_number: string } | undefined
  >(undefined);
  const [sourceContactId, setSourceContactId] = useState<number | null>(null);
  const [contactUseError, setContactUseError] = useState<string | null>(null);

  const { data: searchResults = [], isLoading, isFetching: searchFetching } = usePosCustomerSearch(inputValue);
  // Phone contacts stay hidden until the full number is typed (MIN_CONTACT_SEARCH_DIGITS).
  const shouldSearchPhoneContacts =
    canSearchPhoneContacts &&
    isContactSearch(inputValue) &&
    !isLoading &&
    searchResults.length === 0;
  const {
    data: contactMatches = [],
    isLoading: phoneContactsLoading,
  } = usePhoneContactSearch(inputValue, shouldSearchPhoneContacts);
  const useContactMut = useUsePhoneContact();

  // Fetch nested parent + workers for the selected customer so we know whether
  // to surface the "rent on behalf of" picker. Skipped until something is
  // actually selected.
  const { data: selectedCustomerDetails } = useCustomerDetails(
    selectedCustomer?.customer_id ?? null,
  );

  // Fetch client invoices & live stats (Total, Active, Completed) with caching
  const { data: customerInvoicesData, isLoading: loadingInvoices } = useCustomerInvoices(
    selectedCustomer?.customer_id ?? null,
  );
  const invoiceStats = customerInvoicesData?.stats || { total: 0, active: 0, completed: 0 };
  const pastInvoices = customerInvoicesData?.invoices || [];

  const relDate = (dateStr: string) => formatDateTime(dateStr, { today: t("time.today"), yesterday: t("time.yesterday") });

  const relationshipOptions = useMemo(() => {
    const list: Array<{ id: number; label: string; subtitle: string; data: any; relation: "parent" | "worker" }> = [];
    const detail = selectedCustomerDetails || selectedCustomer;
    if (!detail) return list;
    if (detail.ParentCompany && detail.ParentCompany.customer_id) {
      const p = detail.ParentCompany;
      const name = p.company_name || `${p.first_name || ""} ${p.last_name || ""}`.trim();
      list.push({
        id: p.customer_id,
        label: name,
        subtitle: t("invoices.PosCustomerPanel.linkedParent"),
        data: p,
        relation: "parent",
      });
    }
    if (Array.isArray(detail.Workers)) {
      detail.Workers.forEach((w: any) => {
        if (w?.status === "Blacklisted") return;
        list.push({
          id: w.customer_id,
          label: `${w.first_name} ${w.last_name}`,
          subtitle: t("invoices.PosCustomerPanel.linkedChildWorker"),
          data: w,
          relation: "worker",
        });
      });
    }
    return list;
  }, [selectedCustomerDetails, selectedCustomer, t]);

  // Reset the on-behalf selection whenever the actor customer changes —
  // a beneficiary from a previous customer never applies to a new one.
  useEffect(() => {
    if (onBehalfOfCustomer && onChangeOnBehalfOfCustomer) {
      onChangeOnBehalfOfCustomer(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCustomer?.customer_id]);

  const { data: newBill } = useNewBillRisk(selectedCustomer, onBehalfOfCustomer?.customer_id);
  const isBlacklisted = selectedCustomer?.status === "Blacklisted";
  const hasWallet = Number(selectedCustomer?.deposit_balance) > 0;
  const idInVault = selectedCustomer?.is_id_retained_currently;

  const displayName = (c: any) =>
    c?.customer_type === "Business"
      ? c?.company_name
      : `${c?.first_name} ${c?.last_name}`;


  // Turn whatever the cashier already typed into form pre-fill: phone, NIC or name.
  const prefill = useMemo(() => {
    const q = inputValue.trim();
    if (!q) return undefined;
    if (/^\+?\d{9,12}$/.test(q) && !/^\d{12}$/.test(q)) return { phone_number: q };
    if (/^\d{9}[vVxX]$|^\d{12}$/.test(q)) return { nic_number: q.toUpperCase() };
    const [first, ...rest] = q.split(/\s+/);
    return { first_name: first, last_name: rest.join(" ") };
  }, [inputValue]);

  const closeContact = () => {
    setPendingContact(null);
    setContactUseError(null);
  };

  const openNewCustomer = () => {
    setContactPrefill(undefined);
    setSourceContactId(null);
    setNewCustomerOpen(true);
  };

  const pick = (customer: any) => {
    onSelectCustomer(customer);
    setInputValue("");
    setActiveRow(-1);
  };

  const searching = !selectedCustomer || customerPrompt;
  const typed = inputValue.trim();
  const results = searchResults.filter((c: any) => c.customer_id !== selectedCustomer?.customer_id);
  const waiting = isLoading && results.length === 0 && typed.length >= 2;
  const nothing = !waiting && results.length === 0 && typed.length >= 2;

  const onSearchKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (results.length === 0) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActiveRow((i) => (i < 0 && step < 0 ? results.length - 1 : (i + step + results.length) % results.length));
    } else if (e.key === "Enter" && results[activeRow]) {
      e.preventDefault();
      pick(results[activeRow]);
    } else if (e.key === "Escape") {
      setInputValue("");
      setActiveRow(-1);
    }
  };

  useEffect(() => {
    if (activeRow >= 0) document.getElementById(`${listId}-${activeRow}`)?.scrollIntoView?.({ block: "nearest" });
  }, [activeRow, listId]);

  const stars = selectedCustomer?.rating ? Number(selectedCustomer.rating) : 5;
  // The full record has the newest figures; the picked search row shows at once.
  const badgeCustomer = selectedCustomer && { ...selectedCustomer, ...(selectedCustomerDetails?.customer_id === selectedCustomer.customer_id ? selectedCustomerDetails : {}) };
  // 5 stars is only where every new customer starts.
  const notRated = badgeCustomer?.is_rated === false;
  const linkedHint = t(
    relationshipOptions.some((o) => o.relation === "parent") && relationshipOptions.some((o) => o.relation === "worker")
      ? "invoices.PosCustomerPanel.linkedBoth"
      : relationshipOptions.some((o) => o.relation === "parent")
        ? "invoices.PosCustomerPanel.linkedParent"
        : "invoices.PosCustomerPanel.linkedWorker",
  );
  const stats = [
    { key: "total", icon: "list" as const, value: invoiceStats.total, label: t("nav.invoices") },
    { key: "open", icon: "clock" as const, value: invoiceStats.active, label: t("invoices.newBill.open") },
    { key: "done", icon: "ok" as const, value: invoiceStats.completed, label: t("invoices.newBill.done") },
  ];

  // The new customer takes the whole panel; the search comes back when it is closed or saved.
  if (newCustomerOpen) {
    return (
      <CustomerFormDialog
        open={newCustomerOpen}
        onClose={() => {
          setNewCustomerOpen(false);
          setContactPrefill(undefined);
          setSourceContactId(null);
        }}
        prefill={contactPrefill ?? prefill}
        sourceContactId={sourceContactId}
        pickExisting
        inline
        onCreated={(c) => {
          setContactPrefill(undefined);
          setSourceContactId(null);
          queryClient.invalidateQueries({ queryKey: ["phone-contacts"] });
          if (c?.customer_id) {
            onSelectCustomer(c);
            setInputValue("");
          }
        }}
      />
    );
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: "10px", "& > *": { flexShrink: 0 } }}>
      {customerPrompt && (
        <Alert
          severity="info"
          data-testid="rent-needs-customer"
          sx={{ py: 0, alignItems: "center", borderRadius: "10px" }}
          action={
            <IconButton aria-label={t("common.cancel")} onClick={cancelCustomerPrompt} sx={{ width: 44, height: 44 }}>
              <Icon name="x" size={18} />
            </IconButton>
          }
        >
          <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{t("retail.pos.rentNeedsCustomer")}</Typography>
          {heldMachine && <Typography sx={{ fontSize: 13, color: "text.secondary" }}>{heldMachine.equipment_name}</Typography>}
        </Alert>
      )}

      {searching && (
        <Box sx={{ position: "relative" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: "10px", height: 48, px: "12px", border: "1px solid", borderColor: "divider", borderRadius: "10px", color: "text.secondary", "&:focus-within": { borderColor: "text.primary" } }}>
            <Icon name="find" size={22} />
            <InputBase
              inputRef={searchRef}
              value={inputValue}
              onChange={(e) => {
                setInputValue(e.target.value);
                setActiveRow(-1);
              }}
              onKeyDown={onSearchKey}
              placeholder={t("invoices.PosCustomerPanel.scanNicPhoneOrName")}
              slotProps={{
                input: {
                  role: "combobox",
                  "aria-label": t("invoices.PosCustomerPanel.scanNicPhoneOrName"),
                  "aria-expanded": results.length > 0,
                  "aria-controls": listId,
                  "aria-autocomplete": "list",
                  "aria-activedescendant": results[activeRow] ? `${listId}-${activeRow}` : undefined,
                  autoComplete: "off",
                },
              }}
              sx={{ flex: 1, minWidth: 0, fontSize: 16, color: "text.primary" }}
            />
            {inputValue && (
              <IconButton aria-label={t("common.clear")} onClick={() => setInputValue("")} sx={{ width: 44, height: 44, mr: "-12px" }}>
                <Icon name="x" size={18} />
              </IconButton>
            )}
          </Box>
          <SearchProgress active={searchFetching && typed.length > 0} />
        </Box>
      )}

      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: "14px" }}>
        {searching && (
          <Tooltip title={t("invoices.PosCustomerPanel.newCustomerHint")}>
            <span>
              <LinkButton icon="plus" onClick={openNewCustomer} aria-label={t("invoices.PosCustomerPanel.newCustomer")}>
                {t("invoices.newBill.newPerson")}
              </LinkButton>
            </span>
          </Tooltip>
        )}
        {/* hidden once someone is chosen, but kept so F8 still works */}
        <Box sx={{ display: searching ? "contents" : "none" }}>
          <PosWalkInButton selectedCustomerId={selectedCustomer?.customer_id ?? null} onSelectCustomer={pick} />
        </Box>
      </Box>

      {searching && (
        <>
          <Box component="ul" id={listId} role="listbox" aria-label={t("invoices.selectCustomer")} sx={{ listStyle: "none", m: 0, p: 0 }}>
            {results.map((option: any, i: number) => (
              <ButtonBase
                key={option.customer_id}
                id={`${listId}-${i}`}
                component="li"
                role="option"
                aria-selected={i === activeRow}
                onClick={() => pick(option)}
                sx={{ ...ROW, bgcolor: i === activeRow ? "surface.muted" : "transparent", "&:hover": { bgcolor: "surface.muted" }, ...focusRing }}
              >
                {/* the blocked mark sits on the face, so it never covers the number */}
                <Box component="span" sx={{ position: "relative", flexShrink: 0, lineHeight: 0 }}>
                  <LetterFace name={displayName(option)} seed={option.customer_id} size={46} />
                  {option.status === "Blacklisted" && (
                    <Box component="span" role="img" aria-label={t("invoices.PosCustomerPanel.blocked")} sx={{ position: "absolute", right: -6, bottom: -5, width: 24, height: 24, borderRadius: "50%", bgcolor: "background.paper", color: RED, display: "grid", placeItems: "center" }}>
                      <Icon name="broke" size={18} />
                    </Box>
                  )}
                </Box>
                <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
                  <Box component="span" sx={{ display: "block", fontWeight: 700, fontSize: 15, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {displayName(option)}
                  </Box>
                  <Box component="span" sx={{ display: "block", fontSize: 13, color: "text.secondary", ...NUM }}>
                    {option.phone_number || option.nic_number || t("invoices.PosCustomerPanel.noNic")}
                  </Box>
                  <Box component="span" sx={{ display: "block", mt: "3px", "&:empty": { display: "none" } }}>
                    <CustomerBadge customer={option} placement="pos" />
                  </Box>
                </Box>
              </ButtonBase>
            ))}
          </Box>

          {waiting && <SkeletonListRows rows={3} dense sx={{ py: 0.5 }} />}

          {nothing && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
              <Typography sx={{ fontSize: 14, fontWeight: 700 }}>{t("invoices.PosCustomerPanel.noClientsFound")}</Typography>
              {canSearchPhoneContacts && !isContactSearch(inputValue) && (
                <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
                  {t("phoneAssistant.posFallback.typeFullNumber", { digits: MIN_CONTACT_SEARCH_DIGITS })}
                </Typography>
              )}
              {shouldSearchPhoneContacts && (phoneContactsLoading || contactMatches.length > 0) && (
                <Box sx={{ p: "8px", borderRadius: "12px", bgcolor: "surface.muted" }}>
                  <Typography sx={{ fontSize: 13, fontWeight: 800, color: "text.secondary", px: "4px" }}>
                    {t("phoneAssistant.posFallback.fromPhoneContacts")}
                  </Typography>
                  {phoneContactsLoading ? (
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, p: "8px" }}>
                      <CircularProgress size={14} />
                      <Typography sx={{ fontSize: 13 }}>{t("phoneAssistant.posFallback.searchingContacts")}</Typography>
                    </Box>
                  ) : (
                    contactMatches.map((contact) => (
                      <ButtonBase
                        key={contact.contact_id}
                        onClick={() => {
                          setContactUseError(null);
                          setPendingContact(contact);
                          // the search empties as the question opens, so the contact's own number is sent
                          setInputValue("");
                        }}
                        sx={{ ...ROW, minHeight: 48, p: "4px 6px", ...focusRing }}
                      >
                        <Box component="span" sx={{ flex: 1, minWidth: 0 }}>
                          <Box component="span" sx={{ display: "block", fontWeight: 700, fontSize: 14 }}>{contact.display_name}</Box>
                          <Box component="span" sx={{ display: "block", fontSize: 13, color: "text.secondary", ...NUM }}>{contactPhone(contact)}</Box>
                        </Box>
                        {contact.device_label && (
                          <Box component="span" sx={{ fontSize: 13, color: "text.secondary" }}>{contact.device_label}</Box>
                        )}
                      </ButtonBase>
                    ))
                  )}
                </Box>
              )}
              <Button variant="contained" disableElevation startIcon={<Icon name="plus" size={18} />} onClick={openNewCustomer} sx={{ minHeight: 44, borderRadius: "10px", fontWeight: 700, alignSelf: "flex-start" }}>
                {t("invoices.PosCustomerPanel.addAsNew", { query: inputValue })}
              </Button>
            </Box>
          )}
        </>
      )}

      {selectedCustomer && !customerPrompt && (
        <>
          <Box data-testid="selected-customer" sx={{ position: "relative", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 13px" }}>
            <LetterFace name={displayName(selectedCustomer)} seed={selectedCustomer.customer_id} size={72} />
            <Box sx={{ flex: "1 1 100px", minWidth: 0, pr: "52px" }}>
              <Typography sx={{ fontWeight: 700, fontSize: 18, overflowWrap: "anywhere" }}>{displayName(selectedCustomer)}</Typography>
              <Typography sx={{ fontSize: 13, color: "text.secondary", ...NUM }}>{selectedCustomer.phone_number}</Typography>
              {notRated ? (
                <Typography data-testid="not-rated" sx={{ fontSize: 13, color: "text.secondary", mt: "3px" }}>{t("customers.badge.notRated")}</Typography>
              ) : (
              <Box
                role="img"
                aria-label={`${t("invoices.newBill.trust")} ${stars.toFixed(1)} / 5`}
                title={`${t("invoices.newBill.trust")} ${stars.toFixed(1)} / 5`}
                sx={{ display: "flex", alignItems: "center", mt: "3px" }}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <Box key={n} component="span" sx={{ color: n <= Math.round(stars) ? AMBER : "var(--gg-line, #D5DAE2)" }}>
                    <Icon name="star" size={16} />
                  </Box>
                ))}
                <Box component="span" sx={{ ml: "4px", fontSize: 13, color: "text.secondary", ...NUM }}>{stars.toFixed(1)}</Box>
              </Box>
              )}
              <Box sx={{ mt: "6px", "&:empty": { display: "none" } }}>
                <CustomerBadge customer={badgeCustomer} placement="pos" />
              </Box>
            </Box>
            <Tooltip title={t("invoices.PosCustomerPanel.removeSelection")}>
              <IconButton aria-label={t("invoices.PosCustomerPanel.removeSelection")} onClick={() => onSelectCustomer(null)} sx={{ width: 48, height: 48, border: "1px solid", borderColor: "divider", borderRadius: "10px", position: "absolute", top: 0, right: 0, bgcolor: "background.paper" }}>
                <Icon name="x" size={20} />
              </IconButton>
            </Tooltip>
          </Box>

          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 10px", fontSize: 13, color: "text.secondary", ...NUM }}>
            {selectedCustomer.customer_type === "Business" && <span>{selectedCustomer.customer_type}</span>}
            {selectedCustomer.nic_number && (
              <Box component="span" sx={{ display: "flex", alignItems: "center", gap: "5px" }}>
                <Icon name="nic" size={16} />
                {selectedCustomer.nic_number}
              </Box>
            )}
            <CustomerPriceLevelChip customer={selectedCustomer} />
          </Box>

          {!selectedCustomer.is_walk_in && <CustomerPhotoButton key={selectedCustomer.customer_id} customerId={selectedCustomer.customer_id} name={displayName(selectedCustomer)} />}

          {isBlacklisted && (
            <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "8px", p: "14px", borderRadius: "9px", bgcolor: "var(--gg-bad-soft, #FBE0DD)", color: RED, fontWeight: 800, fontSize: 17 }}>
              <Icon name="broke" size={20} />
              {t("invoices.newBill.doNotGive")}
            </Box>
          )}

          {!isBlacklisted && newBill?.risk && <RiskCard risk={newBill.risk} customerId={selectedCustomer.customer_id} warnOnly={newBill.mode === "warn"} />}

          {/* three across; with the wallet 2 × 2, or four across when they fit */}
          <Box sx={{ containerType: "inline-size" }}>
          <Box sx={{ display: "grid", gridTemplateColumns: hasWallet ? "repeat(2, minmax(0, 1fr))" : "repeat(3, minmax(0, 1fr))", gap: "8px", "@container (min-width: 290px)": hasWallet ? { gridTemplateColumns: "repeat(4, minmax(0, 1fr))" } : {} }}>
            {[...stats, ...(hasWallet ? [{ key: "wallet", icon: "cash" as const, value: money(Number(selectedCustomer.deposit_balance)), label: t("invoices.newBill.wallet") }] : [])].map((stat) => (
              <Box key={stat.key} data-testid={`stat-${stat.key}`} sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", minWidth: 0, p: "8px 4px", borderRadius: "10px", bgcolor: "surface.muted", textAlign: "center", fontWeight: 800, fontSize: 18, ...NUM }}>
                <Icon name={stat.icon} size={20} />
                {loadingInvoices && stat.key !== "wallet" ? "…" : stat.value}
                <Box component="small" sx={{ fontSize: 12, fontWeight: 600, color: "text.secondary" }}>{stat.label}</Box>
              </Box>
            ))}
          </Box>
          </Box>

          {idInVault && (
            <Box sx={{ display: "flex", alignItems: "center", gap: "8px", p: "10px 12px", borderRadius: "10px", bgcolor: "var(--gg-warn-soft, #FEF0CC)", color: WARN, fontSize: 13, fontWeight: 700 }}>
              <Icon name="nic" size={20} />
              {t("invoices.PosCustomerPanel.physicalIdCurrentlyInThe")}
            </Box>
          )}

          {/* For whom — only when this customer has a parent and/or workers */}
          {relationshipOptions.length > 0 && onChangeOnBehalfOfCustomer && (canPlan("invoices.on_behalf") || onBehalfOfCustomer) && (
            <Box role="group" aria-label={linkedHint} title={linkedHint} data-testid="for-whom" sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <PickTile pressed={!onBehalfOfCustomer} onClick={() => onChangeOnBehalfOfCustomer(null)}>
                <LetterFace name={displayName(selectedCustomer)} seed={selectedCustomer.customer_id} size={32} />
                {t("invoices.newBill.self")}
              </PickTile>
              {relationshipOptions.map((opt) => (
                <PickTile key={opt.id} pressed={onBehalfOfCustomer?.customer_id === opt.id} onClick={() => onChangeOnBehalfOfCustomer(opt.data)} label={t("invoices.PosCustomerPanel.onBehalfOf", { label: opt.label })}>
                  <LetterFace name={opt.label} seed={opt.id} size={32} />
                  {opt.label}
                </PickTile>
              ))}
            </Box>
          )}

          <Box sx={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            {loadingInvoices && <SkeletonListRows rows={3} avatar={false} dense />}
            {!loadingInvoices && pastInvoices.length === 0 && (
              <Typography sx={{ fontSize: 13, color: "text.secondary", textAlign: "center", py: 1 }}>
                {t("invoices.PosCustomerPanel.noPreviousInvoicesForThis")}
              </Typography>
            )}
            {!loadingInvoices &&
              pastInvoices.map((inv: any) => {
                const invLines = inv.InvoiceLines || inv.lines || [];
                const equipSummary = invLines
                  .map((l: any) => equipmentName(l.Equipment, i18n.language) || t("invoices.PosCustomerPanel.asset"))
                  .filter(Boolean)
                  .slice(0, 2)
                  .join(", ");
                const moreEquipCount = Math.max(0, invLines.length - 2);
                return (
                  <ButtonBase
                    key={inv.invoice_id}
                    data-testid="old-bill"
                    onClick={() => setSelectedPreviewInvoice(inv)}
                    sx={{ ...ROW, flexDirection: "column", alignItems: "stretch", gap: "6px", "&:hover": { bgcolor: "surface.muted" }, ...focusRing }}
                  >
                    <Box component="span" sx={{ display: "block", minWidth: 0 }}>
                      <Box component="span" sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", columnGap: "6px", fontWeight: 700, fontSize: 15, whiteSpace: "nowrap", ...NUM }}>
                        <span>INV-{inv.invoice_id}</span>
                        <span>{money(Number(inv.total_amount || 0))}</span>
                      </Box>
                      <Box component="span" sx={{ display: "block", fontSize: 13, color: "text.secondary", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", ...NUM }}>
                        {relDate(inv.issued_date || inv.createdAt)}
                        {equipSummary ? ` · ${equipSummary}${moreEquipCount > 0 ? t("invoices.PosCustomerPanel.more", { moreEquipCount }) : ""}` : ""}
                      </Box>
                    </Box>
                    <BillStatusBoxes invoice={inv} size="small" />
                  </ButtonBase>
                );
              })}
          </Box>
        </>
      )}

      <Dialog
        open={Boolean(pendingContact)}
        onClose={() => {
          if (!useContactMut.isPending) {
            closeContact();
          }
        }}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 800 }}>
          {t("phoneAssistant.posFallback.confirmTitle")}
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          <Typography variant="body2" color="text.secondary">
            {t("phoneAssistant.posFallback.confirmBody")}
          </Typography>
          {pendingContact && (
            <Box sx={{ p: "12px", borderRadius: "12px", bgcolor: "surface.muted" }}>
              <Typography sx={{ fontWeight: 700, fontSize: 15 }}>{pendingContact.display_name}</Typography>
              <Typography sx={{ fontSize: 13, color: "text.secondary", ...NUM }}>
                {contactPhone(pendingContact)}
                {pendingContact.device_label ? ` · ${pendingContact.device_label}` : ""}
              </Typography>
            </Box>
          )}
          {contactUseError && <Alert severity="error">{contactUseError}</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={closeContact}
            disabled={useContactMut.isPending}
            color="inherit"
          >
            {t("common.cancel")}
          </Button>
          <Button
            variant="contained"
            disabled={useContactMut.isPending || !pendingContact}
            onClick={async () => {
              if (!pendingContact) return;
              setContactUseError(null);
              try {
                const res = await useContactMut.mutateAsync({
                  contactId: pendingContact.contact_id,
                  phone: inputValue.trim() || pendingContact.raw_phone || pendingContact.phone_e164,
                });
                setContactPrefill({
                  first_name: res.first_name,
                  last_name: res.last_name,
                  phone_number: res.phone_number,
                });
                setSourceContactId(res.contact_id);
                setPendingContact(null);
                setNewCustomerOpen(true);
              } catch (err: any) {
                setContactUseError(err?.message || t("phoneAssistant.posFallback.useFailed"));
              }
            }}
            sx={{ fontWeight: 700, textTransform: "none" }}
          >
            {useContactMut.isPending
              ? t("phoneAssistant.posFallback.usingContact")
              : t("phoneAssistant.posFallback.confirmAction")}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Read-only mobile-friendly invoice details preview modal */}
      <ReadOnlyInvoiceModal
        open={Boolean(selectedPreviewInvoice)}
        onClose={() => setSelectedPreviewInvoice(null)}
        invoice={selectedPreviewInvoice}
      />
    </Box>
  );
});
