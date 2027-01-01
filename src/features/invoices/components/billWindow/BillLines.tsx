import { Box, Button, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { MachinePicture } from "@/components/ui/pictures";
import { useOverlay } from "@/components/overlay";
import { useAuthStore } from "@/stores/useAuthStore";
import { normalizeSaleLines } from "@/features/retail/api/pos.api";
import { RETURN_OVERLAY_ID } from "@/features/retail/catalog/overlayIds";
import { formatQty } from "@/features/retail/format";
import { isFullyReturned, returnableLines, returnedOfLabel } from "@/features/retail/returns/returnsModel";
import type { LineToday } from "@/features/invoices/lib/lineCost";
import { lineValueSoFar } from "@/features/invoices/lib/invoiceTotals";
import { handoversFor, outAtOf, outstandingFor, personName, priceParts, type PriceParts } from "./model";
import { formatWhen } from "./formatWhen";
import { hardwareOf } from "@/features/invoices/lib/hardware";
import { ItemTag } from "@/features/invoices/components/newBill/Hardware";
import { AMBER, CARD, GREEN, Meta, RED, rs, Section, WARN } from "./parts";

function Calculation({ parts }: { parts: PriceParts }) {
  const { t } = useTranslation();
  const qty = parts.qty > 1 ? ` × ${parts.qty}` : "";
  const one = `${rs(parts.base)} (${t("invoices.billWindow.days", { count: parts.minDays })})${parts.agreedExtra ? ` + ${parts.agreedExtra} × ${rs(parts.rate)}` : ""}`;
  const more = parts.more;
  return (
    <Box data-testid="price-parts" sx={{ mt: "12px", pt: 1, borderTop: "1px dashed", borderColor: "border.strong", display: "flex", flexDirection: "column", gap: "4px", fontSize: 14, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
      <div>
        {parts.agreedExtra && qty ? `(${one})` : one}
        {qty} = <b>{rs(parts.rent)}</b>
      </div>
      {more && (
        <Box sx={{ color: more.kind === "late" ? RED : more.kind === "early" ? GREEN : "text.primary" }}>
          {t(more.kind === "late" ? "invoices.billWindow.lateFee" : more.kind === "early" ? "invoices.billWindow.unusedDays" : "invoices.billWindow.extraDays")}:{" "}
          {more.days ? t("invoices.billWindow.days", { count: more.units }) : more.units} × {rs(parts.rate)}
          {more.perQty > 1 ? ` × ${more.perQty}` : ""} = <b>{rs(more.amount)}</b>
        </Box>
      )}
    </Box>
  );
}

const Dot = ({ colour, hollow }: { colour: string; hollow?: boolean }) => (
  <Box aria-hidden="true" sx={{ position: "absolute", left: "1px", top: "3px", width: 14, height: 14, borderRadius: "50%", bgcolor: hollow ? "background.paper" : colour, border: hollow ? "3px solid" : 0, borderColor: colour }} />
);

const STEP = {
  position: "relative",
  pl: "28px",
  pb: "14px",
  "&:last-of-type": { pb: 0 },
  "&:not(:last-of-type)::after": { content: '""', position: "absolute", left: "7px", top: "19px", bottom: "1px", width: "2px", bgcolor: "divider" },
} as const;

export function Machines({ invoice, lines, info }: { invoice: any; lines: any[]; /** Days and daily rate under each machine (the Bills page). */ info?: LineToday[] }) {
  const { t, i18n } = useTranslation();
  const when = (v: unknown) => formatWhen(v, i18n.language);
  if (lines.length === 0) return null;
  return (
    <Section icon="what" title={t("invoices.billWindow.machines")}>
      {lines.map((line, i) => {
        const equipment = line.Equipment || {};
        const name =
          (i18n.language?.startsWith("si") && equipment.equipment_name_si) ||
          equipment.equipment_name ||
          t("invoices.billWindow.machineNo", { id: line.equipment_id ?? i + 1 });
        const qty = Number(line.borrow_quantity) || 1;
        const out = outstandingFor(invoice, line);
        const parts = priceParts(invoice, line);
        const late = Boolean(out && out.daysLate > 0);
        const givenBy = personName(invoice.issued_by);
        return (
          <Box key={line.line_id ?? i} data-testid="bill-machine" sx={CARD}>
            <Box sx={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <MachinePicture name={equipment.equipment_name || name} imageUrl={equipment.image_url} seed={line.equipment_id} size={56} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: 17, fontWeight: 800, overflowWrap: "anywhere" }}>
                  {name}
                  {qty > 1 ? ` ×${qty}` : ""}
                </Typography>
                <Meta parts={[equipment.serial_number]} />
              </Box>
              <Typography data-testid="line-amount" sx={{ fontSize: 19, fontWeight: 800, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                {rs(lineValueSoFar(line))}
              </Typography>
            </Box>

            <Box component="ol" sx={{ listStyle: "none", m: 0, mt: "14px", p: 0 }}>
              <Box component="li" sx={STEP}>
                <Dot colour={AMBER} />
                <Typography sx={{ fontSize: 14, fontWeight: 800, color: WARN }}>{t("invoices.billWindow.given")} · {qty}</Typography>
                <Meta parts={[when(outAtOf(invoice, line)), givenBy && `${t("invoices.billWindow.givenBy")}: ${givenBy}`]} />
              </Box>
              {handoversFor(invoice, line).map((h, j) => (
                <Box component="li" key={j} data-testid="handover" sx={STEP}>
                  <Dot colour={GREEN} />
                  <Typography sx={{ fontSize: 14, fontWeight: 800 }}>
                    {t("invoices.billWindow.came")}
                    {h.broken ? (
                      <>
                        {h.good ? ` · ${t("invoices.billWindow.good")} ${h.good}` : ""}
                        <Box component="span" sx={{ color: RED }}> · {t("invoices.billWindow.broken")} {h.broken}</Box>
                      </>
                    ) : (
                      ` · ${h.good}`
                    )}
                  </Typography>
                  <Meta
                    parts={[
                      when(h.at),
                      h.by && `${t("invoices.billWindow.receivedBy")}: ${h.by}`,
                      h.enteredAt && `${t("invoices.billWindow.entered")} ${when(h.enteredAt)}`,
                    ]}
                  />
                </Box>
              ))}
              {out && (
                <Box component="li" data-testid="still-out" sx={STEP}>
                  <Dot colour={late ? RED : AMBER} hollow />
                  <Typography sx={{ fontSize: 14, fontWeight: 800, color: late ? RED : WARN }}>
                    {t("invoices.billWindow.outside")} · {out.qty}
                    {late ? ` · ${t("invoices.billWindow.daysLate", { count: out.daysLate })}` : ""}
                  </Typography>
                  <Meta parts={[out.due && `${t("invoices.billWindow.due")}: ${when(out.due)}`]} />
                </Box>
              )}
            </Box>
            {info?.[i] && (
              <Box data-testid="line-days" sx={{ mt: "10px" }}>
                <Meta
                  parts={[
                    t("invoices.billWindow.days", { count: info[i].isActive ? info[i].daysOut : info[i].billedDays }),
                    Number(line.locked_extra_daily_rate) > 0 && `${t("invoices.newBill.extra")} ${rs(Number(line.locked_extra_daily_rate))}`,
                  ]}
                />
              </Box>
            )}
            {parts && <Calculation parts={parts} />}
          </Box>
        );
      })}
    </Section>
  );
}

/** Goods sold on the bill, with the same "return" action the items section offers elsewhere. */
export function Goods({ invoice, onBeforeReturn }: { invoice: any; onBeforeReturn: () => void }) {
  const { t } = useTranslation();
  const overlay = useOverlay();
  const canReturn = useAuthStore((s) => s.hasPermission)("retail:return") && !invoice?.is_deleted;
  const lines = normalizeSaleLines(invoice);
  if (lines.length === 0) return null;
  const openReturn = (saleLineId: number | null) => {
    onBeforeReturn();
    overlay.open(RETURN_OVERLAY_ID, { invoiceId: Number(invoice.invoice_id), invoice, saleLineId });
  };
  return (
    <Section icon="basket" title={t("invoices.billWindow.goods")}>
      <Box data-testid="items-sold-section" sx={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        {lines.map((line) => {
          const done = returnedOfLabel(line);
          return (
            <Box key={line.sale_line_id} data-testid="sold-line" data-returned={isFullyReturned(line) ? "true" : undefined} sx={{ ...CARD, display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap", opacity: isFullyReturned(line) ? 0.6 : 1 }}>
              <MachinePicture name={line.description} seed={line.product_id ?? line.sale_line_id} size={48} />
              <Box sx={{ flex: "1 1 120px", minWidth: 0 }}>
                <Typography sx={{ fontSize: 17, fontWeight: 800, overflowWrap: "anywhere" }}>{line.description}</Typography>
                <Meta
                  parts={[
                    `${line.qty} ${line.unit_label || ""} × ${rs(line.unit_price)}`.replace("  ", " "),
                    line.line_discount > 0 && `${t("invoices.billWindow.discount")} −${rs(line.line_discount)}`,
                    done && t("retail.returns.returnedOf", { returned: formatQty(done.returned), qty: formatQty(done.of) }),
                    line.line_kind === "unlisted" && <span data-testid="sold-unlisted-badge" title={t("retail.pos.unlistedHint")}>?</span>,
                    line.line_kind === "sundry" && t("retail.pos.sundryBtn"),
                    line.serials && line.serials.length > 0 && `S/N: ${line.serials.join(", ")}`,
                  ]}
                />
              </Box>
              <Typography sx={{ fontSize: 19, fontWeight: 800, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{rs(line.line_total)}</Typography>
              {canReturn && line.status !== "voided" && line.returnable_qty > 0 && (
                <Button onClick={() => openReturn(line.sale_line_id)} aria-label={`${t("retail.returns.returnAction")} ${line.description}`} sx={{ minHeight: 44, fontWeight: 700 }}>
                  {t("retail.returns.returnAction")}
                </Button>
              )}
            </Box>
          );
        })}
        {canReturn && returnableLines(lines).length > 0 && (
          <Button variant="outlined" data-testid="return-items-btn" onClick={() => openReturn(null)} sx={{ minHeight: 44, borderRadius: "10px", fontWeight: 700 }}>
            {t("retail.returns.returnItems")}
          </Button>
        )}
      </Box>
    </Section>
  );
}

/** Hardware typed on the bill. Staff see the names; the customer's bill only says "Item 1". */
export function HardwareItems({ invoice }: { invoice: any }) {
  const { t } = useTranslation();
  const items = hardwareOf(invoice);
  if (items.length === 0) return null;
  return (
    <Section icon="nut" title={t("invoices.hardware.title")}>
      <Box data-testid="bill-hardware" sx={{ ...CARD, display: "flex", flexDirection: "column", gap: "10px" }}>
        {items.map((item, i) => (
          <Box key={i} sx={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <ItemTag n={i + 1} />
            <Typography sx={{ flex: 1, minWidth: 0, fontWeight: 700, overflowWrap: "anywhere" }}>{item.name}</Typography>
            <Typography sx={{ fontSize: 17, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{rs(item.amount)}</Typography>
          </Box>
        ))}
      </Box>
    </Section>
  );
}
