import { useState } from "react";
import { Box, Button, ButtonBase, InputBase, Popover, Switch, TextField, Typography, alpha, useTheme } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import { useTranslation } from "react-i18next";
import { ReasonChips } from "@/components/ui/ReasonChips";
import type { ReasonValue } from "@/features/activity/types";
import { resolveAssetUrl } from "@/lib/assetUrl";
import { todayLocalStr } from "@/lib/dates";
import { equipmentIcon, equipmentTint } from "@/features/equipment/lib/equipmentVisual";
import { Dock, DockFigure, Quiet } from "./parts";
import { NUM, billNo, fmtLkr, machineName, shortDate } from "../lib/format";
import type { SplitRule } from "../types";

export interface MachineLineRow {
  line_id: number;
  invoice_id: number;
  out: number;
  /** Units the server placed on this line for the current draft. */
  placed: number;
}

export interface MachineRow {
  equipment_id: number;
  equipment_name: string;
  equipment_name_si: string | null;
  image_url: string | null;
  is_bulk_item: boolean;
  out: number;
  bills_count: number;
  lines: MachineLineRow[];
}

export interface ReturnDraft {
  qty: number;
  damaged: number;
  /** Manual units per line (total fixed to qty). */
  placement?: Record<number, number>;
}

interface SettlementMachinesStepProps {
  machines: MachineRow[];
  returns: Record<number, ReturnDraft>;
  onChangeReturn: (equipmentId: number, draft: ReturnDraft | null) => void;
  onAllBack: () => void;
  returnDate: string;
  onChangeReturnDate: (d: string) => void;
  dateReason: ReasonValue | null;
  onChangeDateReason: (r: ReasonValue | null) => void;
  cheaper: { available: boolean; saving: number };
  splitRule: SplitRule;
  onChangeSplitRule: (r: SplitRule) => void;
  pickedCount: number;
  onShowAllBills: () => void;
  nothingOut: boolean;
  error?: string | null;
  onNext: () => void;
  nextDisabled?: boolean;
}

