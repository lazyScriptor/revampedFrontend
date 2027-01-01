import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Box, Button, ButtonBase, CircularProgress, Dialog, DialogActions, DialogContent, MenuItem, TextField, useMediaQuery, useTheme } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { BigAction, DialogHead, Icon, MachinePicture, MoneyInput, Stepper, dialogPaper } from "@/components/ui/pictures";
import { TONES } from "@/features/invoices/components/billWindow/parts";
import { useDebounce } from "@/features/invoices/hooks/usePosSearch";
import { useWarehouseOptions } from "@/features/warehouses/hooks/useWarehouseOptions";
import { useAuthStore } from "@/stores/useAuthStore";
import { fetchEquipment, fetchNextEquipment } from "../api/equipment.api";
import { NewPhoto, SavedPhoto } from "../form/MachinePhoto";
import { SavedMachines } from "../form/SavedMachines";
import { EMPTY, MAX_COPIES, MAX_TOGETHER, firstNumber, guessGroup, monthsFromToday, namesOf, needsSinhala, problemsOf, rateOf, refusal, sameMachine, toCreate, toUpdate, valuesOf, type Field, type MachineValues } from "../form/machineForm";
import { Ask, CountInput, PriceExamples, Question, SmallButton, StockTiles, WayTile } from "../form/parts";
import { useCategoryOptions, useCreateCategory } from "../hooks/useCategoryHooks";
import { useCreateEquipment, useUpdateEquipment } from "../hooks/useEquipmentHooks";
import { useUploadEquipmentImage } from "../hooks/useEquipmentPhoto";
import type { Equipment } from "../schemas/equipment.schema";
import { EquipmentCategoryField } from "./EquipmentCategoryField";
import { EquipmentNameField } from "./EquipmentNameField";
import { EquipmentNumberBadge } from "./EquipmentNumberBadge";

interface EquipmentFormDialogProps {
  open: boolean;
  onClose: () => void;
  initialData?: Equipment | null;
}

/** Add a machine, or change one. */
export function EquipmentFormDialog({ open, onClose, initialData }: EquipmentFormDialogProps) {
  return open ? <MachineWindow key={initialData?.equipment_id ?? "new"} onClose={onClose} machine={initialData ?? null} /> : null;
}

/** Moves between "add", "change" and "one more like this" without closing. */
function MachineWindow({ machine, onClose }: { machine: Equipment | null; onClose: () => void }) {
  const [now, setNow] = useState<{ no: number; machine: Equipment | null; like: Equipment | null }>({ no: 0, machine, like: null });
  const go = (next: { machine?: Equipment; like?: Equipment }) => setNow((n) => ({ no: n.no + 1, machine: next.machine ?? null, like: next.like ?? null }));
  return <MachineForm key={now.no} machine={now.machine} like={now.like} onClose={onClose} onGo={go} />;
}

interface FormProps {
  machine: Equipment | null;
  /** The new one is the next after this machine. */
  like: Equipment | null;
  onClose: () => void;
  onGo: (next: { machine?: Equipment; like?: Equipment }) => void;
}

