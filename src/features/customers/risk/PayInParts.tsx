import { useState } from "react";
import { Box, Button, ButtonBase, Dialog, DialogActions, DialogContent, TextField } from "@mui/material";
import { useTranslation } from "react-i18next";
import { BigAction, DialogHead, Icon, MoneyInput, NoButton, NoteButtons, dialogFoot, dialogPaper } from "@/components/ui/pictures";
import { PickTile } from "@/features/invoices/components/newBill/shared";
import { TONES } from "@/features/invoices/components/billWindow/parts";
import { useDates } from "@/features/dashboard/components/useDates";
import { useAuthStore } from "@/stores/useAuthStore";
import { addDaysLocal, todayLocalStr } from "@/lib/dates";
import { useSavePlan, useStopPlan, type PayEvery, type PaymentPlan, type RiskBill } from "./risk.api";

const NUM = { fontVariantNumeric: "tabular-nums" } as const;
const rs = (n: number) => `Rs. ${Math.round(n).toLocaleString("en-LK")}`;
const EVERY: PayEvery[] = ["week", "two_weeks", "month"];

/** The plan in a few words: how much, how often, and what is next. */
export function PlanLine({ plan }: { plan: PaymentPlan }) {
  const { t } = useTranslation();
  const { format } = useDates();
  const day = format(plan.on, { weekday: "short", day: "numeric", month: "short" });
  const tone = plan.state === "missed" ? TONES.late : plan.state === "today" ? TONES.out : TONES.back;
  return (
    <Box data-testid="plan-line" data-state={plan.state} sx={{ display: "flex", alignItems: "center", gap: "8px", p: "7px 10px", borderRadius: "10px", fontSize: 14, fontWeight: 700, ...NUM, ...tone }}>
      <Box component="span" sx={{ lineHeight: 0, flexShrink: 0 }}><Icon name={plan.state === "missed" ? "broke" : "repeat"} size={20} /></Box>
      <Box sx={{ minWidth: 0 }}>
        <Box sx={{ fontWeight: 800 }}>{t(`plan.${plan.state}`, { amount: rs(plan.to_pay), day })}</Box>
        <Box sx={{ fontSize: 13 }}>
          {t(`plan.each.${plan.every}`, { amount: rs(plan.amount) })}
          {plan.missed_before > 0 && ` · ${t("plan.missedBefore", { count: plan.missed_before })}`}
        </Box>
      </Box>
    </Box>
  );
}

interface Props {
  customerId: number;
  name: string;
  owes: number;
  bills: RiskBill[];
  plan: PaymentPlan | null | undefined;
}