export function SettlementMachinesStep(p: SettlementMachinesStepProps) {
  const { t } = useTranslation();
  const [dateOpen, setDateOpen] = useState(p.returnDate !== todayLocalStr());
  const totalOut = p.machines.reduce((s, m) => s + m.out, 0);
  const totalBack = p.machines.reduce((s, m) => s + Math.min(m.out, p.returns[m.equipment_id]?.qty ?? 0), 0);
  const totalDamaged = p.machines.reduce((s, m) => s + (p.returns[m.equipment_id]?.damaged ?? 0), 0);
  const backDated = p.returnDate < todayLocalStr();

  if (p.nothingOut) {
    return (
      <Box sx={{ display: "flex", flexDirection: "column", gap: 2, flex: 1 }}>
        <Typography data-testid="settlement-nothing-out" sx={{ fontSize: 16, color: "success.main", fontWeight: 600, display: "flex", gap: 1, alignItems: "center", py: 3 }}>
          <CheckIcon /> {t("settlement.machines.nothingOut")}
        </Typography>
        <Dock actions={<Button variant="contained" onClick={p.onNext} sx={{ px: 2.75, py: 1.25 }}>{t("settlement.machines.toPayment")}</Button>} />
      </Box>
    );
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75, flex: 1 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.75, flexWrap: "wrap", pt: 0.5 }}>
        <Typography component="h2" sx={{ fontSize: 19, fontWeight: 700, m: 0, ...NUM }}>
          {t("settlement.machines.title", { count: totalOut })}
        </Typography>
        <Button variant="outlined" onClick={p.onAllBack} disabled={totalBack === totalOut} data-testid="settlement-all-back">
          {t("settlement.machines.allBack")}
        </Button>
        <Box sx={{ flex: 1 }} />
        <Quiet onClick={() => setDateOpen((o) => !o)} ariaExpanded={dateOpen} testId="settlement-return-date-toggle">
          {backDated ? t("settlement.machines.returnedOn", { date: shortDate(p.returnDate) }) : t("settlement.machines.returnedToday")}
        </Quiet>
      </Box>

      {dateOpen && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1, maxWidth: 520 }}>
          <TextField
            type="date"
            size="small"
            label={t("settlement.machines.returnDate")}
            value={p.returnDate}
            onChange={(e) => p.onChangeReturnDate(e.target.value || todayLocalStr())}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: todayLocalStr(), "data-testid": "settlement-return-date" } }}
            sx={{ maxWidth: 220 }}
          />
          {backDated && (
            <ReasonChips list="backdate" value={p.dateReason} onChange={p.onChangeDateReason} label={t("settlement.machines.backdateReason")} />
          )}
        </Box>
      )}

      {p.pickedCount > 0 && (
        <Typography sx={{ fontSize: 14, color: "text.secondary" }}>
          {t("settlement.machines.onTicked", { count: p.pickedCount })}{" "}
          <Quiet onClick={p.onShowAllBills} sx={{ py: 0 }} testId="settlement-show-all-machines">
            {t("settlement.machines.showAll")}
          </Quiet>
        </Typography>
      )}

      {(p.cheaper.available || p.splitRule === "cheaper_for_customer") && totalBack > 0 && (
        <Box data-testid="settlement-cheaper-line" sx={{ display: "flex", alignItems: "center", gap: 1, fontSize: 14 }}>
          <Switch
            checked={p.splitRule === "cheaper_for_customer"}
            onChange={(e) => p.onChangeSplitRule(e.target.checked ? "cheaper_for_customer" : "oldest_first")}
            slotProps={{ input: { "aria-label": t("settlement.machines.cheaperAria") } }}
          />
          <Typography sx={{ fontSize: 14, ...NUM }}>
            {t("settlement.machines.cheaper", { amount: fmtLkr(p.cheaper.saving) })}
          </Typography>
        </Box>
      )}

      <Box
        data-testid="settlement-machine-grid"
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(auto-fill, minmax(244px, 1fr))" },
          gap: { xs: "12px", sm: "18px" },
          alignContent: "start",
        }}
      >
        {p.machines.map((m) => (
          <MachineCard key={m.equipment_id} machine={m} draft={p.returns[m.equipment_id]} onChange={(d) => p.onChangeReturn(m.equipment_id, d)} />
        ))}
      </Box>

      <Dock
        actions={
          <Button variant="contained" onClick={p.onNext} disabled={p.nextDisabled} data-testid="settlement-machines-next" sx={{ px: 2.75, py: 1.25 }}>
            {t("settlement.machines.toPayment")}
          </Button>
        }
      >
        <DockFigure label={t("settlement.dock.back")} value={`${totalBack} / ${totalOut}`} testId="settlement-back-count" />
        {totalDamaged > 0 && <DockFigure label={t("settlement.dock.damaged")} value={totalDamaged} />}
        {p.error && (
          <Typography role="alert" sx={{ fontSize: 14, color: "error.main" }}>
            {p.error}
          </Typography>
        )}
      </Dock>
    </Box>
  );
}

