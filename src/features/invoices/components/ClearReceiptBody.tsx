import type { CSSProperties, ReactNode } from "react";
import i18n from "@/i18n";
import { formatQty } from "@/features/retail/format";
import type { SoldBillTotals, SoldReceiptLine } from "@/features/retail/receipts/receiptModel";
import type { BillLanguage } from "../billPrint/settings";
import { billDay, billTime } from "../lib/billDates";

// The "Clear" bill: every kind of fact in its own box, in plain words, so a child can read it.
// Everything is styled inline because only the markup is sent
// to the printer. Black and white only: greys turn into dots on thermal paper.

export interface ClearLine {
  id: string | number;
  name: string;
  code?: string;
  qty: number;
  /** How many of them came back. */
  backQty?: number;
  start?: string;
  end?: string | null;
  days: number;
  lineTotal: number;
  pricingText: string;
  returnedDate?: string | null;
  isSale?: boolean;
  basePrice?: number;
  minDays?: number;
  extraRate?: number;
}

export interface ClearBill {
  docType: "ESTIMATE" | "DISPATCH" | "COMPLETED";
  docNumber: string;
  issuedDate: string;
  customer: { name: string; nic: string; phone: string; address?: string };
  beneficiary: { name: string; phone: string } | null;
  lines: ClearLine[];
  subtotal: number;
  transport: number;
  discount: number;
  lateFees: number;
  grandTotal: number;
  payments: { amount: number; method: string; date?: string; refund?: boolean }[];
  totalPaid: number;
  balanceDue: number;
  idHeld: boolean;
  heldDoc: "nic" | "driving_licence" | "passport" | null;
  kind: "rental" | "sale" | "mixed";
  sold: SoldReceiptLine[];
  soldTotals: SoldBillTotals | null;
  /** The amounts of the hardware items; their names stay in the shop. */
  hardware?: number[];
}

interface Props {
  bill: ClearBill;
  lng: BillLanguage;
  company: { name: string; address: string; phone: string; email: string };
  currency: string;
  /** The words used when a fact is missing; such rows are left out. */
  missing: string[];
  narrow: boolean;
  wide: boolean;
  compact: boolean;
  showSoldList: boolean;
  showTerms: boolean;
  showIdStatus: boolean;
  customNotes?: string;
  extraRule?: string | null;
  signatures: ReactNode;
  barcode: ReactNode;
}

const NUM: CSSProperties = { fontVariantNumeric: "tabular-nums" };
const KEEP: CSSProperties = { breakInside: "avoid", pageBreakInside: "avoid" };
/** White words on black. The Sinhala bill's thicker letters are drawn with a black outline, which would eat them. */
const ON_BLACK: CSSProperties = { background: "#000", color: "#fff", WebkitTextStroke: "0" };
const same = (a: number, b: number) => Math.abs(a - b) < 1;

function Tick({ on, size }: { on: boolean; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" style={{ flex: "none", display: "block" }}>
      <rect x="1" y="1" width="14" height="14" fill="#fff" stroke="#000" strokeWidth="2" />
      {on && <path d="M3.6 8.4l3 3 5.6-6.6" fill="none" stroke="#000" strokeWidth="2.4" />}
    </svg>
  );
}

