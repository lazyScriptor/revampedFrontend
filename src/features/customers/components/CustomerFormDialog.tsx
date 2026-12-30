import { useEffect, useMemo, useRef, useState, type FocusEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Autocomplete, Box, Button, ButtonBase, CircularProgress, Dialog, DialogActions, DialogContent, Switch, Tab, Tabs, TextField, useMediaQuery, useTheme } from "@mui/material";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "@/lib/api";
import { BigAction, DialogHead, Icon, LetterFace, dialogPaper, type IconName } from "@/components/ui/pictures";
import { OriginalArea } from "@/features/season/LookArea";
import { TONES } from "@/features/invoices/components/billWindow/parts";
import { PickTile } from "@/features/invoices/components/newBill/shared";
import { useDebounce } from "@/features/invoices/hooks/usePosSearch";
import { customerSchema, type Customer, type CustomerFormData } from "../schemas/customer.schema";
import { useCreateCustomer, useParentCustomerOptions, useUpdateCustomer, type ParentCustomerOption } from "../hooks/useCustomerHooks";
import { CustomerPhotos, SavedCustomerPhotos } from "../photos/CustomerPhotos";
import { attachPhotos, type CustomerPhoto } from "../photos/photos.api";
import { useIdReader } from "../photos/idReader.api";
import { useCardFill, type CardField } from "../photos/useCardFill";
import { CustomerCallsTab } from "./CustomerCallsTab";
import { CustomerTierCard } from "./CustomerTierCard";

interface CustomerFormDialogProps {
  open: boolean;
  onClose: () => void;
  initialData?: Customer | null;
  /** Called with the saved customer after a successful create (not edit). */
  onCreated?: (customer: any) => void;
  /** Pre-fill fields when opening the dialog to create a customer. */
  prefill?: Partial<Pick<CustomerFormData, "first_name" | "last_name" | "phone_number" | "nic_number">>;
  /** Phone contact id when creating a customer from an operator's phone contact. */
  sourceContactId?: number | null;
  /** When the ID is already here, offer that customer instead (handed to onCreated). */
  pickExisting?: boolean;
  /** Shown in place, filling the panel it sits in, instead of in a window over the page. */
  inline?: boolean;
}

interface IdOwner {
  customer_id: number;
  name: string;
  phone_number?: string;
  removed: boolean;
}

const EMPTY: CustomerFormData = {
  customer_type: "Individual",
  company_name: "",
  is_worker_for_company: false,
  parent_customer_id: null,
  first_name: "",
  last_name: "",
  nic_number: "",
  phone_number: "",
  address_line1: "",
  address_line2: "",
  is_id_retained_currently: false,
  deposit_balance: 0,
  status: "Active",
};

