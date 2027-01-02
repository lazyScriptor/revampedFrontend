import { useState } from "react";
import { Box, Button, ButtonBase, Typography } from "@mui/material";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { Gee } from "@/features/gee/Gee";
import { Icon, LetterFace } from "@/components/ui/pictures";
import { SkeletonListRows } from "@/components/ui/loading";
import { TONES } from "@/features/invoices/components/billWindow/parts";
import { ReadOnlyInvoiceModal } from "@/features/invoices/components/ReadOnlyInvoiceModal";
import { RowCallControls } from "@/features/collections/components/RowCallControls";
import { LastCallLine } from "@/features/collections/components/LastCallLine";
import { PayInPartsButton, PlanLine } from "./PayInParts";
import { useCallToday, type CallTodayRow } from "./risk.api";

const NUM = { fontVariantNumeric: "tabular-nums" } as const;
const rs = (n: number) => `Rs. ${Math.round(n).toLocaleString("en-LK")}`;
const calledToday = (r: CallTodayRow) => Boolean(r.last_call?.started_at && dayjs(r.last_call.started_at).isSame(dayjs(), "day"));

function Person({ row, onBill }: { row: CallTodayRow; onBill: (id: number) => void }) {
  const { t } = useTranslation();
  const done = calledToday(row);
  return (
    <Box data-testid="call-row" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px 14px", p: "12px 0", borderTop: "1px solid", borderColor: "divider" }}>
      <LetterFace name={row.name} seed={row.customer_id} size={48} />
      <Box sx={{ flex: "1 1 190px", minWidth: 0 }}>
        <Typography sx={{ fontWeight: 800, fontSize: 17, overflowWrap: "anywhere" }}>
          {row.name} {done && <Box component="span" sx={{ color: TONES.back.color, verticalAlign: "-4px", display: "inline-block", lineHeight: 0 }}><Icon name="ok" size={20} /></Box>}
        </Typography>
        <Typography sx={{ fontSize: 15, color: "text.secondary", ...NUM }}>{row.phone}</Typography>
        {row.step >= 21 && row.address && <Typography sx={{ fontSize: 14, color: "text.secondary" }}>{row.address}</Typography>}
        <LastCallLine lastCall={row.last_call} />
        {row.plan && <Box sx={{ mt: "6px" }}><PlanLine plan={row.plan} /></Box>}
      </Box>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: "8px", flex: "1 1 220px" }}>
        {row.bills.map((b) => (
          <ButtonBase key={b.invoice_id} focusRipple onClick={() => onBill(b.invoice_id)} sx={{ display: "block", textAlign: "left", p: "8px 12px", minHeight: 48, borderRadius: "10px", border: "1px solid", borderColor: "divider", ...NUM }}>
            <Box component="span" sx={{ display: "block", fontWeight: 800, fontSize: 14 }}>INV-{b.invoice_id} · {rs(b.owes)}</Box>
            <Box component="span" sx={{ display: "block", fontSize: 13, color: "text.secondary" }}>{b.out ? t("callToday.out", { days: b.days_out }) : t("callToday.back")}</Box>
          </ButtonBase>
        ))}
      </Box>
      <Box sx={{ display: "flex", flexDirection: "column", alignItems: { xs: "flex-start", md: "flex-end" }, gap: "8px" }}>
        <RowCallControls customerId={row.customer_id} customerName={row.name} phone={row.phone} invoiceIds={row.bills.map((b) => b.invoice_id)} lastCall={row.last_call} compact={false} />
        <PayInPartsButton customerId={row.customer_id} name={row.name} owes={row.owes} bills={row.bills} plan={row.plan} />
      </Box>
    </Box>
  );
}