function MachineCard({ machine: m, draft, onChange }: { machine: MachineRow; draft?: ReturnDraft; onChange: (d: ReturnDraft | null) => void }) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const back = Math.min(m.out, draft?.qty ?? 0);
  const damaged = Math.min(back, draft?.damaged ?? 0);
  const all = back === m.out && m.out > 0;
  const some = back > 0 && !all;
  const name = machineName(m, i18n.language);
  const [imgFailed, setImgFailed] = useState(false);
  const [damageAnchor, setDamageAnchor] = useState<HTMLElement | null>(null);
  const [fromAnchor, setFromAnchor] = useState<HTMLElement | null>(null);
  const img = imgFailed ? null : resolveAssetUrl(m.image_url);
  const Icon = equipmentIcon(m.equipment_name, m.equipment_name_si);
  const [tintBg, tintFg] = equipmentTint(m.equipment_id);

  const set = (qty: number, dmg = damaged) => {
    const q = Math.max(0, Math.min(m.out, Math.round(qty)));
    if (q === 0) return onChange(null);
    onChange({ qty: q, damaged: Math.min(q, Math.max(0, dmg)) });
  };

  // Which bills the units come from: the draft's manual placement, else the server's.
  const billIds = [...new Set(m.lines.map((l) => l.invoice_id))];
  const perLine = m.lines.map((l) => ({ ...l, take: draft?.placement ? draft.placement[l.line_id] ?? 0 : l.placed }));
  const perBill = billIds
    .map((id) => ({ id, take: perLine.filter((l) => l.invoice_id === id).reduce((s, l) => s + l.take, 0) }))
    .filter((b) => b.take > 0);

  const moveUnit = (lineId: number, delta: 1 | -1) => {
    const current: Record<number, number> = Object.fromEntries(perLine.map((l) => [l.line_id, l.take]));
    const line = perLine.find((l) => l.line_id === lineId)!;
    if (delta === 1) {
      if (current[lineId] >= line.out) return;
      const donor = [...perLine].reverse().find((l) => l.line_id !== lineId && current[l.line_id] > 0);
      if (!donor) return;
      current[donor.line_id] -= 1;
      current[lineId] += 1;
    } else {
      if (current[lineId] <= 0) return;
      const taker = perLine.find((l) => l.line_id !== lineId && current[l.line_id] < l.out);
      if (!taker) return;
      current[taker.line_id] += 1;
      current[lineId] -= 1;
    }
    onChange({ qty: back, damaged, placement: current });
  };

  return (
    <Box
      component="article"
      data-testid={`machine-card-${m.equipment_id}`}
      sx={{
        bgcolor: "background.paper",
        border: 1,
        borderColor: all ? "success.main" : some ? "primary.main" : "divider",
        borderRadius: "12px",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        minWidth: 0,
      }}
    >
      <ButtonBase
        onClick={() => set(back < m.out ? back + 1 : 0)}
        aria-label={t("settlement.machines.photoAria", { name, count: back })}
        sx={{ position: "relative", aspectRatio: "4 / 3", width: "100%", display: "block", bgcolor: img ? "action.hover" : tintBg }}
      >
        {img ? (
          <Box component="img" src={img} alt="" onError={() => setImgFailed(true)} sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
        ) : (
          <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
            <Icon sx={{ fontSize: { xs: 56, sm: 84 }, color: tintFg }} />
          </Box>
        )}
        <Box
          sx={{
            position: "absolute",
            left: 10,
            top: 10,
            bgcolor: alpha(theme.palette.grey[900], 0.86),
            color: theme.palette.common.white,
            borderRadius: "6px",
            px: 1,
            py: "3px",
            fontWeight: 700,
            fontSize: 14,
            ...NUM,
          }}
        >
          {t("settlement.machines.out", { count: m.out - back })}
        </Box>
        <Box
          aria-hidden={!all}
          sx={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            bgcolor: alpha(theme.palette.success.dark, 0.8),
            color: theme.palette.common.white,
            fontWeight: 700,
            fontSize: 18,
            opacity: all ? 1 : 0,
            transition: "opacity .22s",
            "@media (prefers-reduced-motion: reduce)": { transition: "none" },
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
            <CheckIcon /> {t("settlement.machines.allCameBack")}
          </Box>
        </Box>
      </ButtonBase>

      <Box sx={{ p: { xs: "10px 10px 12px", sm: "12px 14px 14px" }, display: "grid", gap: 1.25 }}>
        <Box>
          <Typography component="h3" sx={{ m: 0, fontSize: 15, fontWeight: 600, lineHeight: 1.4, minHeight: "2.8em", overflowWrap: "anywhere" }}>
            {name}
          </Typography>
          <Typography sx={{ fontSize: 13, color: "text.secondary", ...NUM }}>
            {t("settlement.machines.onBills", { count: m.bills_count || billIds.length })}
          </Typography>
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: "48px 1fr 48px", border: 1, borderColor: "divider", borderRadius: "10px", overflow: "hidden" }}>
          <StepBtn label={t("settlement.machines.oneLess", { name })} disabled={back <= 0} onClick={() => set(back - 1)}>
            −
          </StepBtn>
          <InputBase
            value={String(back)}
            onChange={(e) => set(Number(e.target.value.replace(/\D/g, "") || 0))}
            onFocus={(e) => e.target.select()}
            slotProps={{ input: { inputMode: "numeric", "aria-label": t("settlement.machines.countAria", { name }), ...({ "data-testid": `machine-count-${m.equipment_id}` } as object) } }}
            sx={{
              borderInline: 1,
              borderColor: "divider",
              "& input": { textAlign: "center", fontSize: 22, fontWeight: 700, p: 0, height: 48, ...NUM },
            }}
          />
          <StepBtn label={t("settlement.machines.oneMore", { name })} disabled={back >= m.out} onClick={() => set(back + 1)} testId={`machine-plus-${m.equipment_id}`}>
            +
          </StepBtn>
        </Box>

        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: 32, gap: 1, flexWrap: "wrap" }}>
          {back < m.out ? (
            <Quiet onClick={() => set(m.out)} sx={{ py: 0.5 }}>
              {t("settlement.machines.allCameBack")}
            </Quiet>
          ) : (
            <span />
          )}
          {back > 0 && (
            <Quiet onClick={(e) => setDamageAnchor(e.currentTarget)} sx={{ py: 0.5 }} testId={`machine-damaged-${m.equipment_id}`}>
              {t("settlement.machines.damaged", { count: damaged })}
            </Quiet>
          )}
        </Box>

        {back > 0 && billIds.length > 1 && perBill.length > 0 && (
          <Quiet onClick={(e) => setFromAnchor(e.currentTarget)} sx={{ py: 0, fontSize: 13, ...NUM }} testId={`machine-from-${m.equipment_id}`}>
            {t("settlement.machines.from", { list: perBill.map((b) => `${billNo(b.id)} (${b.take})`).join(", ") })}
          </Quiet>
        )}
      </Box>

      <Popover open={Boolean(damageAnchor)} anchorEl={damageAnchor} onClose={() => setDamageAnchor(null)} anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }}>
        <Box sx={{ p: 2, display: "grid", gap: 1, width: 220 }}>
          <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{t("settlement.machines.damagedTitle")}</Typography>
          <MiniStepper value={damaged} min={0} max={back} onChange={(v) => onChange({ qty: back, damaged: v, placement: draft?.placement })} label={t("settlement.machines.damagedTitle")} />
        </Box>
      </Popover>

      <Popover open={Boolean(fromAnchor)} anchorEl={fromAnchor} onClose={() => setFromAnchor(null)} anchorOrigin={{ vertical: "bottom", horizontal: "left" }}>
        <Box sx={{ p: 2, display: "grid", gap: 1.25, minWidth: 240 }}>
          <Typography sx={{ fontSize: 14, fontWeight: 600 }}>{t("settlement.machines.fromTitle", { count: back })}</Typography>
          {perLine.map((l) => (
            <Box key={l.line_id} sx={{ display: "flex", alignItems: "center", gap: 1.5, justifyContent: "space-between" }}>
              <Typography sx={{ fontSize: 14, ...NUM }}>
                {billNo(l.invoice_id)}{" "}
                <Box component="span" sx={{ color: "text.secondary", fontSize: 12.5 }}>
                  {t("settlement.machines.outOnBill", { count: l.out })}
                </Box>
              </Typography>
              <MiniStepper value={l.take} min={0} max={l.out} onChange={(v) => moveUnit(l.line_id, v > l.take ? 1 : -1)} label={billNo(l.invoice_id)} />
            </Box>
          ))}
          {draft?.placement && (
            <Quiet onClick={() => onChange({ qty: back, damaged })} sx={{ justifySelf: "start" }}>
              {t("settlement.machines.autoPlacement")}
            </Quiet>
          )}
        </Box>
      </Popover>
    </Box>
  );
}

