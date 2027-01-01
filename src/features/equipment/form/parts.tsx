import type { ReactNode } from "react";
import { Box, ButtonBase, InputBase } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "@/components/ui/pictures";
import { TONES } from "@/features/invoices/components/billWindow/parts";
import { NUM, focusRing, money } from "@/features/invoices/components/newBill/shared";
import { chargeFor, exampleDays, type MachineValues } from "./machineForm";

/** One question with its answer under it. */
export function Ask({ icon, title, problem, children, name }: { icon: IconName; title: ReactNode; problem?: ReactNode; children: ReactNode; /** Where the page goes when this one is wrong. */ name: string }) {
  return (
    <Box component="section" data-ask={name} sx={{ display: "flex", flexDirection: "column", gap: "10px", scrollMarginTop: "12px" }}>
      <Box component="h3" sx={{ m: 0, display: "flex", alignItems: "center", gap: "9px", fontSize: 17, fontWeight: 800 }}>
        <Icon name={icon} size={24} />
        {title}
      </Box>
      {children}
      {problem && (
        <Box role="alert" data-problem={name} sx={{ display: "flex", alignItems: "center", gap: "8px", px: "12px", py: "9px", borderRadius: "10px", fontSize: 15, fontWeight: 800, ...TONES.late }}>
          <Icon name="broke" size={22} />
          <span>{problem}</span>
        </Box>
      )}
    </Box>
  );
}

/** A big tile to choose between two ways, with a few words of example. */
export function WayTile({ icon, label, example, pressed, disabled, onClick }: { icon?: IconName; label: string; example?: string; pressed: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <ButtonBase
      focusRipple
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      sx={{ justifyContent: "flex-start", gap: "11px", minHeight: example ? 66 : 54, p: "8px 12px", borderRadius: "12px", textAlign: "left", bgcolor: pressed ? "text.primary" : "surface.muted", color: pressed ? "background.paper" : "text.primary", "&.Mui-disabled": { opacity: 0.45 }, ...focusRing }}
    >
      {icon && <Icon name={icon} size={28} />}
      <Box component="span" sx={{ minWidth: 0, ...(icon ? {} : { mx: "auto", textAlign: "center" }) }}>
        <Box component="span" sx={{ display: "block", fontSize: 16, fontWeight: 800, lineHeight: 1.25 }}>{label}</Box>
        {example && <Box component="span" sx={{ display: "block", fontSize: 13, fontWeight: 600, opacity: 0.8, lineHeight: 1.3 }}>{example}</Box>}
      </Box>
    </ButtonBase>
  );
}

/** − [ 50 ] + where the number can also be typed. */
export function CountInput({ value, onChange, label, min = 1, max }: { value: number; onChange: (n: number) => void; label: string; min?: number; max: number }) {
  const step = (sign: "−" | "+", next: number, off: boolean) => (
    <ButtonBase type="button" focusRipple aria-label={`${label} ${sign}`} disabled={off} onClick={() => onChange(next)} sx={{ width: 56, height: 56, fontSize: 28, fontWeight: 700, borderRadius: "12px", bgcolor: "surface.muted", "&.Mui-disabled": { opacity: 0.35 }, ...focusRing }}>
      {sign}
    </ButtonBase>
  );
  return (
    <Box role="group" aria-label={label} sx={{ display: "flex", gap: "8px" }}>
      {step("−", Math.max(min, value - 1), value <= min)}
      <InputBase
        value={value || ""}
        onChange={(e) => onChange(Math.min(max, Number(e.target.value.replace(/\D/g, "").slice(0, 7)) || 0))}
        onFocus={(e) => (e.target as HTMLInputElement).select()}
        slotProps={{ input: { "aria-label": label, inputMode: "numeric", autoComplete: "off" } }}
        sx={{ width: 120, height: 56, border: "2px solid", borderColor: "divider", borderRadius: "12px", "&:focus-within": { borderColor: "text.primary" }, "& input": { p: 0, textAlign: "center", fontSize: 26, fontWeight: 800, ...NUM } }}
      />
      {step("+", value + 1, value >= max)}
    </Box>
  );
}

/** "1 day 600 · 2 days 1,200 · 3 days 1,800": the price as the customer will meet it. */
export function PriceExamples({ values }: { values: Pick<MachineValues, "price" | "days" | "rate"> }) {
  const { t } = useTranslation();
  return (
    <Box data-testid="price-examples" sx={{ p: "10px 12px", borderRadius: "12px", ...TONES.back }}>
      <Box sx={{ fontSize: 14, fontWeight: 700, mb: "6px" }}>{t("machineForm.customerPays")}</Box>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "6px" }}>
        {exampleDays(values.days).map((d) => (
          <Box key={d} sx={{ textAlign: "center", borderRadius: "9px", py: "6px", px: "2px", bgcolor: "background.paper", color: "text.primary" }}>
            <Box sx={{ fontSize: 13, fontWeight: 600, color: "text.secondary" }}>{t("machineForm.dayCount", { count: d })}</Box>
            <Box sx={{ fontSize: 17, fontWeight: 800, overflowWrap: "anywhere", ...NUM }}>{money(chargeFor(values, d))}</Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

/** Where the machines are now: with customers, broken, here. */
export function StockTiles({ out, broken, here }: { out: number; broken: number; here: number }) {
  const { t } = useTranslation();
  const tile = (key: string, icon: IconName, n: number, tone: keyof typeof TONES) => (
    <Box key={key} data-testid={`stock-${key}`} sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "2px", p: "9px 4px", borderRadius: "12px", ...TONES[n > 0 ? tone : "plain"] }}>
      <Icon name={icon} size={22} />
      <Box component="b" sx={{ fontSize: 20, lineHeight: 1.1, ...NUM }}>{n}</Box>
      <Box sx={{ fontSize: 13, fontWeight: 700, textAlign: "center" }}>{t(`machineForm.${key}`)}</Box>
    </Box>
  );
  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "8px" }}>
      {tile("out", "truck", out, "out")}
      {tile("broken", "what", broken, "late")}
      {tile("here", "home", here, "back")}
    </Box>
  );
}

/** A plain button that opens something small. */
export function SmallButton({ icon, children, onClick, expanded }: { icon: IconName; children: ReactNode; onClick: () => void; expanded?: boolean }) {
  return (
    <ButtonBase type="button" focusRipple aria-expanded={expanded} onClick={onClick} sx={{ alignSelf: "flex-start", minHeight: 44, px: "14px", gap: "8px", borderRadius: "10px", bgcolor: "surface.muted", fontSize: 15, fontWeight: 700, ...focusRing }}>
      <Icon name={icon} size={22} />
      {children}
    </ButtonBase>
  );
}

/** A yes/no in place of the big button. */
export function Question({ words, yes, no, onYes, onNo }: { words: string; yes: string; no: string; onYes: () => void; onNo: () => void }) {
  const button = (label: string, onClick: () => void, strong: boolean) => (
    <ButtonBase type="button" focusRipple autoFocus={!strong} onClick={onClick} sx={{ flex: "1 1 130px", minHeight: 56, px: "12px", borderRadius: "12px", fontSize: 17, fontWeight: 800, bgcolor: strong ? "surface.muted" : "primary.main", color: strong ? "text.primary" : "primary.contrastText", ...focusRing }}>{label}</ButtonBase>
  );
  return (
    <Box role="alertdialog" aria-label={words} sx={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <Box sx={{ fontSize: 17, fontWeight: 800 }}>{words}</Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>{button(yes, onYes, true)}{button(no, onNo, false)}</Box>
    </Box>
  );
}