/** "Paying in parts": opens the small window where the amount, how often and the first day are agreed. */
export function PayInPartsButton(props: Props) {
  const { t } = useTranslation();
  const may = useAuthStore((s) => s.hasPermission("calls:view") || s.hasPermission("customer:edit"));
  const [open, setOpen] = useState(false);
  if (!may || props.owes <= 1) return null;
  return (
    <>
      <ButtonBase focusRipple data-testid="pay-in-parts" onClick={() => setOpen(true)} sx={{ minHeight: 44, px: "12px", gap: "8px", borderRadius: "10px", border: "1px solid currentColor", fontSize: 14, fontWeight: 800, "&.Mui-focusVisible": { outline: "3px solid", outlineOffset: "2px" } }}>
        <Icon name="repeat" size={20} />
        {t(props.plan ? "plan.change" : "plan.title")}
      </ButtonBase>
      {open && <PlanDialog {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

function PlanDialog({ customerId, name, owes, bills, plan, onClose }: Props & { onClose: () => void }) {
  const { t } = useTranslation();
  const { format } = useDates();
  const save = useSavePlan(customerId);
  const stop = useStopPlan(customerId);
  const today = todayLocalStr();
  const [amount, setAmount] = useState(plan?.amount ?? 0);
  const [every, setEvery] = useState<PayEvery>(plan?.every ?? "week");
  const [first, setFirst] = useState(plan && plan.on >= today ? plan.on : addDaysLocal(today, 7));
  const last = addDaysLocal(today, 62);
  const tooMuch = amount > owes + 0.005;
  const badDay = !first || first < today || first > last;
  const busy = save.isPending || stop.isPending;
  const growing = bills.some((b) => b.out);
  const problem = (save.error || stop.error) as any;
  return (
    <Dialog open onClose={busy ? undefined : onClose} maxWidth="xs" fullWidth aria-labelledby="plan-title" slotProps={{ paper: dialogPaper }}>
      <DialogHead id="plan-title" picture={<Icon name="repeat" size={28} />} title={t("plan.title")} closeLabel={t("common.close")} onClose={onClose} disabled={busy} />
      <DialogContent dividers sx={{ display: "flex", flexDirection: "column", gap: "14px", p: "14px 16px" }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 1, fontWeight: 800, ...NUM }}>
          <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>{name}</Box>
          <Box sx={{ fontSize: 20, whiteSpace: "nowrap" }}>{rs(owes)}</Box>
        </Box>
        <Box sx={{ display: "flex", flexDirection: "column", gap: "9px" }}>
          <Box sx={{ fontWeight: 700 }}>{t("plan.howMuch")}</Box>
          <MoneyInput label={t("plan.howMuch")} value={amount} onChange={setAmount} />
          <NoteButtons onAdd={(n) => setAmount(amount + n)} />
          {tooMuch && <Box role="alert" sx={{ fontSize: 14, fontWeight: 700, color: TONES.late.color }}>{t("plan.tooMuch")}</Box>}
        </Box>
        <Box role="group" aria-label={t("plan.howOften")} sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px" }}>
          {EVERY.map((e) => <PickTile key={e} testId={`every-${e}`} pressed={every === e} onClick={() => setEvery(e)}>{t(`plan.every.${e}`)}</PickTile>)}
        </Box>
        <TextField
          type="date"
          label={t("plan.firstDay")}
          value={first}
          error={badDay}
          helperText={badDay ? t("plan.badDay") : undefined}
          onChange={(e) => setFirst(e.target.value)}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: today, max: last, "data-testid": "plan-first" } }}
        />
        {amount > 0 && !tooMuch && !badDay && (
          <Box data-testid="plan-words" sx={{ p: "10px 12px", borderRadius: "12px", fontWeight: 700, ...TONES.back, ...NUM }}>
            {t(`plan.each.${every}`, { amount: rs(amount) })} · {t("plan.from", { day: format(first, { weekday: "short", day: "numeric", month: "short" }) })}
            <Box sx={{ fontSize: 14 }}>{growing ? t("plan.growing") : t("plan.times", { count: Math.ceil(owes / amount - 0.0001) })}</Box>
          </Box>
        )}
        {problem && <Box role="alert" sx={{ fontWeight: 700, color: TONES.late.color }}>{problem.message || t("risk.notSaved")}</Box>}
        {plan && (
          <Button color="inherit" disabled={busy} onClick={() => stop.mutate(undefined, { onSuccess: onClose })} sx={{ alignSelf: "flex-start", minHeight: 44, fontWeight: 700, textTransform: "none" }}>
            {t("plan.stop")}
          </Button>
        )}
      </DialogContent>
      <DialogActions sx={{ ...dialogFoot, pt: "12px" }}>
        <NoButton onClick={onClose} disabled={busy}>{t("invoices.pay.no")}</NoButton>
        <BigAction
          data-testid="plan-save"
          icons={[<Icon key="o" name="ok" size={26} />]}
          label={t("plan.agree")}
          disabled={busy || !(amount >= 1) || tooMuch || badDay}
          onClick={() => save.mutate({ amount, every, first_on: first }, { onSuccess: onClose })}
        />
      </DialogActions>
    </Dialog>
  );
}