export function ClearReceiptBody(p: Props) {
  const { bill: b, lng, company, currency, narrow, wide, compact } = p;
  const t = (key: string, options: Record<string, unknown> = {}) => i18n.t(key, { lng, ...options }) as string;
  const si = lng === "si";
  const zoom = narrow ? 0.8 : wide ? 1.15 : compact ? 0.9 : 1;
  const px = (n: number) => `${Math.round(n * zoom * 10) / 10}px`;

  const money = (n: number) => `${currency} ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  /** A price per day: no ".00" when it is a round figure. */
  const rate = (n: number) => (Number.isInteger(n) ? `${currency} ${n.toLocaleString("en-US")}` : money(n));

  const estimate = b.docType === "ESTIMATE";
  const saleOnly = b.kind === "sale";
  const back = b.lines.reduce((sum, l) => sum + (l.backQty ?? 0), 0);
  const out = b.lines.reduce((sum, l) => sum + l.qty, 0) - back;
  const owed = estimate ? b.grandTotal : b.balanceDue;
  const giveBack = estimate ? 0 : Math.max(0, Math.round((b.totalPaid - b.grandTotal) * 100) / 100);
  const known = (v?: string) => !!v && !p.missing.includes(v);

  const heading = (text: string) => (
    <div style={{ ...ON_BLACK, fontWeight: 700, fontSize: px(12), margin: `${px(7)} 0 ${px(3)}`, padding: "1px 6px" }}>{text}</div>
  );
  const row = (label: ReactNode, value: ReactNode, style: CSSProperties = {}) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px", ...style }}>
      <span>{label}</span>
      <b style={{ textAlign: "right", overflowWrap: "anywhere", ...NUM }}>{value}</b>
    </div>
  );
  const amount = (label: ReactNode, value: string, style: CSSProperties = {}) =>
    row(label, <span style={{ whiteSpace: "nowrap" }}>{value}</span>, style);
  const totalLine: CSSProperties = { borderTop: "1px solid #000", marginTop: "3px", paddingTop: "3px", fontWeight: 800, fontSize: px(15) };
  const small = (text: string) => <span style={{ display: "block", fontSize: px(10.5), fontWeight: 700 }}>{text}</span>;
  const strong = (text: string, size: number) => <b style={{ display: "block", fontSize: px(size), lineHeight: 1.2, ...NUM }}>{text}</b>;

  /** How the amount of one machine line was worked out, in words that add up to it. */
  const priceWords = (l: ClearLine): string[] => {
    if (l.isSale || l.basePrice === undefined) return [l.pricingText];
    const { basePrice, minDays = 1, extraRate = basePrice, qty, days } = l;
    const each = qty > 1;
    if (minDays <= 1 && basePrice === extraRate) {
      const perDay = each ? t("receipt.clear.perDayEach", { rate: rate(basePrice) }) : t("receipt.clear.perDay", { rate: rate(basePrice) });
      if (!same(basePrice * days * qty, l.lineTotal)) return [perDay];
      return [each ? t("receipt.clear.daysMachines", { count: days, qty }) : t("receipt.clear.days", { count: days }), perDay];
    }
    const first = each
      ? t("receipt.clear.firstDaysEach", { count: minDays, rate: rate(basePrice) })
      : t("receipt.clear.firstDays", { count: minDays, rate: rate(basePrice) });
    const more = days - minDays;
    if (more > 0 && same((basePrice + more * extraRate) * qty, l.lineTotal)) return [first, t("receipt.clear.moreDays", { count: more, rate: rate(extraRate) })];
    return extraRate > 0 ? [first, t("receipt.clear.thenPerDay", { rate: rate(extraRate) })] : [first];
  };

  const title = estimate
    ? t("receipt.minimal.billEstimate")
    : saleOnly
      ? t("receipt.sSaleBill")
      : b.docType === "COMPLETED" || (b.lines.length > 0 && out === 0)
        ? t("receipt.minimal.billCompleted")
        : t("receipt.minimal.billDispatch");

  const totals = b.soldTotals;
  const hardware = b.hardware ?? [];
  const rules = [t("receipt.clear.rule1"), t("receipt.clear.rule2"), t("receipt.clear.rule3"), t("receipt.clear.rule4"), p.extraRule].filter(Boolean) as string[];

  return (
    <div data-testid="clear-bill" style={{ fontSize: px(12.5), lineHeight: 1.3, fontWeight: si ? 600 : 500, color: "#000", ...NUM }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: px(20), fontWeight: 800, lineHeight: 1.15, textTransform: "uppercase" }}>{company.name}</div>
        <div>{t("receipt.clear.business")}</div>
        {company.address && <div>{company.address}</div>}
        {company.phone && <div>{t("receipt.tel")} {company.phone}</div>}
        {company.email && <div>{company.email}</div>}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", fontSize: px(16), fontWeight: 800, borderTop: "2px solid #000", marginTop: "6px", paddingTop: "4px" }}>
        <span>{title}</span>
        <span style={{ whiteSpace: "nowrap" }}>{b.docNumber}</span>
      </div>
      {(narrow ? row : amount)(t("receipt.clear.billDate"), [billDay(b.issuedDate, lng, true), billTime(b.issuedDate)].filter(Boolean).join(", "))}

      {!saleOnly && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", border: "2px solid #000", marginTop: "6px", ...KEEP }}>
          <div style={{ padding: "4px 6px" }}>
            {small(t("receipt.clear.machines"))}
            {strong(estimate ? String(out) : out > 0 ? t("receipt.clear.withYou", { count: out }) : t("receipt.clear.allBack"), 15)}
            {!estimate && out > 0 && back > 0 && <span style={{ display: "block", fontSize: px(11.5) }}>{t("receipt.clear.cameBackCount", { count: back })}</span>}
          </div>
          <div style={{ padding: "4px 6px", borderLeft: "2px solid #000" }}>
            {small(t("receipt.clear.toPay"))}
            {strong(owed > 0 ? money(owed) : t("receipt.clear.nothing"), 15)}
          </div>
        </div>
      )}

      {heading(t("receipt.clear.customer"))}
      <div style={{ fontSize: px(15), fontWeight: 800, lineHeight: 1.2 }}>{b.customer.name}</div>
      {known(b.customer.phone) && row(t("receipt.clear.phone"), b.customer.phone)}
      {known(b.customer.nic) && row(t("receipt.clear.nic"), b.customer.nic)}
      {b.customer.address && row(t("receipt.clear.address"), b.customer.address)}
      {b.beneficiary && row(t("receipt.clear.onBehalfOf"), [b.beneficiary.name, b.beneficiary.phone].filter(Boolean).join(" · "))}

      {b.lines.length > 0 && heading(estimate ? t("receipt.clear.machinesWanted") : t("receipt.clear.machinesRented"))}
      {b.lines.map((l, i) => {
        const cameBack = l.backQty ?? 0;
        const all = cameBack >= l.qty;
        return (
          <div key={l.id} data-row="machine" className="avoid-break" style={{ paddingBottom: "5px", ...(i > 0 ? { borderTop: "2px dashed #000", paddingTop: "5px" } : {}), ...KEEP }}>
            <div style={{ fontSize: px(15), fontWeight: 800, lineHeight: 1.2 }}>
              {i + 1}. {l.name}
              {l.qty > 1 ? ` × ${l.qty}` : ""} {l.code && <span style={{ fontSize: px(11.5), fontWeight: 500 }}>{l.code}</span>}
            </div>
            {!l.isSale && (
              <div style={{ border: "2px solid #000", margin: "3px 0" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
                  <div style={{ padding: "2px 5px" }}>
                    {small(estimate ? t("receipt.clear.from") : t("receipt.clear.taken"))}
                    {strong(billDay(l.start, lng) || "—", 14)}
                  </div>
                  <div style={{ padding: "2px 5px", borderLeft: "1px solid #000" }}>
                    {small(all && !estimate ? t("receipt.clear.cameBack") : t("receipt.clear.bringBack"))}
                    {strong(all && !estimate ? billDay(l.returnedDate, lng) || "—" : billDay(l.end, lng) || t("receipt.clear.noDate"), 14)}
                  </div>
                </div>
                {!estimate && (
                  <div
                    data-returned={all ? "all" : cameBack > 0 ? "some" : "none"}
                    style={{ display: "flex", alignItems: "center", gap: "6px", borderTop: "1px solid #000", padding: "2px 5px", fontWeight: 800, fontSize: px(13), ...(all ? ON_BLACK : {}) }}
                  >
                    <Tick on={all} size={Math.round(15 * zoom)} />
                    <span>{all ? t("receipt.clear.returned") : cameBack > 0 ? t("receipt.clear.someReturned", { back: cameBack, out: l.qty - cameBack }) : t("receipt.clear.notReturned")}</span>
                  </div>
                )}
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "8px" }}>
              <span>
                {priceWords(l).map((words, n) => (
                  <span key={n} style={{ display: "block" }}>{words}</span>
                ))}
              </span>
              <b style={{ fontSize: px(14), whiteSpace: "nowrap" }}>{money(l.lineTotal)}</b>
            </div>
          </div>
        );
      })}

      {b.kind !== "rental" && p.showSoldList && b.sold.length > 0 && (
        <>
          {heading(estimate ? t("receipt.clear.goods") : t("receipt.clear.goodsBought"))}
          {b.sold.map((l) => (
            <div key={l.id} data-row="sold" className="avoid-break" style={{ marginBottom: "4px", ...KEEP }}>
              <div style={{ fontWeight: 800 }}>{l.name}</div>
              {amount(`${formatQty(l.qty)} ${l.unit} × ${rate(l.unitPrice)}`, money(l.lineTotal))}
              {l.lineDiscount > 0 && <div>{t("receipt.sOff", { amount: money(l.lineDiscount) })}</div>}
              {l.returnedQty > 0 && <div style={{ fontWeight: 800 }}>{t("receipt.sReturnedQty", { qty: formatQty(l.returnedQty) })}</div>}
            </div>
          ))}
        </>
      )}

      {hardware.length > 0 && (
        <div data-testid="receipt-hardware" className="avoid-break" style={KEEP}>
          {heading(t("receipt.hardware.title"))}
          {hardware.map((n, i) => (
            <div key={i}>{amount(t("receipt.hardware.item", { n: i + 1 }), money(n))}</div>
          ))}
        </div>
      )}

      {heading(t("receipt.clear.cost"))}
      {totals ? (
        <>
          {totals.kind === "mixed" && amount(t("receipt.clear.rent"), money(totals.rent))}
          {amount(t("receipt.clear.goodsRow"), money(totals.items))}
        </>
      ) : (
        amount(t("receipt.clear.rent"), money(b.subtotal))
      )}
      {b.transport > 0 && amount(t("receipt.minimal.transport"), `+ ${money(b.transport)}`)}
      {b.discount > 0 && amount(t("receipt.minimal.discount"), `− ${money(b.discount)}`)}
      {totals && totals.returned > 0 && amount(t("receipt.clear.goodsBack"), `− ${money(totals.returned)}`)}
      {b.lateFees > 0 && amount(t("receipt.clear.late"), `+ ${money(b.lateFees)}`)}
      {hardware.length > 0 && amount(t("receipt.hardware.title"), `+ ${money(hardware.reduce((sum, n) => sum + n, 0))}`)}
      {amount(t("receipt.minimal.total"), money(b.grandTotal), totalLine)}

      {!estimate && b.payments.length > 0 && (
        <>
          {heading(t("receipt.clear.payments"))}
          {b.payments.map((pay, i) => (
            <div key={i} data-row="payment" style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "8px", padding: "1px 0", ...(i > 0 ? { borderTop: "1px dotted #000" } : {}), ...KEEP }}>
              <span>
                {pay.date && <b>{billDay(pay.date, lng)}</b>}
                {pay.date && billTime(pay.date) ? `, ${billTime(pay.date)}` : ""}
                <span style={{ display: "block" }}>
                  {pay.refund ? `${t("receipt.clear.weGaveBack")} · ` : ""}
                  {pay.method}
                </span>
              </span>
              <b style={{ whiteSpace: "nowrap" }}>{pay.refund ? "− " : ""}{money(pay.amount)}</b>
            </div>
          ))}
          {amount(t("receipt.clear.youPaid"), money(b.totalPaid), totalLine)}
          {totals && totals.changeDue > 0 && amount(t("receipt.sChange"), money(totals.changeDue))}
        </>
      )}

      {!estimate && (
        <div
          data-testid="clear-owed"
          className="avoid-break"
          style={{ ...ON_BLACK, display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", padding: "4px 6px", marginTop: "5px", fontWeight: 800, ...KEEP }}
        >
          {owed > 0 || giveBack > 0 ? (
            <>
              <span style={{ fontSize: px(13), lineHeight: 1.15 }}>{owed > 0 ? t("receipt.clear.stillToPay") : t("receipt.clear.toGiveBack")}</span>
              <b style={{ fontSize: px(19), whiteSpace: "nowrap" }}>{money(owed > 0 ? owed : giveBack)}</b>
            </>
          ) : (
            <>
              <Tick on size={Math.round(20 * zoom)} />
              <b style={{ flex: 1, fontSize: px(17) }}>{t("receipt.clear.allPaid")}</b>
            </>
          )}
        </div>
      )}

      {p.showIdStatus && !saleOnly && !estimate && (
        <div data-testid="clear-id" className="avoid-break" style={{ border: "2px solid #000", marginTop: "5px", padding: "3px 6px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", columnGap: "8px", ...KEEP }}>
          <span style={{ fontWeight: 700 }}>
            {b.heldDoc === "driving_licence" ? t("receipt.clear.yourLicence") : b.heldDoc === "passport" ? t("receipt.clear.yourPassport") : t("receipt.clear.yourId")}
          </span>
          <b>{b.idHeld ? t("receipt.clear.keptAtShop") : t("receipt.clear.notAtShop")}</b>
        </div>
      )}

      {p.customNotes && (
        <>
          {heading(t("receipt.clear.note"))}
          <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{p.customNotes}</div>
        </>
      )}

      {p.showTerms && !saleOnly && !estimate && (
        <div className="avoid-break" style={KEEP}>
          {heading(t("receipt.clear.rules"))}
          <div style={{ fontSize: px(11), lineHeight: 1.25 }}>
            {rules.map((rule, i) => (
              <div key={i} style={{ display: "flex", gap: "4px" }}>
                <span style={{ minWidth: px(12), textAlign: "right" }}>{i + 1}.</span>
                <span>{rule}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!saleOnly && !estimate && p.signatures}
      {p.barcode}

      <div style={{ textAlign: "center", fontWeight: 800, fontSize: px(14), marginTop: "5px" }}>{t("receipt.clear.thanks")}</div>
      <div style={{ textAlign: "center", fontSize: px(9) }}>{t("receipt.clear.poweredBy")}</div>
      <div style={{ height: "2mm" }} />
    </div>
  );
}