const labelOf = (p: Partial<ParentCustomerOption>) => (p.customer_type === "Business" && p.company_name ? p.company_name : `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim());
const customerOf = (res: any) => res?.data?.customer ?? res?.customer ?? res?.data ?? res;

/** Add or change a customer. */
export function CustomerFormDialog(props: CustomerFormDialogProps) {
  // Mounted fresh for every opening, so nothing of the last customer is left behind.
  return props.open ? <CustomerForm key={props.initialData?.customer_id ?? "new"} {...props} /> : null;
}

function CustomerForm({ onClose, initialData, onCreated, prefill, sourceContactId, pickExisting, inline }: CustomerFormDialogProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const client = useQueryClient();
  const editing = Boolean(initialData?.customer_id);
  const [tab, setTab] = useState<"details" | "calls">("details");
  const [tier, setTier] = useState<any>(initialData ?? null);
  const [photos, setPhotos] = useState<CustomerPhoto[]>([]);
  const [failed, setFailed] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const [sending, setSending] = useState(false);
  // Read when Save is pressed, which may be the very moment the photos arrive.
  const sendingNow = useRef(false);
  const photosNow = useRef<CustomerPhoto[]>([]);
  const arrived = useRef(0);
  const arrivedAtSave = useRef(0);
  const pressedWhileSending = useRef(false);
  /** Save was pressed while photos were still going up: it goes on by itself when they are in. */
  const [saveNext, setSaveNext] = useState(false);

  const create = useCreateCustomer();
  const update = useUpdateCustomer();
  const saving = create.isPending || update.isPending || busy;

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<CustomerFormData>({
    resolver: zodResolver(customerSchema) as any,
    mode: "onTouched",
    defaultValues: initialData
      ? {
          ...EMPTY,
          customer_type: initialData.customer_type,
          company_name: initialData.company_name || "",
          first_name: initialData.first_name,
          last_name: initialData.last_name,
          nic_number: initialData.nic_number,
          phone_number: initialData.phone_number,
          address_line1: initialData.address_line1 || "",
          address_line2: initialData.address_line2 || "",
          status: initialData.status,
          deposit_balance: Number(initialData.deposit_balance) || 0,
          is_id_retained_currently: Boolean(initialData.is_id_retained_currently),
          parent_customer_id: initialData.parent_customer_id ?? null,
          is_worker_for_company: Boolean(initialData.parent_customer_id),
        }
      : { ...EMPTY, ...prefill },
  });
  const v = watch();
  const name = v.customer_type === "Business" && v.company_name ? v.company_name : `${v.first_name} ${v.last_name}`.trim();
  const reader = useIdReader(!editing).data;
  const card = useCardFill({
    values: { nic_number: v.nic_number || "", first_name: v.first_name || "", last_name: v.last_name || "", address_line1: v.address_line1 || "" },
    set: (field: CardField, value) => setValue(field, value, { shouldDirty: true, shouldValidate: true }),
  });
  const [sampleNo, setSampleNo] = useState(0);
  /** Made-up details are in the boxes: they must never become a customer. */
  const isSample = sampleNo > 0 && card.anyToCheck;
  const [more, setMore] = useState(Boolean(initialData && (initialData.parent_customer_id || initialData.is_id_retained_currently || Number(initialData.deposit_balance) > 0 || initialData.status === "Blacklisted")));

  // One ID, one customer: asked while typing, before anything else is filled in for nothing.
  const nic = useDebounce((v.nic_number || "").trim(), 350);
  const nicChanged = nic.length >= 5 && nic !== initialData?.nic_number;
  const { data: owner } = useQuery({
    queryKey: ["customer-id-check", nic, initialData?.customer_id ?? null],
    queryFn: async (): Promise<IdOwner | null> => ((await api.get("/customers/check-id", { params: { nic, ...(initialData ? { exclude: initialData.customer_id } : {}) } })) as any)?.data?.customer ?? null,
    enabled: nicChanged,
    staleTime: 0,
    retry: false,
  });
  const taken = nicChanged && nic === (v.nic_number || "").trim() ? owner : null;

  const onSubmit = (data: CustomerFormData) => {
    if (taken || isSample) return;
    if (pressedWhileSending.current) {
      pressedWhileSending.current = false;
      return setSaveNext(true);
    }
    setFailed(null);
    const { is_worker_for_company, ...payload }: any = data;
    if (payload.customer_type === "Individual") payload.company_name = null;
    if (!is_worker_for_company) payload.parent_customer_id = null;
    const onError = (err: any) => {
      if (err?.code === "duplicate_nic") void client.invalidateQueries({ queryKey: ["customer-id-check"] });
      setFailed(err?.code === "duplicate_nic" ? null : err?.message || t("customerForm.notSaved"));
    };
    if (initialData) {
      update.mutate({ id: initialData.customer_id, data: payload }, { onSuccess: () => onClose(), onError });
      return;
    }
    if (sourceContactId) payload.source_contact_id = sourceContactId;
    if (photosNow.current.length) payload.photo_ids = photosNow.current.map((p) => p.photo_id);
    create.mutate(payload, {
      onSuccess: (created: any) => {
        onCreated?.(customerOf(created));
        onClose();
      },
      onError,
    });
  };

  const submit = handleSubmit(onSubmit as any);
  const submitNow = (e?: any) => {
    pressedWhileSending.current = sendingNow.current;
    arrivedAtSave.current = arrived.current;
    return submit(e);
  };
  const submitRef = useRef(submitNow);
  submitRef.current = submitNow;
  // When the photos did not go up, stop: the reason is shown and Save can be pressed again.
  useEffect(() => {
    if (!saveNext || sending) return;
    setSaveNext(false);
    if (arrived.current > arrivedAtSave.current) void submitRef.current();
  }, [saveNext, sending]);

  /** The person is already here: take them, with the photos made a moment ago. */
  const choose = async (who: IdOwner) => {
    setBusy(true);
    setFailed(null);
    try {
      const res: any = who.removed ? await api.post(`/customers/${who.customer_id}/restore`) : await api.get(`/customers/${who.customer_id}`);
      if (photos.length) await attachPhotos(who.customer_id, photos.map((p) => p.photo_id));
      void client.invalidateQueries({ queryKey: ["customer-photos", who.customer_id] });
      if (who.removed) void client.invalidateQueries({ queryKey: ["customers"] });
      onCreated?.(customerOf(res));
      onClose();
    } catch (err: any) {
      setFailed(err?.message || t("customerForm.notSaved"));
    } finally {
      setBusy(false);
    }
  };

  const text = (field: keyof CustomerFormData, label: string, extra: any = {}) => (
    <TextField
      fullWidth
      label={label}
      {...register(field)}
      error={Boolean(errors[field])}
      helperText={(errors[field]?.message as string | undefined) ?? (card.toCheck(field) ? t(field === "nic_number" && card.doubtful ? "customerForm.numberDoubtful" : "customerForm.check") : undefined)}
      autoComplete="off"
      {...(card.toCheck(field) ? { "data-check": field, sx: { "& .MuiOutlinedInput-root": { bgcolor: "var(--gg-warn-soft, #FEF0CC)" }, "& .MuiOutlinedInput-notchedOutline": { borderColor: "primary.main", borderWidth: 2 }, "& .MuiFormHelperText-root": { fontWeight: 700 } } } : {})}
      {...extra}
      slotProps={{ inputLabel: { shrink: v[field] ? true : undefined }, ...extra.slotProps, htmlInput: { style: { fontSize: 17, fontVariantNumeric: "tabular-nums" }, ...extra.slotProps?.htmlInput } }}
    />
  );
  const row = (icon: IconName, label: string, on: boolean, change: (on: boolean) => void, tone?: string) => (
    <Box component="label" sx={{ display: "flex", alignItems: "center", gap: "12px", minHeight: 48, fontSize: 16, fontWeight: 700, cursor: "pointer", color: on && tone ? tone : "text.primary" }}>
      <Icon name={icon} size={24} />
      <Box component="span" sx={{ flex: 1 }}>{label}</Box>
      <Switch checked={on} onChange={(e) => change(e.target.checked)} />
    </Box>
  );

  const content = (
    <>
        {tab === "calls" && initialData ? (
          <OriginalArea>
            <Box sx={{ bgcolor: "background.paper", color: "text.primary", borderRadius: "12px" }}><CustomerCallsTab customerId={initialData.customer_id} /></Box>
          </OriginalArea>
        ) : (
          <Box component="form" id="customer-form" noValidate onSubmit={submitNow} onFocus={(e: FocusEvent<HTMLElement>) => card.enter((e.target as any).name || "")} onBlur={() => card.leave()} sx={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {initialData ? (
              <SavedCustomerPhotos customerId={initialData.customer_id} name={name} />
            ) : (
              <CustomerPhotos
                customerId={null}
                name={name}
                photos={photos}
                onChange={(next) => {
                  photosNow.current = next;
                  setPhotos(next);
                }}
                onSending={(on) => {
                  sendingNow.current = on;
                  setSending(on);
                }}
                onFresh={(fresh) => {
                  arrived.current += 1;
                  const sides = fresh.filter((p) => p.kind !== "other");
                  if (sides.length && reader?.mode === "on") void card.read({ photo_ids: sides.map((p) => p.photo_id) });
                }}
              />
            )}
            {!editing && reader?.mode === "test" && (
              <ButtonBase focusRipple data-testid="sample-card" disabled={card.state === "reading"} title={t("customerForm.sampleHint")} onClick={() => { void card.read({ sample: sampleNo }); setSampleNo(sampleNo + 1); }} sx={{ alignSelf: "flex-start", minHeight: 44, px: "14px", gap: "8px", borderRadius: "10px", bgcolor: "surface.muted", fontSize: 15, fontWeight: 700, "&.Mui-disabled": { opacity: 0.5 } }}>
                <Icon name="nic" size={22} />{t("customerForm.sample")}
              </ButtonBase>
            )}
            {card.state !== "idle" && (card.state !== "done" || card.anyToCheck) && (
              <Box role="status" data-testid="card-state" sx={{ display: "flex", alignItems: "center", gap: "10px", p: "10px 14px", borderRadius: "12px", fontSize: 16, fontWeight: 800, ...(card.state === "done" ? TONES.back : TONES.out) }}>
                {card.state === "reading" ? <CircularProgress size={22} color="inherit" /> : <Icon name={card.state === "done" ? "ok" : "nic"} size={24} />}
                {t(isSample && card.state === "done" ? "customerForm.sampleDone" : `customerForm.card_${card.state}`)}
              </Box>
            )}

            <Box role="group" sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <PickTile pressed={v.customer_type === "Individual"} onClick={() => setValue("customer_type", "Individual")}><Icon name="who" size={24} />{t("customerForm.person")}</PickTile>
              <PickTile pressed={v.customer_type === "Business"} onClick={() => setValue("customer_type", "Business")}><Icon name="home" size={24} />{t("customerForm.company")}</PickTile>
            </Box>
            {v.customer_type === "Business" && text("company_name", t("customerForm.companyName"))}

            {text("nic_number", t("customerForm.id"), { error: Boolean(errors.nic_number || taken), slotProps: { htmlInput: { style: { fontSize: 19, fontWeight: 700, fontVariantNumeric: "tabular-nums" }, autoCapitalize: "characters" } } })}
            {taken && (
              <Box role="alert" data-testid="id-taken" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px", mt: "-8px", p: "12px", borderRadius: "12px", ...TONES.late }}>
                <LetterFace name={taken.name} seed={taken.customer_id} size={44} />
                <Box sx={{ flex: "1 1 130px", minWidth: 0 }}>
                  <Box sx={{ fontSize: 14, fontWeight: 700 }}>{t(taken.removed ? "customerForm.wasRemoved" : "customerForm.alreadyHere")}</Box>
                  <Box sx={{ fontSize: 17, fontWeight: 800, overflowWrap: "anywhere" }}>{taken.name}</Box>
                  <Box sx={{ fontSize: 14, fontVariantNumeric: "tabular-nums" }}>{taken.phone_number}</Box>
                </Box>
                {!editing && (pickExisting || taken.removed) && (
                  <Button variant="contained" color="inherit" disableElevation disabled={busy} onClick={() => void choose(taken)} sx={{ minHeight: 48, borderRadius: "10px", fontWeight: 800, textTransform: "none", bgcolor: "background.paper", color: "text.primary" }}>
                    {t(taken.removed ? "customerForm.bringBack" : "customerForm.useThis")}
                  </Button>
                )}
              </Box>
            )}

            <Box sx={{ display: "grid", gridTemplateColumns: inline ? "1fr" : { xs: "1fr", sm: "1fr 1fr" }, gap: "16px 12px" }}>
              {text("first_name", t("common.firstName"))}
              {text("last_name", t("common.lastName"))}
            </Box>
            {text("phone_number", t("common.phone"), { type: "tel", slotProps: { htmlInput: { inputMode: "tel", style: { fontSize: 19, fontWeight: 700, fontVariantNumeric: "tabular-nums" } } } })}
            {text("address_line1", t("common.address"))}
            {(more || initialData?.address_line2) && text("address_line2", t("customerForm.address2"))}

            <ButtonBase focusRipple aria-expanded={more} onClick={() => setMore(!more)} sx={{ alignSelf: "flex-start", minHeight: 44, px: "12px", ml: "-12px", gap: "8px", borderRadius: "10px", fontSize: 15, fontWeight: 700, color: "text.secondary" }}>
              <Icon name="more" size={22} />{t("customerForm.more")}
            </ButtonBase>
            {more && (
              <Box sx={{ display: "flex", flexDirection: "column", gap: "8px", mt: "-8px" }}>
                {row("nic", t("customerForm.weHoldId"), v.is_id_retained_currently, (on) => setValue("is_id_retained_currently", on))}
                {row("hand", t("customerForm.forSomeone"), v.is_worker_for_company, (on) => {
                  setValue("is_worker_for_company", on);
                  if (!on) setValue("parent_customer_id", null);
                })}
                {v.is_worker_for_company && <ParentPicker value={v.parent_customer_id ?? null} exclude={initialData?.customer_id} known={initialData?.ParentCompany as any} onChange={(id) => setValue("parent_customer_id", id)} />}
                {row("broke", t("customerForm.blocked"), v.status === "Blacklisted", (on) => setValue("status", on ? "Blacklisted" : "Active"), TONES.late.color)}
                {text("deposit_balance", t("customerForm.wallet"), { type: "number", sx: { mt: "8px" }, slotProps: { htmlInput: { min: 0, step: "0.01", inputMode: "decimal" }, input: { startAdornment: <Box component="span" sx={{ mr: 1, color: "text.secondary" }}>Rs.</Box> } } })}
              </Box>
            )}

            {initialData && (
              <OriginalArea>
                <Box sx={{ color: "text.primary" }}><CustomerTierCard customer={tier || initialData} onCustomerUpdated={setTier} /></Box>
              </OriginalArea>
            )}
          </Box>
        )}
    </>
  );
  const actions = (
    <>
          {failed && <Box role="alert" sx={{ fontSize: 15, fontWeight: 700, color: TONES.late.color }}>{failed}</Box>}
          <BigAction type="submit" form="customer-form" sx={{ flex: "none" }} disabled={saving || saveNext || isSample || Boolean(taken)} icons={[saving || saveNext ? <CircularProgress key="i" size={22} color="inherit" /> : <Icon key="i" name="ok" size={24} />]} label={t("common.save")} />
    </>
  );
  const face = name ? <LetterFace name={name} seed={initialData?.customer_id ?? 0} size={40} /> : <Icon name="who" size={30} />;

  if (inline) {
    return (
      <Box
        ref={panel}
        role="region"
        aria-labelledby="customer-form-title"
        data-testid="customer-form-inline"
        onKeyDown={(e) => {
          if (e.key === "Escape" && !e.defaultPrevented && !saving && panel.current?.contains(e.target as Node)) onClose();
        }}
        sx={{ display: "flex", flexDirection: "column", gap: "14px", minHeight: "100%" }}
      >
        <Box sx={{ position: "sticky", top: "-12px", zIndex: 3, mx: "-12px", mt: "-12px", p: "12px", display: "flex", alignItems: "center", gap: "10px", bgcolor: "background.paper", borderBottom: "1px solid", borderColor: "divider" }}>
          <Icon name="who" size={28} />
          <Box component="h2" id="customer-form-title" sx={{ flex: 1, minWidth: 0, m: 0, fontSize: 18, fontWeight: 800, overflowWrap: "anywhere" }}>{t("customerForm.new")}</Box>
          <ButtonBase focusRipple data-testid="close-customer-form" disabled={saving} onClick={onClose} sx={{ flexShrink: 0, minHeight: 48, px: "14px", gap: "8px", borderRadius: "12px", fontSize: 16, fontWeight: 800, bgcolor: "#B91C1C", color: "#fff", "&:hover": { bgcolor: "#991B1B" }, "&.Mui-disabled": { opacity: 0.5 }, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: "2px" } }}>
            <Icon name="x" size={22} />{t("common.close")}
          </ButtonBase>
        </Box>
        <Box sx={{ flex: 1 }}>{content}</Box>
        <Box sx={{ position: "sticky", bottom: "-12px", zIndex: 3, mx: "-12px", mb: "-12px", p: "12px", display: "flex", flexDirection: "column", gap: "10px", bgcolor: "background.paper", borderTop: "1px solid", borderColor: "divider" }}>{actions}</Box>
      </Box>
    );
  }

  return (
    <Dialog open onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth fullScreen={isMobile} aria-labelledby="customer-form-title" slotProps={{ paper: isMobile ? {} : dialogPaper }}>
      <DialogHead id="customer-form-title" picture={face} title={editing ? name : t("customerForm.new")} onClose={onClose} closeLabel={t("common.close")} disabled={saving} />
      {editing && (
        <Tabs value={tab} onChange={(_, next) => setTab(next)} variant="fullWidth" sx={{ minHeight: 46 }}>
          <Tab value="details" label={t("phoneAssistant.callsTab.detailsTabLabel")} sx={{ fontWeight: 700, textTransform: "none" }} />
          <Tab value="calls" label={t("phoneAssistant.callsTab.tabLabel")} sx={{ fontWeight: 700, textTransform: "none" }} />
        </Tabs>
      )}
      <DialogContent dividers sx={{ p: "16px" }}>{content}</DialogContent>
      {tab === "details" && <DialogActions sx={{ p: "14px 16px", pb: "calc(14px + env(safe-area-inset-bottom))", flexDirection: "column", alignItems: "stretch", gap: "10px" }}>{actions}</DialogActions>}
    </Dialog>
  );
}

/** The person or company this customer rents for. */
function ParentPicker({ value, exclude, known, onChange }: { value: number | null; exclude?: number; known?: Partial<ParentCustomerOption> | null; onChange: (id: number | null) => void }) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState("");
  const { data: options = [], isLoading } = useParentCustomerOptions(exclude, true, useDebounce(typed, 300));
  const [picked, setPicked] = useState<ParentCustomerOption | null>(null);
  const chosen = useMemo(() => {
    if (!value) return null;
    if (picked?.customer_id === value) return picked;
    return options.find((o) => o.customer_id === value) ?? (known ? ({ first_name: "", last_name: "", customer_type: "Individual", ...known, customer_id: value } as ParentCustomerOption) : null);
  }, [value, picked, options, known]);
  useEffect(() => {
    if (!value) setPicked(null);
  }, [value]);
  return (
    <Autocomplete
      options={options}
      loading={isLoading}
      value={chosen}
      onChange={(_, next) => {
        setPicked(next);
        onChange(next?.customer_id ?? null);
      }}
      onInputChange={(_, text, reason) => reason !== "reset" && setTyped(text)}
      filterOptions={(x) => x}
      getOptionLabel={labelOf}
      getOptionKey={(o) => o.customer_id}
      isOptionEqualToValue={(a, b) => a.customer_id === b.customer_id}
      noOptionsText={t("customerForm.nobody")}
      renderInput={(params) => <TextField {...(params as any)} label={t("customerForm.forWhom")} />}
    />
  );
}