function StepBtn({ children, label, disabled, onClick, testId }: { children: React.ReactNode; label: string; disabled: boolean; onClick: () => void; testId?: string }) {
  return (
    <ButtonBase
      aria-label={label}
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      sx={{ height: 48, fontSize: 22, bgcolor: "action.hover", "&.Mui-disabled": { color: "text.disabled" }, "&.Mui-focusVisible": { outline: 2, outlineColor: "primary.main", outlineOffset: -2 } }}
    >
      {children}
    </ButtonBase>
  );
}

export function MiniStepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  const { t } = useTranslation();
  return (
    <Box sx={{ display: "inline-grid", gridTemplateColumns: "40px 44px 40px", border: 1, borderColor: "divider", borderRadius: "10px", overflow: "hidden" }}>
      <StepBtn label={t("settlement.machines.lessAria", { what: label })} disabled={value <= min} onClick={() => onChange(value - 1)}>
        −
      </StepBtn>
      <Box component="output" sx={{ display: "grid", placeItems: "center", fontWeight: 700, fontSize: 17, ...NUM }}>
        {value}
      </Box>
      <StepBtn label={t("settlement.machines.moreAria", { what: label })} disabled={value >= max} onClick={() => onChange(value + 1)}>
        +
      </StepBtn>
    </Box>
  );
}
