import { useEffect, useState } from "react";
import { Box, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon, type IconName } from "@/components/ui/pictures";
import { fetchActivityList } from "@/features/activity/api/activityApi";
import { eventSentence } from "@/features/activity/lib/eventSentence";
import type { ActivityEvent } from "@/features/activity/types";
import { useAuthStore } from "@/stores/useAuthStore";
import { saleReturnSentence } from "@/features/retail/returns/traceText";
import { normalizeSaleLines } from "@/features/retail/api/pos.api";
import { heldDocumentLabelKey, resolveHeldDocument } from "@/features/invoices/components/visual/heldDocument";
import { bareSentence, historyRows, linesOf, payloadOf, type HistoryRow } from "./model";
import { formatWhen } from "./formatWhen";
import { GREEN, Meta, RED, rs, Section, WARN } from "./parts";
import { DOC_ICONS, methodIcon, signed, useKindName } from "./BillMoney";

/** Activity events with their "checked" state, for people allowed to see the activity list. */
function useBillActivity(invoice: any): any[] {
  const canView = useAuthStore((s) => s.hasPermission("activity:view"));
  const id = invoice?.invoice_id;
  const [fetched, setFetched] = useState<ActivityEvent[]>([]);
  useEffect(() => {
    if (!id || !canView) {
      setFetched([]);
      return;
    }
    let active = true;
    fetchActivityList({ preset: "this_month" }, 1, 20, id)
      .then((res) => {
        if (active) setFetched(res.events ?? []);
      })
      .catch(() => {
        if (active) setFetched([]);
      });
    return () => {
      active = false;
    };
  }, [id, canView]);
  return fetched.length > 0 ? fetched : invoice?.activity_events || [];
}

/** Whether someone has checked this happening: one quiet line, however many events it has. */
function CheckState({ events }: { events: any[] }) {
  const { t } = useTranslation();
  if (events.length === 0) return null;
  if (!events.every((ev) => ev.checked_at)) return <Meta parts={[t("activity.notChecked")]} />;
  const names = [...new Set(events.map((ev) => ev.checked_by_name || t("activity.checked")))].join(", ");
  return (
    <Box data-testid="history-checked" sx={{ display: "flex", alignItems: "center", gap: "4px", fontSize: 13, color: GREEN }}>
      <Icon name="ok" size={14} />
      {names}
    </Box>
  );
}