function MachineForm({ machine, like, onClose, onGo }: FormProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const editing = Boolean(machine);
  const before = useMemo(() => (machine ? valuesOf(machine) : EMPTY), [machine]);
  const [v, setV] = useState<MachineValues>(before);
  const set = (part: Partial<MachineValues>) => setV((old) => ({ ...old, ...part }));
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [groupText, setGroupText] = useState<string | null>(null);
  const [groupTouched, setGroupTouched] = useState(editing);
  const [otherRate, setOtherRate] = useState(before.rate !== null);
  const [more, setMore] = useState(false);
  const [tried, setTried] = useState(false);
  const [free, setFree] = useState(editing && before.price === 0);
  const [ask, setAsk] = useState<"leave" | "free" | null>(null);
  const [refused, setRefused] = useState<{ field?: Field; words: string } | null>(null);
  const [copied, setCopied] = useState(false);
  /** A machine that is counted together was picked: its count should go up instead. */
  const [pile, setPile] = useState<Equipment | null>(null);
  const [sendingPhoto, setSendingPhoto] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ machines: Equipment[]; photoMissing: boolean } | null>(null);
  const body = useRef<HTMLDivElement>(null);

  const mayEdit = useAuthStore((s) => s.hasPermission("equipment:edit"));
  const mayAdd = useAuthStore((s) => s.hasPermission("equipment:create"));
  const mayAddGroup = useAuthStore((s) => s.hasPermission("category:create"));
  const { data: groups = [], isLoading: groupsLoading } = useCategoryOptions();
  const { data: places = [] } = useWarehouseOptions();
  const create = useCreateEquipment();
  const update = useUpdateEquipment();
  const addGroup = useCreateCategory();
  const upload = useUploadEquipmentImage();
  const saving = create.isPending || update.isPending || sendingPhoto !== null;

  // The next free number, and whether the plan has room for more.
  const { data: next } = useQuery({ queryKey: ["equipment-next"], queryFn: () => fetchNextEquipment(), enabled: !editing, staleTime: 0, gcTime: 0, retry: 1 });
  const room = editing ? null : next?.room;
  const full = room === 0;

  const groupId = v.groupId ?? (groupTouched ? null : guessGroup(v.name, groups));
  const group = groups.find((g) => g.category_id === groupId);
  // With one location there is nothing to choose, and the server puts the machine there.
  const values: MachineValues = { ...v, groupId, placeId: v.placeId ?? (places.length === 1 ? places[0].warehouse_id : null) };
  const out = Number(machine?.rented_qty) || 0;
  const broken = Number(machine?.defective_qty) || 0;
  const checks = { manyPlaces: places.length > 1, room, away: out + broken, editing, free };
  const problems = problemsOf(values, checks);
  const problem = (field: Field) => (refused?.field === field ? refused.words : tried && problems[field] ? t(problems[field]!, { count: field === "count" && problems.count === "machineForm.noRoom" ? (room ?? 0) : field === "count" && problems.count === "machineForm.tooMany" ? MAX_COPIES : out + broken }) : undefined);
  const dirty = JSON.stringify(v) !== JSON.stringify(before) || Boolean(photo) || Boolean(groupText?.trim());

  const change = (part: Partial<MachineValues>) => {
    setRefused(null);
    set(part);
  };

  // ── the name, and machines already here ──
  const search = useDebounce(v.name.trim(), 200);
  const { data: found } = useQuery({
    queryKey: ["equipment-name-options", search],
    queryFn: () => fetchEquipment(1, 30, { search }),
    enabled: !editing && search.length >= 2,
    staleTime: 30 * 1000,
  });
  const same = !editing && !copied && !pile && search === v.name.trim() ? sameMachine(v.name, found?.equipment ?? []) : null;

  const first = firstNumber(v.name, found?.equipment);

  /** The new one is the next after this machine: its name, group and prices come along. */
  const follow = async (m: Equipment) => {
    setRefused(null);
    if (m.is_bulk_item || Number(m.total_owned_qty) > 1) return setPile(m);
    const info = await fetchNextEquipment(m.equipment_id).catch(() => null);
    if (!info) return setRefused({ field: "name", words: t("machineForm.notSaved") });
    const price = Number(info.base_rental_price) || 0;
    const days = info.minimum_rental_days || 1;
    const rate = Number(info.extra_daily_rate) || 0;
    const own = rate === rateOf({ price, days, rate: null }) ? null : rate;
    setCopied(true);
    setPile(null);
    setGroupTouched(true);
    setGroupText(null);
    setOtherRate(own !== null);
    setFree(price === 0);
    set({ name: info.equipment_name || "", nameSi: info.equipment_name_si || "", together: false, groupId: info.category_id ?? null, placeId: info.warehouse_id ?? null, price, days, rate: own });
  };
  const started = useRef(false);
  useEffect(() => {
    if (!like || started.current) return;
    started.current = true;
    void follow(like);
  });

  // ── saving ──
  const goTo = (field: string) => window.requestAnimationFrame(() => {
    const at = body.current?.querySelector<HTMLElement>(`[data-ask="${field}"]`);
    at?.scrollIntoView?.({ block: "start", behavior: "smooth" });
    at?.querySelector<HTMLElement>("input:not([type=file]), button")?.focus({ preventScroll: true });
  });
  const ORDER: Field[] = ["name", "count", "group", "place", "price", "number"];

  const save = (isFree = free) => {
    if (saving || full) return;
    setRefused(null);
    setAsk(null);
    const wrong = problemsOf(values, { ...checks, free: isFree });
    setTried(true);
    const missing = ORDER.find((f) => wrong[f]);
    // Only the price is missing: some things are given free, so ask.
    if (missing === "price" && ORDER.every((f) => f === "price" || !wrong[f])) return setAsk("free");
    if (missing) return goTo(missing);

    const onError = (err: any) => {
      const why = refusal(err, t);
      setRefused(why);
      if (why.field === "number") setMore(true);
      if (why.field) goTo(why.field);
    };
    if (machine) {
      const data = toUpdate(before, values);
      if (!Object.keys(data).length) return onClose();
      return update.mutate({ id: machine.equipment_id, data }, { onSuccess: () => onClose(), onError });
    }
    create.mutate(toCreate(values, first), {
      onError,
      onSuccess: async (made) => {
        let photoMissing = false;
        if (photo) {
          for (const [i, m] of made.entries()) {
            setSendingPhoto(made.length > 1 ? `${i + 1} / ${made.length}` : "");
            // The machine is saved already, so a photo that fails must not look like a failed save.
            await upload.mutateAsync({ equipmentId: m.equipment_id, blob: photo }).catch(() => (photoMissing = true));
          }
          setSendingPhoto(null);
        }
        setSaved({ machines: made, photoMissing });
      },
    });
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save();
  };
  const leave = () => {
    if (saving) return;
    if (!saved && dirty && ask !== "leave") return setAsk("leave");
    onClose();
  };

  const newGroup = async (name: string) => {
    setRefused(null);
    try {
      const made: any = await addGroup.mutateAsync({ category_name: name });
      const row = made?.category ?? made;
      setGroupTouched(true);
      setGroupText(null);
      set({ groupId: row.category_id });
      setAddedGroup({ category_id: row.category_id, category_name: row.category_name || name });
    } catch (err) {
      setRefused({ field: "group", words: refusal(err, t).words });
    }
  };
  // Shown until the list has it.
  const [addedGroup, setAddedGroup] = useState<{ category_id: number; category_name: string } | null>(null);
  const groupName = group?.category_name ?? (addedGroup && addedGroup.category_id === groupId ? addedGroup.category_name : "");

  const names = namesOf(values, first);
  const several = !v.together && v.count > 1 && !editing;
  const title = editing ? before.name : t("machineForm.new");
  const days = (n: number) => t("machineForm.dayCount", { count: n });

  const form = (
    <Box component="form" id="machine-form" noValidate onSubmit={submit} sx={{ display: "flex", flexDirection: "column", gap: "26px" }}>
      {full && <Box role="alert" sx={{ p: "12px 14px", borderRadius: "12px", fontSize: 16, fontWeight: 800, ...TONES.late }}>{t("machineForm.planFull")}</Box>}

      <Ask icon="what" name="name" title={t("machineForm.what")} problem={problem("name")}>
        {machine ? <SavedPhoto machine={machine} name={v.name} group={groupName} /> : <NewPhoto name={v.name} group={groupName} photo={photo} onChange={setPhoto} />}
        {editing ? (
          <TextField fullWidth value={v.name} onChange={(e) => change({ name: e.target.value })} placeholder={t("machineForm.nameExample")} slotProps={{ htmlInput: { "aria-label": t("machineForm.name"), maxLength: 240, style: { fontSize: 19, fontWeight: 700 } } }} />
        ) : (
          <EquipmentNameField
            large
            ariaLabel={t("machineForm.name")}
            placeholder={t("machineForm.nameExample")}
            text={v.name}
            onTextChange={(name) => {
              setCopied(false);
              setPile(null);
              change({ name: name.slice(0, 240) });
            }}
            onPick={(m) => void follow(m)}
          />
        )}
        {same && (
          <Box role="status" data-testid="already-have" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px", p: "11px 12px", borderRadius: "12px", ...TONES.out }}>
            <MachinePicture name={same.equipment_name} category={same.EquipmentCategory?.category_name} imageUrl={same.image_url} seed={same.equipment_id} size={44} />
            <Box sx={{ flex: "1 1 130px", minWidth: 0 }}>
              <Box sx={{ fontSize: 14, fontWeight: 700 }}>{t("machineForm.haveIt")}</Box>
              <Box sx={{ fontSize: 16, fontWeight: 800, overflowWrap: "anywhere" }}>{same.equipment_name}</Box>
            </Box>
            <OnColour onClick={() => void follow(same)}>{t("machineForm.oneMore")}</OnColour>
          </Box>
        )}
        {pile && (
          <Box role="status" data-testid="counted-together" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px", p: "11px 12px", borderRadius: "12px", ...TONES.out }}>
            <MachinePicture name={pile.equipment_name} category={pile.EquipmentCategory?.category_name} imageUrl={pile.image_url} seed={pile.equipment_id} size={44} />
            <Box sx={{ flex: "1 1 130px", minWidth: 0 }}>
              <Box sx={{ fontSize: 16, fontWeight: 800, overflowWrap: "anywhere" }}>{pile.equipment_name}</Box>
              <Box sx={{ fontSize: 15, fontWeight: 700 }}>{t("machineForm.haveCount", { count: pile.total_owned_qty })}</Box>
            </Box>
            {mayEdit && <OnColour onClick={() => onGo({ machine: pile })}>{t("machineForm.changeCount")}</OnColour>}
          </Box>
        )}
        {(v.nameSi || v.name.trim().length >= 2) && needsSinhala(v) && <TextField fullWidth label={t("machineForm.nameSi")} value={v.nameSi} onChange={(e) => change({ nameSi: e.target.value })} slotProps={{ htmlInput: { maxLength: 240, style: { fontSize: 17 } } }} />}
      </Ask>

      <Ask icon="basket" name="count" title={t("machineForm.howMany")} problem={problem("count")}>
        <Box role="group" sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: "10px" }}>
          <WayTile icon="barcode" label={t("machineForm.own")} example={t("machineForm.ownExample")} pressed={!v.together} disabled={editing && v.together && (before.count > 1 || v.count > 1)} onClick={() => change({ together: false })} />
          <WayTile icon="more" label={t("machineForm.together")} example={t("machineForm.togetherExample")} pressed={v.together} onClick={() => change({ together: true })} />
        </Box>
        {(v.together || !editing) && <CountInput label={t("machineForm.howMany")} value={v.count} min={editing ? Math.max(1, out + broken) : 1} max={v.together ? MAX_TOGETHER : MAX_COPIES} onChange={(count) => change({ count })} />}
        {several && names[0].length >= 2 && (
          <Box data-testid="several" sx={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: 15, fontWeight: 700 }}>
            <span>{t("machineForm.eachGetsNumber")}</span>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {names.slice(0, 4).map((n) => <Box key={n} component="span" sx={{ px: "10px", py: "5px", borderRadius: "8px", bgcolor: "surface.muted", fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>{n}</Box>)}
              {v.count > 4 && <Box component="span" sx={{ px: "10px", py: "5px", fontVariantNumeric: "tabular-nums" }}>+{v.count - 4}</Box>}
            </Box>
          </Box>
        )}
        {machine && <StockTiles out={out} broken={broken} here={Math.max(0, (v.together ? v.count : 1) - out - broken)} />}
        {machine && !v.together && mayAdd && !dirty && <SmallButton icon="plus" onClick={() => onGo({ like: machine })}>{t("machineForm.oneMoreLike")}</SmallButton>}
      </Ask>

      <Ask icon="letters" name="group" title={t("machineForm.group")} problem={problem("group")}>
        <EquipmentCategoryField
          large
          ariaLabel={t("machineForm.group")}
          placeholder={t(groupsLoading ? "common.loading" : mayAddGroup ? "machineForm.groupPick" : "machineForm.groupPickOnly")}
          categories={groups}
          text={groupText ?? groupName}
          onTextChange={(text) => {
            setGroupTouched(true);
            setGroupText(text);
            const exact = groups.find((g) => g.category_name.toLowerCase() === text.trim().toLowerCase());
            change({ groupId: exact?.category_id ?? null });
          }}
          onPick={(g) => {
            setGroupTouched(true);
            setGroupText(null);
            change({ groupId: g.category_id });
          }}
          onCreate={mayAddGroup ? (name) => void newGroup(name) : undefined}
        />
        {addGroup.isPending && <CircularProgress size={22} />}
        {!groupsLoading && groups.length === 0 && !mayAddGroup && <Box sx={{ fontSize: 15, fontWeight: 700, color: "text.secondary" }}>{t("machineForm.askOwnerGroup")}</Box>}
      </Ask>

      {places.length > 1 && (
        <Ask icon="home" name="place" title={t("machineForm.where")} problem={problem("place")}>
          {places.length <= 6 ? (
            <Box role="group" sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))", gap: "10px" }}>
              {places.map((p) => <WayTile key={p.warehouse_id} label={p.location_name} pressed={values.placeId === p.warehouse_id} onClick={() => change({ placeId: p.warehouse_id })} />)}
            </Box>
          ) : (
            <TextField select fullWidth value={values.placeId ?? ""} onChange={(e) => change({ placeId: Number(e.target.value) })} slotProps={{ htmlInput: { "aria-label": t("machineForm.where") } }}>
              {places.map((p) => <MenuItem key={p.warehouse_id} value={p.warehouse_id}>{p.location_name}</MenuItem>)}
            </TextField>
          )}
        </Ask>
      )}

      <Ask icon="cash" name="price" title={t("machineForm.price")} problem={ask === "free" ? undefined : problem("price")}>
        <MoneyInput label={t("machineForm.price")} value={v.price} onChange={(price) => { setFree(false); change({ price }); }} />
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "8px 14px" }}>
          <Box sx={{ fontSize: 16, fontWeight: 700 }}>{t("machineForm.priceFor")}</Box>
          <Stepper label={t("machineForm.priceFor")} value={v.days} min={1} max={365} unit={t("machineForm.dayUnit", { count: v.days })} onChange={(n) => change({ days: n })} />
        </Box>
        {v.days > 1 || otherRate ? (
          <Box sx={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <Box sx={{ fontSize: 16, fontWeight: 700 }}>{t("machineForm.eachDayAfter", { days: days(v.days) })}</Box>
            <MoneyInput label={t("machineForm.eachDayAfter", { days: days(v.days) })} value={rateOf(v)} onChange={(rate) => change({ rate })} />
          </Box>
        ) : (
          v.price > 0 && <SmallButton icon="cal" onClick={() => setOtherRate(true)}>{t("machineForm.otherRate")}</SmallButton>
        )}
        {v.price > 0 && <PriceExamples values={v} />}
        {editing && (v.price !== before.price || v.days !== before.days || rateOf(v) !== rateOf(before)) && <Box role="status" sx={{ fontSize: 15, fontWeight: 700, color: "text.secondary" }}>{t("machineForm.oldBills")}</Box>}
      </Ask>

      <Box sx={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <ButtonBase type="button" focusRipple aria-expanded={more} onClick={() => setMore(!more)} sx={{ alignSelf: "flex-start", minHeight: 44, px: "12px", ml: "-12px", gap: "8px", borderRadius: "10px", fontSize: 15, fontWeight: 700, color: "text.secondary" }}>
          <Icon name="more" size={22} />{t("machineForm.more")}
        </ButtonBase>
        {(more || (tried && problems.number)) && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: "22px" }}>
            {!several && (
              <Ask icon="barcode" name="number" title={t("machineForm.number")} problem={problem("number")}>
                <TextField fullWidth value={v.number ?? ""} placeholder={next?.serial_number} onChange={(e) => change({ number: e.target.value || (editing ? "" : null) })} helperText={editing ? undefined : t("machineForm.numberAuto")} slotProps={{ htmlInput: { "aria-label": t("machineForm.number"), maxLength: 60, ...({ "data-no-sinhala": "true" } as object), autoComplete: "off", style: { fontSize: 18, fontWeight: 700, fontVariantNumeric: "tabular-nums" } } }} />
              </Ask>
            )}
            <Ask icon="wallet" name="cost" title={t("machineForm.cost")}>
              <MoneyInput label={t("machineForm.cost")} value={v.cost} onChange={(cost) => change({ cost })} />
            </Ask>
            <Ask icon="shield" name="warranty" title={t("machineForm.warranty")}>
              <Box role="group" sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(84px, 1fr))", gap: "8px" }}>
                <WayTile label={t("machineForm.noWarranty")} pressed={!v.warrantyMonths && !v.warrantyUntil} onClick={() => change({ warrantyMonths: null, warrantyUntil: "" })} />
                {[...new Set([6, 12, 24, ...(before.warrantyMonths ? [before.warrantyMonths] : [])])].sort((a, b) => a - b).map((m) => (
                  <WayTile key={m} label={t("machineForm.months", { count: m })} pressed={v.warrantyMonths === m} onClick={() => change(m === before.warrantyMonths ? { warrantyMonths: m, warrantyUntil: before.warrantyUntil } : { warrantyMonths: m, warrantyUntil: monthsFromToday(m) })} />
                ))}
              </Box>
              <TextField type="date" fullWidth label={t("machineForm.warrantyUntil")} value={v.warrantyUntil} onChange={(e) => change({ warrantyUntil: e.target.value, warrantyMonths: null })} slotProps={{ inputLabel: { shrink: true } }} />
            </Ask>
          </Box>
        )}
      </Box>
    </Box>
  );

  const foot =
    ask === "leave" ? (
      <Question words={t("machineForm.leave")} yes={t("machineForm.leaveYes")} no={t("machineForm.leaveNo")} onYes={onClose} onNo={() => setAsk(null)} />
    ) : ask === "free" ? (
      <Question
        words={t("machineForm.isFree")}
        yes={t("machineForm.freeYes")}
        no={t("machineForm.freeNo")}
        onYes={() => {
          setFree(true);
          save(true);
        }}
        onNo={() => {
          setAsk(null);
          goTo("price");
        }}
      />
    ) : (
      <>
        {refused && !refused.field && <Box role="alert" sx={{ fontSize: 16, fontWeight: 800, color: TONES.late.color }}>{refused.words}</Box>}
        <BigAction type="submit" form="machine-form" sx={{ flex: "none" }} disabled={saving || full} icons={[saving ? <CircularProgress key="i" size={22} color="inherit" /> : <Icon key="i" name="ok" size={24} />]} label={sendingPhoto !== null ? `${t("photos.sending")} ${sendingPhoto}` : several ? t("machineForm.saveCount", { count: v.count }) : t("common.save")} />
      </>
    );

  return (
    <Dialog open onClose={leave} maxWidth="sm" fullWidth fullScreen={isMobile} aria-labelledby="machine-form-title" slotProps={{ paper: isMobile ? {} : dialogPaper }}>
      <DialogHead
        id="machine-form-title"
        picture={machine ? <EquipmentNumberBadge value={machine.serial_number} size="lg" /> : <Icon name="what" size={30} />}
        title={title}
        onClose={saved ? onClose : leave}
        closeLabel={t("common.close")}
        disabled={saving}
      />
      <DialogContent ref={body} dividers sx={{ p: "16px" }}>{saved ? <SavedMachines machines={saved.machines} photoMissing={saved.photoMissing} hasPhoto={Boolean(photo)} onAnother={() => onGo({})} onDone={onClose} /> : form}</DialogContent>
      {!saved && <DialogActions sx={{ p: "14px 16px", pb: "calc(14px + env(safe-area-inset-bottom))", flexDirection: "column", alignItems: "stretch", gap: "10px", "& > :not(style) ~ :not(style)": { ml: 0 } }}>{foot}</DialogActions>}
    </Dialog>
  );
}

const OnColour = ({ onClick, children }: { onClick: () => void; children: string }) => (
  <Button variant="contained" color="inherit" disableElevation onClick={onClick} sx={{ minHeight: 48, borderRadius: "10px", fontWeight: 800, fontSize: 15, textTransform: "none", bgcolor: "background.paper", color: "text.primary" }}>{children}</Button>
);