/** Who to call today, the latest customers first, with what to do for each group. */
export default function CallTodayPage() {
  const { t } = useTranslation();
  const { data, isLoading, isError, refetch } = useCallToday();
  const [bill, setBill] = useState<number | null>(null);
  const rows = data?.customers ?? [];
  const paying = data?.paying ?? [];
  const planOf = (r: CallTodayRow) => (r.plan && r.plan.state !== "ok" ? r.plan.state : null);
  const steps = data?.steps ?? [];
  const last = steps.length - 1;
  // The last step always means "tell the owner", however many steps the shop's days give.
  const groups = [
    { key: "missed", days: 0, text: "Missed", tone: TONES.late, rows: rows.filter((r) => planOf(r) === "missed") },
    { key: "today", days: 0, text: "Today", tone: TONES.out, rows: rows.filter((r) => planOf(r) === "today") },
    ...[...steps.map((days, i) => ({ days, text: i === last ? 4 : Math.min(i + 1, 3) })).reverse(), { days: 0, text: 0 }]
      .map((g) => ({ ...g, key: String(g.days), tone: g.text === 4 ? TONES.late : g.text >= 2 ? TONES.out : TONES.plain, rows: rows.filter((r) => !planOf(r) && r.step === g.days) })),
    // Nobody to call here: they pay as agreed.
    { key: "paying", days: 0, text: "Paying", tone: TONES.back, rows: paying },
  ]
    .map((g) => ({ ...g, rows: [...g.rows].sort((a, b) => Number(calledToday(a)) - Number(calledToday(b))) }))
    .filter((g) => g.rows.length > 0);

  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto", pb: 3 }}>
      <Box sx={{ maxWidth: 1040, mx: "auto", display: "flex", flexDirection: "column", gap: 2 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: "12px", minHeight: 40 }}>
          <Icon name="tel" size={30} />
          <Typography component="h1" sx={{ fontSize: 24, fontWeight: 800, flex: 1 }}>{t("nav.callToday")}</Typography>
          {rows.length > 0 && <Typography sx={{ fontWeight: 700, color: "text.secondary", ...NUM }}>{t("callToday.total", { count: rows.length })}</Typography>}
        </Box>
        {isLoading && <SkeletonListRows rows={5} />}
        {isError && (
          <Box sx={{ textAlign: "center", py: 6 }}>
            <Typography sx={{ fontWeight: 700, mb: 2 }}>{t("callToday.failed")}</Typography>
            <Button variant="outlined" onClick={() => void refetch()} sx={{ minHeight: 48 }}>{t("callToday.again")}</Button>
          </Box>
        )}
        {data && rows.length === 0 && (
          <Box sx={{ textAlign: "center", py: 8, color: TONES.back.color }}>
            <Gee pose="asleep" size={120} play={12} style={{ margin: "0 auto" }} off={<Icon name="ok" size={56} />} />
            <Typography sx={{ fontSize: 19, fontWeight: 800, mt: 1 }}>{t("callToday.none")}</Typography>
          </Box>
        )}
        {groups.map((g, i) => (
          <Box key={g.key} component="section" data-testid={`call-group-${g.key}`} sx={{ bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: "16px", overflow: "hidden" }}>
            <Box sx={{ p: "12px 16px", position: "relative", ...g.tone, ...NUM }}>
              {i === 0 && g.key !== "paying" && <Gee pose="late" size={62} play={8} style={{ position: "absolute", right: 30, top: 3 }} />}
              <Typography component="h2" sx={{ fontSize: 18, fontWeight: 800, pr: i === 0 ? "96px" : 0 }}>{t(`callToday.step${g.text}`, { days: g.days })} · {g.rows.length}</Typography>
              <Typography sx={{ fontSize: 15, fontWeight: 600, pr: i === 0 ? "96px" : 0 }}>{t(`callToday.step${g.text}Do`)}</Typography>
            </Box>
            <Box sx={{ px: "16px", "& > :first-of-type": { borderTop: 0 } }}>
              {g.rows.map((r) => <Person key={r.customer_id} row={r} onBill={setBill} />)}
            </Box>
          </Box>
        ))}
      </Box>
      <ReadOnlyInvoiceModal open={bill !== null} onClose={() => setBill(null)} invoice={bill === null ? null : { invoice_id: bill }} />
    </Box>
  );
}