export function History({ invoice, order }: { invoice: any; order?: number }) {
  const { t, i18n } = useTranslation();
  const kindName = useKindName();
  const rows = historyRows(invoice, useBillActivity(invoice));

  const machineName = (line: any) => {
    const e = line.Equipment || {};
    return (i18n.language?.startsWith("si") && e.equipment_name_si) || e.equipment_name || t("invoices.billWindow.machineNo", { id: line.equipment_id });
  };
  const docType = resolveHeldDocument(invoice).type;
  const docName = docType ? t(heldDocumentLabelKey(docType)) : t("invoices.billWindow.kept");

  const describe = (row: HistoryRow): { icon: IconName; words: string; colour?: string } => {
    switch (row.kind) {
      case "given": {
        const names = [
          ...linesOf(invoice).map((l) => `${machineName(l)}${Number(l.borrow_quantity) > 1 ? ` ×${l.borrow_quantity}` : ""}`),
          ...normalizeSaleLines(invoice).map((l) => `${l.description}${Number(l.qty) > 1 ? ` ×${l.qty}` : ""}`),
        ].join(", ");
        return { icon: "hand", colour: WARN, words: names ? `${t("invoices.billWindow.given")}: ${names}` : t("invoices.billWindow.given") };
      }
      case "back": {
        const h = row.handover!;
        const counts = h.broken
          ? `${h.good ? `${t("invoices.billWindow.good")} ${h.good} · ` : ""}${t("invoices.billWindow.broken")} ${h.broken}`
          : String(h.good);
        return { icon: h.broken ? "broke" : "ok", colour: h.broken ? RED : GREEN, words: `${t("invoices.billWindow.came")}: ${machineName(row.line)} · ${counts}` };
      }
      case "payment":
        return { icon: methodIcon(row.payment!.method), words: `${kindName(row.payment!)} ${signed(row.payment!.amount)}` };
      case "cancelled": {
        const p = row.payment!;
        const reason = (i18n.language?.startsWith("si") && p.reason.si) || p.reason.en;
        return { icon: "x", words: [`${t("invoices.billWindow.cancelled")} ${signed(p.amount)}`, reason, p.reason.note].filter(Boolean).join(" · ") };
      }
      case "payRestored": {
        const p = payloadOf(row.trace);
        const amount = p.amount !== undefined ? signed(Number(p.amount)) : "";
        const approved = p.approved_by_name ? `${t("invoices.pay.approvedBy")}: ${p.approved_by_name}` : "";
        return { icon: "ok", words: [`${t("invoices.pay.restored")} ${amount}`.trim(), approved].filter(Boolean).join(" · ") };
      }
      case "docBack":
        return { icon: docType ? DOC_ICONS[docType] : "nic", words: `${docName} · ${t("invoices.billWindow.givenBack")}` };
      case "docKept":
        return { icon: docType ? DOC_ICONS[docType] : "nic", words: `${docName} · ${t("invoices.billWindow.kept")}` };
      case "done":
        return { icon: "ok", colour: GREEN, words: t("invoices.billWindow.done") };
      case "reopened":
        return { icon: "list", words: t("invoices.billWindow.reopened") };
      case "fees": {
        const p = payloadOf(row.trace);
        if (row.trace?.event_action === "FEE_LINE_ADDED") {
          const reason = p.reason?.note || (i18n.language?.startsWith("si") ? p.reason?.label_si : p.reason?.label_en);
          const step = `${Number(p.change) > 0 ? "+" : "−"}${rs(Math.abs(Number(p.change)))}`;
          return { icon: p.kind === "transport" ? "truck" : "cut", words: [`${t(`invoices.billWindow.${p.kind === "transport" ? "transport" : "discount"}`)} ${step}`, reason].filter(Boolean).join(" · ") };
        }
        const values = [
          p.transport_fee !== undefined ? `${t("invoices.billWindow.transport")} ${rs(Number(p.transport_fee))}` : "",
          p.discount_amount !== undefined ? `${t("invoices.billWindow.discount")} ${rs(Number(p.discount_amount))}` : "",
        ].filter(Boolean);
        return { icon: "cut", words: [t("invoices.billWindow.feesChanged"), ...values].join(" · ") };
      }
      case "method":
        return { icon: "card", words: t("invoices.billWindow.methodChanged") };
      case "printed":
        return { icon: "print", words: t("invoices.billWindow.printed") };
      case "saleReturn":
        return { icon: "basket", words: saleReturnSentence(row.trace, t) || row.trace.comments || t("invoices.ReadOnlyInvoiceModal.activityLogged") };
      case "deleted":
        return { icon: "x", colour: RED, words: t("invoices.billWindow.deleted") };
      case "restored":
        return { icon: "ok", words: t("invoices.billWindow.restored") };
      case "activity":
        return { icon: "list", words: bareSentence(eventSentence(row.events[0]), row.events[0]) };
      default:
        return { icon: "list", words: row.trace?.comments || t("invoices.ReadOnlyInvoiceModal.activityLogged") };
    }
  };

  return (
    <Section icon="clock" title={t("invoices.billWindow.history")} order={order}>
      {rows.map((row) => {
        const { icon, words, colour } = describe(row);
        return (
          <Box key={row.key} data-testid={`history-${row.kind}`} sx={{ display: "flex", gap: "9px", borderTop: "1px solid", borderColor: "divider", pt: 1 }}>
            <Box sx={{ color: colour || "text.secondary", mt: "1px" }}>
              <Icon name={icon} size={21} />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 14, fontWeight: 700, overflowWrap: "anywhere", fontVariantNumeric: "tabular-nums" }}>{words}</Typography>
              <Meta
                parts={[
                  formatWhen(row.at, i18n.language),
                  row.handover?.enteredAt && `${t("invoices.billWindow.entered")} ${formatWhen(row.handover.enteredAt, i18n.language)}`,
                  row.by,
                ]}
              />
              <CheckState events={row.events} />
            </Box>
          </Box>
        );
      })}
    </Section>
  );
}
