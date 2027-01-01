// features/invoices/components/InvoiceReceipt.tsx
import React, { useMemo } from "react";
import { Box } from "@mui/material";
import { useAuthStore } from "@/stores/useAuthStore";
import { CartItem, calculateLineMath } from "./PosLedgerPanel";
import { dueDateOf, periodCharge } from "../lib/lineCost";
import { useInvoiceSignatures } from "@/features/signatures/hooks/useSignatures";
import i18n from "@/i18n";
import { tk } from "@/i18n/marker";
import { RECEIPT_SINHALA_FAMILY, ensureReceiptFontInApp } from "../lib/receiptFont";
import { useBillPrintData, type ReceiptDesign } from "../billPrint/settings";
import { ClearReceiptBody } from "./ClearReceiptBody";
import { HardwareReceiptBlock } from "./HardwareReceiptBlock";
import { hardwareAmounts, rentalBillTotal } from "../lib/hardware";
import { resolveHeldDocument } from "./visual/heldDocument";
import { printableSignatureStyle, usePrintableSignature } from "../lib/printableSignature";
import { normalizeSaleLines } from "@/features/retail/api/pos.api";
import { useReceiptSettings } from "@/features/retail/receipts/useReceiptSettings";
import { billKindOf, normalizeSaleReturn, soldBillTotals, soldLinesOf, type SaleReturnRow, type SoldReceiptLine } from "@/features/retail/receipts/receiptModel";
import { ReturnSlipBody, ShortSaleReceiptBody, SoldItemsBlock, SoldTotalsBlock } from "@/features/retail/receipts/SaleReceiptParts";
import type { RetailReceiptSettings } from "@/features/retail/api/types";

ensureReceiptFontInApp();

// Signature URLs come from the backend as paths like /uploads/signatures/...
// For the receipt (rendered in a print iframe or printed to a thermal
// printer), we need absolute URLs the browser can resolve against the API
// origin, not the frontend origin.
const resolveImageUrl = (url?: string | null) => {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  const apiBase = (import.meta.env.VITE_API_URL as string | undefined) || "";
  const origin = apiBase.replace(/\/api\/?$/, "");
  if (!origin) return url;
  return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
};

// ─── Signature slot ──────────────────────────────────────────────────────────
// Both signatures sit on the same line whatever their shape: every slot is the
// same fixed height and the image is pinned to its bottom edge, so a tall
// operator signature can no longer push its label above the customer's. The
// image's own baseline (not its lowest stroke) rests on the line; a tail such
// as the leg of a p hangs a little below it.
const SIGNATURE_SLOT_PX = 40;

const SignatureSlot: React.FC<{
  src?: string | null;
  label: string;
  name?: string | null;
  align: "left" | "right";
  nameSize?: string;
}> = ({ src, label, name, align, nameSize = "8px" }) => {
  const printable = usePrintableSignature(src);
  return (
    <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", textAlign: align }}>
      <div
        style={{
          height: `${SIGNATURE_SLOT_PX}px`,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: align === "right" ? "flex-end" : "flex-start",
          overflow: "visible",
        }}
      >
        {printable && (
          <img
            src={printable.url}
            data-signature-src={src || undefined}
            alt={label}
            style={printableSignatureStyle(printable.sig)}
          />
        )}
      </div>
      <div style={{ borderTop: "1px solid #000000", paddingTop: "1px", fontWeight: 700 }}>{label}</div>
      <div style={{ fontSize: nameSize, fontWeight: 500 }}>{name}</div>
    </div>
  );
};

// ─── Code 39 Barcode SVG Generator ───────────────────────────────────────────
// High-contrast, zero-dependency 1D barcode that prints razor-sharp on 203/300 DPI thermal heads.
const CODE39_PATTERNS: Record<string, string> = {
  "0": "000110100", "1": "100100001", "2": "001100001", "3": "101100000",
  "4": "000110001", "5": "100110000", "6": "001110000", "7": "000100101",
  "8": "100100100", "9": "001100100", "A": "100001001", "B": "001001001",
  "C": "101001000", "D": "000011001", "E": "100011000", "F": "001011000",
  "G": "000001101", "H": "100001100", "I": "001001100", "J": "000011100",
  "K": "100000011", "L": "001000011", "M": "101000010", "N": "000010011",
  "O": "100010010", "P": "001010010", "Q": "000000111", "R": "100000110",
  "S": "001000110", "T": "000010110", "U": "110000001", "V": "011000001",
  "W": "111000000", "X": "010010001", "Y": "110010000", "Z": "011010000",
  "-": "010000101", ".": "110000100", " ": "011000100", "$": "010101000",
  "/": "010100010", "+": "010001010", "%": "000101010", "*": "010010100",
};

export const Code39Barcode = ({
  value,
  height = 36,
  narrowWidth = 1.3,
  wideWidth = 3.2,
}: {
  value: string;
  height?: number;
  narrowWidth?: number;
  wideWidth?: number;
}) => {
  const clean = `*${value.toUpperCase().replace(/[^0-9A-Z\-.$/+% ]/g, "-")}*`;
  const interGap = narrowWidth;
  const elements: { isBar: boolean; width: number }[] = [];

  for (let i = 0; i < clean.length; i++) {
    const char = clean[i];
    const pattern = CODE39_PATTERNS[char] || CODE39_PATTERNS["-"];
    for (let p = 0; p < pattern.length; p++) {
      elements.push({
        isBar: p % 2 === 0,
        width: pattern[p] === "1" ? wideWidth : narrowWidth,
      });
    }
    if (i < clean.length - 1) {
      elements.push({ isBar: false, width: interGap });
    }
  }

  const totalWidth = elements.reduce((sum, el) => sum + el.width, 0);
  let currentX = 0;
  const rects: React.ReactNode[] = [];

  elements.forEach((el, idx) => {
    if (el.isBar) {
      rects.push(
        <rect
          key={idx}
          x={currentX}
          y={0}
          width={el.width}
          height={height}
          fill="#000000"
        />
      );
    }
    currentX += el.width;
  });

  return (
    <div style={{ textAlign: "center", margin: "6px 0 2px 0" }}>
      <svg
        width={totalWidth}
        height={height}
        viewBox={`0 0 ${totalWidth} ${height}`}
        style={{ display: "inline-block", maxWidth: "95%" }}
      >
        {rects}
      </svg>
      <div
        style={{
          fontSize: "9px",
          letterSpacing: "1.5px",
          fontWeight: "600",
          color: "#000000",
          marginTop: "1px",
        }}
      >
        {clean}
      </div>
    </div>
  );
};

// ─── Format Helpers ─────────────────────────────────────────────────────────
const fmtMoney = (val: number | string | null | undefined, currency = "Rs.") => {
  const n = Number(val || 0);
  return `${currency} ${n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const fmtDate = (dateStr: string | null | undefined) => {
  if (!dateStr) return "N/A";
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime())
      ? String(dateStr)
      : d.toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        });
  } catch {
    return String(dateStr);
  }
};

/** Short payment time for the bill: "18 Dec 2:30 pm" (shop time, no year). Empty when unknown. */
export const fmtPaymentWhen = (dateStr: string | null | undefined) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  const day = d.toLocaleDateString("en-GB", { timeZone: "Asia/Colombo", day: "numeric", month: "short" });
  const time = d
    .toLocaleTimeString("en-US", { timeZone: "Asia/Colombo", hour: "numeric", minute: "2-digit", hour12: true })
    .replace(" ", "")
    .toLowerCase();
  // A date-only payment (back-dated before times could be entered) is stored at midnight, either
  // shop time or UTC (= 5:30am here): show just the day, not a made-up time.
  const utcMidnight = d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0 && d.getUTCMilliseconds() === 0;
  return time === "12:00am" || utcMidnight ? day : `${day} ${time}`;
};

const fmtDateTime = (dateStr: string | null | undefined) => {
  if (!dateStr) return new Date().toLocaleString();
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime())
      ? String(dateStr)
      : d.toLocaleString("en-GB", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        });
  } catch {
    return String(dateStr);
  }
};

/** How many machines on a line came back. A line keeps the day of its latest return even while some are still out. */
const cameBackCount = (line: any, billDone: boolean) => {
  const qty = Number(line.borrow_quantity ?? line.quantity ?? 1);
  if (billDone || /^returned$/i.test(line.line_status || "")) return qty;
  const counted = (Number(line.good_returned_qty) || 0) + (Number(line.defective_returned_qty) || 0);
  // A return day with nothing counted is an old record: all of it came back.
  if (!counted && (line.returned_date || line.actual_return_date)) return qty;
  return Math.min(qty, counted);
};

/** " · 1/3" when only some of a line's machines came back; nothing when all did. */
const partBack = (line: { qty: number; backQty?: number }) => ((line.backQty ?? line.qty) < line.qty ? ` · ${line.backQty}/${line.qty}` : "");

const calculateDays = (start: string, end: string) => {
  if (!start || !end) return 1;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  const diff = Math.ceil((e - s) / (1000 * 60 * 60 * 24));
  return diff < 1 || isNaN(diff) ? 1 : diff;
};

// ─── Interface Definition & Localization Dictionary ──────────────────────────
export type ReceiptLanguage = "en" | "si";

// Receipt labels live in the locale files (`receipt.*`) so the printed bill is maintained with
// every other translation. The receipt language is chosen per bill — independent of the app
// language — so labels are resolved with an explicit `lng`.
const RECEIPT_KEYS = {
  category: tk("receipt.category"),
  estimateTitle: tk("receipt.estimateTitle"),
  estimateSubtitle: tk("receipt.estimateSubtitle"),
  dispatchTitle: tk("receipt.dispatchTitle"),
  dispatchSubtitle: tk("receipt.dispatchSubtitle"),
  completedTitle: tk("receipt.completedTitle"),
  completedSubtitle: tk("receipt.completedSubtitle"),
  docNumber: tk("receipt.docNumber"),
  dateTime: tk("receipt.dateTime"),
  operator: tk("receipt.operator"),
  status: tk("receipt.status"),
  statusActive: tk("receipt.statusActive"),
  statusCompleted: tk("receipt.statusCompleted"),
  statusDraft: tk("receipt.statusDraft"),
  client: tk("receipt.client"),
  nicReg: tk("receipt.nicReg"),
  phone: tk("receipt.phone"),
  address: tk("receipt.address"),
  onBehalfOf: tk("receipt.onBehalfOf"),
  vaultCollateral: tk("receipt.vaultCollateral"),
  vaultHeld: tk("receipt.vaultHeld"),
  vaultReleased: tk("receipt.vaultReleased"),
  vaultPending: tk("receipt.vaultPending"),
  walkInCustomer: tk("receipt.walkInCustomer"),
  notOnFile: tk("receipt.notOnFile"),
  itemCol: tk("receipt.itemCol"),
  qtyTotalCol: tk("receipt.qtyTotalCol"),
  noItems: tk("receipt.noItems"),
  qty: tk("receipt.qty"),
  rate: tk("receipt.rate"),
  returnedOn: tk("receipt.returnedOn"),
  totalLineItems: tk("receipt.totalLineItems"),
  totalMachines: tk("receipt.totalMachines"),
  subtotal: tk("receipt.subtotal"),
  transport: tk("receipt.transport"),
  discount: tk("receipt.discount"),
  lateFees: tk("receipt.lateFees"),
  hardware: tk("receipt.hardware.title"),
  netTotal: tk("receipt.netTotal"),
  advanceDeposit: tk("receipt.advanceDeposit"),
  initialAdvance: tk("receipt.initialAdvance"),
  payment: tk("receipt.payment"),
  totalPaid: tk("receipt.totalPaid"),
  balanceDue: tk("receipt.balanceDue"),
  paidInFull: tk("receipt.paidInFull"),
  remarks: tk("receipt.remarks"),
  termsTitle: tk("receipt.termsTitle"),
  term1: tk("receipt.term1"),
  term2: tk("receipt.term2"),
  term3: tk("receipt.term3"),
  term4: tk("receipt.term4"),
  custSign: tk("receipt.custSign"),
  authSign: tk("receipt.authSign"),
  poweredBy: tk("receipt.poweredBy"),
  tel: tk("receipt.tel"),
  equipmentItem: tk("receipt.equipmentItem"),
  methodCashWallet: tk("receipt.methodCashWallet"),
  methodCash: tk("receipt.methodCash"),
  methodBank: tk("receipt.methodBank"),
  methodCard: tk("receipt.methodCard"),
  daysSuffix: tk("receipt.daysSuffix"),
  openEnded: tk("receipt.openEnded"),
  authorizedOperator: tk("receipt.authorizedOperator"),
  priceTiered: tk("receipt.priceTiered"),
  mBillDispatch: tk("receipt.minimal.billDispatch"),
  mBillCompleted: tk("receipt.minimal.billCompleted"),
  mBillEstimate: tk("receipt.minimal.billEstimate"),
  mSubtotal: tk("receipt.minimal.subtotal"),
  mTransport: tk("receipt.minimal.transport"),
  mDiscount: tk("receipt.minimal.discount"),
  mLateFees: tk("receipt.minimal.lateFees"),
  mTotal: tk("receipt.minimal.total"),
  mPaid: tk("receipt.minimal.paid"),
  mBalance: tk("receipt.minimal.balance"),
  mIdHeld: tk("receipt.minimal.idHeld"),
  mIdNotHeld: tk("receipt.minimal.idNotHeld"),
  mNote: tk("receipt.minimal.note"),
  // retail: goods on a bill, the short sale receipt and the return slip
  sItemsSold: tk("receipt.sItemsSold"),
  sItemsDraft: tk("receipt.sItemsDraft"),
  sRent: tk("receipt.sRent"),
  sItems: tk("receipt.sItems"),
  sReturned: tk("receipt.sReturned"),
  sChange: tk("receipt.sChange"),
  sPaid: tk("receipt.sPaid"),
  sCashier: tk("receipt.sCashier"),
  sBillNo: tk("receipt.sBillNo"),
  sReceipt: tk("receipt.sReceipt"),
  sSaleBill: tk("receipt.sSaleBill"),
  sSaleBillClassic: tk("receipt.sSaleBillClassic"),
  sRefund: tk("receipt.sRefund"),
  rsTitle: tk("receipt.rsTitle"),
  rsGood: tk("receipt.rsGood"),
  rsDamaged: tk("receipt.rsDamaged"),
  rsValue: tk("receipt.rsValue"),
  rsKept: tk("receipt.rsKept"),
  rsBalanceAfter: tk("receipt.rsBalanceAfter"),
  rsReason: tk("receipt.rsReason"),
  rsReturnedOn: tk("receipt.rsReturnedOn"),
} as const;

export type ReceiptLabels = { [K in keyof typeof RECEIPT_KEYS]: string } & {
  thankYou: (company: string) => string;
  equipmentNumber: (id: unknown) => string;
  mReturned: (date: string) => string;
  priceDaily: (days: number, rate: string) => string;
  priceTiered: (base: string, days: number, extra: string) => string;
  returnedQty: (qty: string) => string;
  off: (amount: string) => string;
  refundedVia: (method: string) => string;
};

export const getReceiptLabels = (lng: ReceiptLanguage): ReceiptLabels => {
  const out: Record<string, unknown> = {};
  for (const [name, key] of Object.entries(RECEIPT_KEYS)) out[name] = i18n.t(key, { lng });
  out.thankYou = (company: string) => i18n.t("receipt.thankYou", { lng, company });
  out.equipmentNumber = (id: unknown) => i18n.t("receipt.equipmentNumber", { lng, id });
  out.priceDaily = (days: number, rate: string) => i18n.t("receipt.priceDaily", { lng, count: days, rate });
  out.priceTiered = (base: string, days: number, extra: string) => i18n.t("receipt.priceTiered", { lng, base, days, extra });
  out.mReturned = (date: string) => i18n.t("receipt.minimal.returned", { lng, date });
  out.returnedQty = (qty: string) => i18n.t("receipt.sReturnedQty", { lng, qty });
  out.off = (amount: string) => i18n.t("receipt.sOff", { lng, amount });
  out.refundedVia = (method: string) => i18n.t("receipt.rsRefunded", { lng, method: method || "—" });
  return out as ReceiptLabels;
};

export interface InvoiceReceiptProps {
  // Everything about how the bill looks (paper, language, design, what is on it) comes from the shop's
  // own choices in Settings → Bill. Pass one only to show something else, such as a preview.
  id?: string; // DOM element ID to be printed
  invoice?: any; // Full invoice from backend (Active / Completed)
  isDraft?: boolean; // When true, formats as a draft/quotation slip
  draftData?: {
    customer?: any;
    onBehalfOfCustomer?: any;
    items?: CartItem[];
    /** Goods in the cart (a mixed estimate lists them under the machines). */
    saleLines?: any[];
    /** Hardware typed on the bill: only its amounts are printed. */
    hardware_items?: { name: string; amount: number }[];
    fees?: { transport?: number; discount?: number; advance?: number };
    draftId?: string;
  };
  paperWidth?: "80mm" | "58mm" | "a4";
  density?: "standard" | "compact";
  language?: ReceiptLanguage; // Supports "en" (English) or "si" (Sinhala)
  showTerms?: boolean;
  showBarcode?: boolean;
  customNotes?: string;
  cashierName?: string;
  isPreview?: boolean; // Render visibly on screen inside a dialog preview
  design?: ReceiptDesign;
  showIdStatus?: boolean; // print whether the customer's ID card is kept
  /** Prints the slip of this return instead of the bill. */
  returnSlip?: SaleReturnRow | null;
  /** Overrides the shop's saved retail receipt choices (previews and tests). */
  retailReceipt?: Partial<RetailReceiptSettings>;
  callRecordingTermsLine?: string | null;
}

export function buildSnapshotReceiptProps(log: any) {
  const snap = log?.bill_snapshot || {};
  const isDraft = log?.doc_type === "DRAFT";
  const cust =
    snap.Customer ||
    snap.customer ||
    (log?.customer_name
      ? {
          first_name: log.customer_name,
          last_name: "",
          phone_number: log.customer_phone || "N/A",
        }
      : {});
  const lines = snap.InvoiceLines || snap.items || [];
  const subtotal = Number(snap.sub_total ?? snap.fees?.subtotal ?? log?.subtotal ?? 0);
  const transport = Number(
    snap.transport_fee ?? snap.fees?.transportFee ?? snap.fees?.transport ?? log?.transport_fee ?? 0
  );
  const discount = Number(
    snap.discount_amount ?? snap.fees?.discountAmount ?? snap.fees?.discount ?? log?.discount_amount ?? 0
  );
  const grandTotal = Number(
    snap.total_amount ?? snap.fees?.grandTotal ?? log?.grand_total ?? Math.max(0, subtotal + transport - discount)
  );
  const totalPaid = Number(
    snap.fees?.totalPaid ?? snap.fees?.advance ?? log?.total_paid ?? 0
  );
  const balanceDue = Number(
    snap.fees?.balanceDue ?? log?.balance_due ?? Math.max(0, grandTotal - totalPaid)
  );

  const printedByDisplay = log?.PrintedBy?.first_name
    ? `${log.PrintedBy.first_name} ${log.PrintedBy.last_name || ""}`.trim()
    : log?.printed_by_name || undefined;

  if (isDraft) {
    return {
      isDraft: true,
      invoice: undefined,
      draftData: {
        ...snap,
        draftId: snap.draftId || snap.doc_number || log?.doc_number,
        customer: cust,
        onBehalfOfCustomer: snap.onBehalfOfCustomer || snap.OnBehalfOfCustomer,
        items: lines,
        fees: {
          transport,
          discount,
          advance: totalPaid,
        },
      },
      paperWidth: (log?.paper_width === "58mm" ? "58mm" : "80mm") as "80mm" | "58mm",
      language: (log?.language === "si" ? "si" : "en") as ReceiptLanguage,
      customNotes: log?.custom_notes || snap.customNotes || undefined,
      cashierName: printedByDisplay,
    };
  }

  return {
    isDraft: false,
    draftData: undefined,
    invoice: {
      ...snap,
      invoice_id: snap.invoice_id || log?.invoice_id || log?.doc_number?.replace(/^INV-/i, "") || "POS",
      doc_number: snap.doc_number || log?.doc_number,
      status:
        snap.status ||
        (log?.doc_type === "COMPLETED" ? "Completed" : "Active"),
      issued_date: snap.issued_date || log?.printed_at,
      Customer: cust,
      customer: cust,
      OnBehalfOfCustomer: snap.OnBehalfOfCustomer || snap.onBehalfOfCustomer,
      InvoiceLines: lines,
      items: lines,
      Payments: snap.Payments || [],
      sub_total: subtotal,
      transport_fee: transport,
      discount_amount: discount,
      total_amount: grandTotal,
      total_paid: totalPaid,
      fees: {
        subtotal,
        transportFee: transport,
        discountAmount: discount,
        grandTotal,
        totalPaid,
        balanceDue,
      },
      id_card_status: Boolean(
        snap.id_card_status ?? cust?.is_id_retained_currently ?? false
      ),
    },
    paperWidth: (log?.paper_width === "58mm" ? "58mm" : "80mm") as "80mm" | "58mm",
    language: (log?.language === "si" ? "si" : "en") as ReceiptLanguage,
    customNotes: log?.custom_notes || snap.customNotes || undefined,
    cashierName: printedByDisplay,
    // A return slip is printed from the return stored with it, not from today's bill.
    returnSlip: log?.doc_type === "RETURN_SLIP" && snap.return ? normalizeSaleReturn(snap.return) : undefined,
  };
}

export const InvoiceReceipt = ({
  id,
  invoice,
  isDraft = false,
  draftData,
  paperWidth: givenPaper,
  density: givenDensity,
  language,
  showTerms: givenTerms,
  showBarcode: givenBarcode,
  customNotes,
  cashierName,
  isPreview = false,
  design,
  showIdStatus,
  returnSlip,
  retailReceipt,
  callRecordingTermsLine,
}: InvoiceReceiptProps) => {
  const savedRetail = useReceiptSettings();
  const retail: RetailReceiptSettings = { ...savedRetail, ...retailReceipt };
  const shop = useBillPrintData();
  const paperWidth = givenPaper ?? shop.print.paper;
  const density = givenDensity ?? shop.print.density;
  const showTerms = givenTerms ?? shop.print.terms;
  const showBarcode = givenBarcode ?? shop.print.barcode;
  const activeDesign: ReceiptDesign = design ?? shop.print.design;
  const printIdStatus = showIdStatus ?? shop.print.idStatus;
  const user = useAuthStore((s) => s.user);
  const config = (user as any)?.configData || {};

  const activeLang: ReceiptLanguage = language || shop.print.language;

  const t = getReceiptLabels(activeLang);

  const resolvedCallRecordingLine = useMemo(() => {
    if (callRecordingTermsLine) return callRecordingTermsLine;
    if (invoice?.terms_call_recording) return String(invoice.terms_call_recording);
    if (invoice?.call_recording_terms_line) return String(invoice.call_recording_terms_line);
    const cr = config?.call_recording;
    if (cr?.termsLineEnabled) {
      return activeLang === "si"
        ? cr.termsLine_si || "සේවා සහ වාර්තා තබා ගැනීම සඳහා අපගේ වෙළඳසැල සමඟ සිදු කරන ඇමතුම් පටිගත කළ හැක."
        : cr.termsLine_en || "Calls with our shop may be recorded for service and record-keeping.";
    }
    return null;
  }, [callRecordingTermsLine, invoice?.terms_call_recording, invoice?.call_recording_terms_line, config?.call_recording, activeLang]);

  // Captured signatures for this invoice. Hook returns null when invoice has
  // no id (draft / snapshot preview). We pick the most recent CUSTOMER +
  // OPERATOR signature across all checkpoints; receipt shows one of each.
  const signaturesQuery = useInvoiceSignatures(
    !isDraft && invoice?.invoice_id ? Number(invoice.invoice_id) : null,
  );
  const capturedCustomer = useMemo(() => {
    const list = signaturesQuery.data?.signatures || [];
    const customers = list.filter((s) => s.role === "CUSTOMER");
    return customers[customers.length - 1] || null;
  }, [signaturesQuery.data]);
  const capturedOperator = useMemo(() => {
    const list = signaturesQuery.data?.signatures || [];
    const operators = list.filter((s) => s.role === "OPERATOR");
    return operators[operators.length - 1] || null;
  }, [signaturesQuery.data]);

  // Company Branding from Tenant Config with fallbacks
  const companyName =
    (config?.business_display_name as string) || "GEARGRID RENTALS";
  // Shop contact lines come from Settings → Bill. Empty ones are left off the bill.
  const { address: companyAddress, phone: companyPhone, email: companyEmail } = shop.bill;
  const contactLine = [companyPhone && `${t.tel} ${companyPhone}`, companyEmail].filter(Boolean).join(" · ");
  const currencyCode = (config?.currency_code as string) || "Rs.";

  // Cashier / Operator Fallback
  const operatorName =
    cashierName ||
    (user?.first_name
      ? `${user.first_name} ${user.last_name || ""}`.trim()
      : user?.username || t.authorizedOperator);

  // Normalization logic: handles BOTH active/completed invoices, point-in-time snapshots, AND mid-way draft quotes
  const normalized = useMemo(() => {
    if (isDraft || !invoice) {
      const cust = draftData?.customer || {};
      const benef = draftData?.onBehalfOfCustomer;
      const items = draftData?.items || [];
      const fees: any = draftData?.fees || { transport: 0, discount: 0, advance: 0 };

      const lines = items.map((item: any, idx: number) => {
        const math = calculateLineMath(item, activeLang);
        let pricingText = math.calculationText;
        if (activeLang === "si") {
          const isDailyDraft =
            Number(item.minimum_rental_period || item.locked_minimum_days || 1) <= 1 &&
            Number(item.base_price || item.locked_base_price || 0) ===
              Number(item.extra_daily_rate || item.locked_extra_daily_rate || item.base_price || 0);
          pricingText = isDailyDraft
            ? t.priceDaily(math.totalDays, fmtMoney(item.daily_rate || item.base_price || item.locked_base_price, currencyCode))
            : t.priceTiered(
                fmtMoney(item.base_price || item.locked_base_price, currencyCode),
                Number(item.minimum_rental_period || item.locked_minimum_days || 1),
                fmtMoney(item.extra_daily_rate || item.locked_extra_daily_rate, currencyCode),
              );
        }

        return {
          id: item.cart_id || item.line_id || `draft-line-${idx}`,
          name:
            item.equipment_name ||
            item.Equipment?.equipment_name ||
            t.equipmentItem,
          code: item.serial_number || item.Equipment?.serial_number || "",
          qty: Number(item.borrow_quantity || 1),
          start: item.borrow_date,
          end: dueDateOf(item),
          days: math.totalDays,
          lineTotal: Number(item.line_total_amount || math.lineCost || 0),
          pricingText,
          basePrice: Number(item.base_price ?? item.locked_base_price ?? 0),
          minDays: Number(item.minimum_rental_period ?? item.locked_minimum_days ?? 1),
          extraRate: Number(item.extra_daily_rate ?? item.locked_extra_daily_rate ?? item.base_price ?? item.locked_base_price ?? 0),
          status: "Draft",
          backQty: 0,
          returnedDate: null,
          isSale: false,
        };
      });

      // A mixed estimate also lists the goods in the cart and adds them to the figures.
      const draftSold: SoldReceiptLine[] = (draftData?.saleLines || []).map((l: any, idx: number) => ({
        id: `draft-sale-${l.cart_id || idx}`,
        name: String(l.description || ""),
        qty: Number(l.qty) || 0,
        unit: String(l.unit_label || "pcs"),
        unitPrice: Number(l.unit_price) || 0,
        lineDiscount: Number(l.line_discount) || 0,
        lineTotal: Number(l.line_total) || 0,
        returnedQty: 0,
        fullyReturned: false,
      }));
      const draftItems = Math.round(draftSold.reduce((acc, l) => acc + l.lineTotal, 0) * 100) / 100;
      const subtotal =
        Number(fees.subtotal || 0) || lines.reduce((acc, l) => acc + l.lineTotal, 0);
      const transport = Number(fees.transport ?? fees.transportFee ?? 0);
      const hardware = hardwareAmounts(draftData);
      const hardwareSum = hardware.reduce((sum, n) => sum + n, 0);
      const discount = Number(fees.discount ?? fees.discountAmount ?? 0);
      const advance = Number(fees.advance ?? fees.totalPaid ?? 0);
      const grandTotal = Number(fees.grandTotal ?? rentalBillTotal(subtotal + draftItems, { transport, discount }, hardwareSum));
      const balanceDue = Number(fees.balanceDue ?? Math.max(0, grandTotal - advance));
      const draftKind: "rental" | "sale" | "mixed" = draftSold.length === 0 ? "rental" : lines.length === 0 ? "sale" : "mixed";
      const draftSoldTotals =
        draftKind === "rental"
          ? null
          : {
              kind: draftKind,
              rent: subtotal,
              items: draftItems,
              transport,
              discount,
              returned: 0,
              hardware: hardwareSum,
              lateFees: 0,
              total: grandTotal,
              paid: advance,
              tendered: advance,
              balance: balanceDue,
              changeDue: 0,
              payments: advance > 0 ? [{ amount: advance, method: t.methodCashWallet, refund: false }] : [],
            };

      return {
        docType: "ESTIMATE" as const,
        docTitle: t.estimateTitle,
        docSubtitle: t.estimateSubtitle,
        docNumber:
          draftData?.draftId ||
          (draftData as any)?.doc_number ||
          `EST-${Math.floor(100000 + Math.random() * 900000)}`,
        issuedDate: new Date().toISOString(),
        customer: {
          name:
            cust.customer_type === "Business" && cust.company_name
              ? cust.company_name
              : cust.company_name ||
                `${cust.first_name || ""} ${cust.last_name || ""}`.trim() ||
                t.walkInCustomer,
          nic: cust.nic_number || t.notOnFile,
          phone: cust.phone_number || "N/A",
          address: cust.address_line1 || cust.city || "",
          depositBalance: Number(cust.deposit_balance || 0),
        },
        beneficiary: benef
          ? {
              name:
                benef.company_name ||
                `${benef.first_name || ""} ${benef.last_name || ""}`.trim(),
              phone: benef.phone_number || "",
            }
          : null,
        lines,
        totalUnits: lines.reduce((acc, l) => acc + l.qty, 0),
        subtotal,
        transport,
        discount,
        lateFees: 0,
        grandTotal,
        payments:
          advance > 0
            ? [
                {
                  label: t.advanceDeposit,
                  amount: advance,
                  method: t.methodCashWallet,
                  // An estimate's advance is not paid yet: no payment time on the slip.
                },
              ]
            : [],
        totalPaid: advance,
        balanceDue,
        vaultStatus: t.vaultPending,
        idHeld: false,
        heldDoc: null as ReturnType<typeof resolveHeldDocument>["type"],
        statusDisplay: t.statusDraft,
        kind: draftKind,
        sold: draftSold,
        soldTotals: draftSoldTotals,
        hardware,
        issuedBy: null as string | null,
        changeDue: 0,
      };
    }

    // Official backend invoice OR point-in-time bill_snapshot
    const cust = invoice.Customer || invoice.customer || {};
    const benef = invoice.OnBehalfOfCustomer || invoice.onBehalfOfCustomer;
    const invLines = invoice.InvoiceLines || invoice.items || [];
    const rawPayments = invoice.Payments || invoice.payments || [];
    const isCompleted =
      (invoice.status || "").toLowerCase() === "completed" ||
      invoice.status === "Returned";

    const rentalLines = invLines.map((line: any, idx: number) => {
      // A machine kept past its due date (or one with no due date) is billed for the days it was really
      // out, so the bill shows the actual return day instead of the original due day.
      const backDate = line.returned_date || line.actual_return_date || null;
      // A line with no due date has none to show: its stored date is only the out date.
      const due = dueDateOf(line);
      const keptLonger = !!backDate && (!due || String(backDate).slice(0, 10) > due);
      const basePrice = Number(line.locked_base_price ?? line.base_price ?? 0);
      const extraRate = Number(line.locked_extra_daily_rate ?? line.extra_daily_rate ?? basePrice);
      const minDays = Number(line.locked_minimum_days ?? line.minimum_rental_period ?? 1);
      // Days are counted by elapsed time (29 hours = 2 days), so the amount can cover more days than the
      // two dates show. Read the billed days back from the amount so the bill never contradicts itself.
      const valueSoFar = Number(line.line_total_amount ?? line.line_total ?? 0) + (Number(line.accrued_charge) || 0);
      const perUnit = valueSoFar / Math.max(1, Number(line.borrow_quantity ?? line.quantity ?? 1));
      const paidDays = extraRate > 0 && perUnit > basePrice ? minDays + Math.round((perUnit - basePrice) / extraRate) : 0;
      const agreed = periodCharge({ base: basePrice, minDays, rate: extraRate, days: calculateDays(line.borrow_date, due || line.borrow_date), qty: 1 });
      const backEarly = !!backDate && !!due && String(backDate).slice(0, 10) < due && line.line_status === "Returned" && perUnit < agreed - 0.005;
      const datedDays = calculateDays(line.borrow_date, keptLonger || backEarly ? backDate : due || line.borrow_date);
      const days = Math.max(datedDays, paidDays, Number(line.days_out) || 0);
      const endDate = keptLonger || backEarly || (paidDays > datedDays && backDate) ? backDate : due;
      const isDaily = minDays <= 1 && basePrice === extraRate;

      const pricingText = isDaily
        ? t.priceDaily(days, fmtMoney(basePrice, currencyCode))
          : t.priceTiered(fmtMoney(basePrice, currencyCode), minDays, fmtMoney(extraRate, currencyCode));

      return {
        id: line.line_id || `line-${idx}`,
        name:
          line.Equipment?.equipment_name ||
          line.equipment_name ||
          t.equipmentNumber(line.equipment_id),
        code: line.Equipment?.serial_number || line.serial_number || "",
        qty: Number(line.borrow_quantity ?? line.quantity ?? 1),
        start: line.borrow_date,
        end: endDate,
        days,
        lineTotal: valueSoFar,
        pricingText,
        basePrice,
        minDays,
        extraRate,
        status: line.line_status || "Active",
        backQty: cameBackCount(line, isCompleted),
        returnedDate: line.returned_date || line.actual_return_date || null,
        isSale: false,
      };
    });

    const soldLines = normalizeSaleLines(invoice).map((l, idx) => ({
      id: `sale-${l.sale_line_id || idx}`,
      name: l.description,
      code: "",
      qty: l.qty,
      start: "",
      end: "",
      days: 0,
      lineTotal: l.line_total,
      pricingText: `${l.qty} ${l.unit_label} × ${fmtMoney(l.unit_price, currencyCode)}`,
      status: l.status || "sold",
      backQty: 0,
      returnedDate: null,
      isSale: true,
    }));

    // A bill with goods lists the machines in its rental section and the goods in their own section.
    const kind = billKindOf(invoice);
    const sold = soldLinesOf(invoice);
    const soldTotals = kind === "rental" ? null : soldBillTotals(invoice);
    const lines = kind === "rental" ? [...rentalLines, ...soldLines] : rentalLines;

    const computedLinesSubtotal = lines.reduce((acc: number, l: any) => acc + l.lineTotal, 0);
    const rawSub = Number(invoice.sub_total ?? invoice.fees?.subtotal ?? 0);
    const rawSale = Number(invoice.sale_total ?? 0);
    const isSaleOnlyBill = invoice.bill_kind === "sale" || (invLines.length === 0 && soldLines.length > 0);
    // A mixed bill's sub_total already holds the rent and the goods (before the bill discount).
    const isMixedBill = invoice.bill_kind === "mixed";
    const subtotal =
      (isMixedBill ? rawSub : isSaleOnlyBill ? rawSale || rawSub : rawSale > 0 ? rawSub + rawSale : rawSub) ||
      computedLinesSubtotal;
    const transport = Number(
      invoice.transport_fee ?? invoice.fees?.transportFee ?? invoice.fees?.transport ?? 0
    );
    const discount = Number(
      invoice.discount_amount ?? invoice.fees?.discountAmount ?? invoice.fees?.discount ?? 0
    );
    const hardware = hardwareAmounts(invoice);
    const hardwareSum = hardware.reduce((sum, n) => sum + n, 0);
    const grandTotal =
      Number(invoice.total_amount ?? invoice.fees?.grandTotal ?? 0) ||
      rentalBillTotal(subtotal, { transport, discount }, hardwareSum);
    const lateFees = soldTotals ? soldTotals.lateFees : Math.max(0, Math.round((grandTotal - hardwareSum - (subtotal + transport - discount)) * 100) / 100);

    const paidFromPayments = rawPayments.reduce(
      (sum: number, p: any) => sum + Number(p.payment_amount ?? p.amount ?? 0),
      0
    );
    const totalPaid =
      rawPayments.length > 0
        ? paidFromPayments
        : Number(invoice.fees?.totalPaid ?? invoice.total_paid ?? 0);
    const balanceDue =
      invoice.fees?.balanceDue !== undefined
        ? Number(invoice.fees.balanceDue)
        : Math.max(0, grandTotal - totalPaid);

    const formatPaymentMethod = (m: string) => {
      if (!m) return t.methodCash;
      if (m.toLowerCase().includes("cash")) return t.methodCash;
      if (m.toLowerCase().includes("bank") || m.toLowerCase().includes("transfer"))
        return t.methodBank;
      if (m.toLowerCase().includes("card")) return t.methodCard;
      return m;
    };

    const paymentItems =
      rawPayments.length > 0
        ? rawPayments.map((p: any, idx: number) => ({
            label: idx === 0 ? t.initialAdvance : `${t.payment} ${idx + 1}`,
            amount: Math.abs(Number(p.payment_amount ?? p.amount ?? 0)),
            // Money given back to the customer is kept as a minus.
            refund: Number(p.payment_amount ?? p.amount ?? 0) < 0,
            method: formatPaymentMethod(p.method),
            date: p.payment_date || p.createdAt,
          }))
        : totalPaid > 0
        ? [
            {
              label: t.initialAdvance,
              amount: totalPaid,
              method: formatPaymentMethod("Cash"),
              date: invoice.issued_date || invoice.createdAt || new Date().toISOString(),
            },
          ]
        : [];

    const docNumber =
      invoice.doc_number ||
      (invoice.invoice_id ? `INV-${invoice.invoice_id}` : "POS Receipt");

    return {
      docType: isCompleted ? ("COMPLETED" as const) : ("DISPATCH" as const),
      docTitle: kind === "sale" ? t.sSaleBillClassic : isCompleted ? t.completedTitle : t.dispatchTitle,
      docSubtitle: kind === "sale" ? "" : isCompleted ? t.completedSubtitle : t.dispatchSubtitle,
      docNumber,
      issuedDate: invoice.issued_date || invoice.createdAt || new Date().toISOString(),
      customer: {
        name:
          cust.customer_type === "Business" && cust.company_name
            ? cust.company_name
            : cust.company_name ||
              `${cust.first_name || ""} ${cust.last_name || ""}`.trim() ||
              t.walkInCustomer,
        nic: cust.nic_number || t.notOnFile,
        phone: cust.phone_number || "N/A",
        address: cust.address_line1 || cust.city || "",
        depositBalance: Number(cust.deposit_balance || 0),
      },
      beneficiary: benef
        ? {
            name:
              benef.company_name ||
              `${benef.first_name || ""} ${benef.last_name || ""}`.trim(),
            phone: benef.phone_number || "",
          }
        : null,
      lines,
      totalUnits: lines.reduce((acc: number, l: any) => acc + l.qty, 0),
      subtotal,
      transport,
      discount,
      lateFees,
      grandTotal,
      payments: paymentItems,
      totalPaid,
      balanceDue,
      vaultStatus:
        invoice.bill_kind === "sale"
          ? t.vaultReleased
          : invoice.id_card_status || cust.is_id_retained_currently
            ? t.vaultHeld
            : t.vaultReleased,
      idHeld: invoice.bill_kind === "sale" ? false : Boolean(invoice.id_card_status || cust.is_id_retained_currently),
      heldDoc: resolveHeldDocument(invoice).type,
      statusDisplay: isCompleted ? t.statusCompleted : t.statusActive,
      kind,
      sold,
      soldTotals,
      hardware,
      issuedBy: (invoice.issued_by?.name || invoice.issued_by_name || null) as string | null,
      changeDue: soldTotals?.changeDue ?? 0,
    };
  }, [invoice, isDraft, draftData, currencyCode, activeLang, t]);

  // Styling metrics based on paperWidth & density
  const is58mm = paperWidth === "58mm";
  const isA4 = paperWidth === "a4";
  const isCompact = density === "compact";
  const fontSizeBase = is58mm ? "10px" : isA4 ? "12px" : isCompact ? "10.5px" : "11px";
  const fontSizeHeader = is58mm ? "14px" : "16px";
  const fontSizeTotal = is58mm ? "13px" : "15px";
  const lineHeight = "1.25";

  // Clean sans-serif and Sinhala font stack
  // The bundled Sinhala face is limited to Sinhala code points, so listing it first leaves
  // English on the system fonts that already print well.
  const activeFont = `'${RECEIPT_SINHALA_FAMILY}', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans Sinhala', sans-serif`;
  // Sinhala strokes are finer than Latin ones and fade on thermal paper: print it a step
  // heavier with a hairline outline so it matches the English weight.
  const isSi = activeLang === "si";
  const inkStyle: React.CSSProperties = isSi ? { WebkitTextStroke: "0.25px #000000" } : {};

  // Container styling
  const containerStyle: React.CSSProperties = isPreview
    ? {
        width: is58mm ? "48mm" : isA4 ? "190mm" : "72mm",
        maxWidth: is58mm ? "48mm" : isA4 ? "190mm" : "72mm",
        margin: "0 auto",
        padding: "2mm 2mm 6mm 2mm",
        backgroundColor: "#ffffff",
        color: "#000000",
        fontFamily: activeFont,
        fontWeight: isSi ? 600 : 500,
        fontSize: fontSizeBase,
        lineHeight,
        ...inkStyle,
        boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
        border: "1px solid #cbd5e1",
        borderRadius: "4px",
      }
    : {
        display: "none", // Keeps it hidden on dashboard; iframe clones innerHTML directly
        fontFamily: activeFont,
        fontWeight: isSi ? 600 : 500,
        color: "#000000",
        backgroundColor: "#ffffff",
        fontSize: fontSizeBase,
        lineHeight,
        ...inkStyle,
      };

  const signatures = {
    customer: capturedCustomer ? { src: resolveImageUrl(capturedCustomer.image_url) || "", name: capturedCustomer.signatory_name } : null,
    operator: capturedOperator ? { src: resolveImageUrl(capturedOperator.image_url) || "", name: capturedOperator.signatory_name } : null,
  };

  const company = { name: companyName, address: companyAddress, contactLine };
  const partsCtx = { t, fmt: (n: number) => fmtMoney(n, currencyCode), is58mm, isSi };

  // The slip of one return of sold items.
  if (returnSlip) {
    const slipDocNumber = invoice?.doc_number || (invoice?.invoice_id ? `INV-${invoice.invoice_id}` : "");
    return (
      <Box id={id} sx={containerStyle}>
        <ReturnSlipBody
          c={partsCtx}
          company={company}
          docNumber={slipDocNumber}
          dateTime={shortDateTime(returnSlip.returned_at)}
          ret={returnSlip}
          footer={retail.returnSlipFooter}
          a4={isA4}
        />
      </Box>
    );
  }

  // A bill with only goods prints the short retail receipt (unless the shop turned it off).
  if (!isDraft && normalized.kind === "sale" && normalized.soldTotals && retail.shortSaleReceipt) {
    return (
      <Box id={id} sx={containerStyle}>
        <ShortSaleReceiptBody
          c={partsCtx}
          company={company}
          docNumber={normalized.docNumber}
          dateTime={shortDateTime(normalized.issuedDate)}
          cashier={retail.showCashier ? normalized.issuedBy || operatorName : null}
          lines={normalized.sold}
          totals={normalized.soldTotals}
          footer={retail.saleFooter}
          barcode={
            showBarcode ? (
              <div className="avoid-break" style={{ marginTop: "4px", breakInside: "avoid" }}>
                <Code39Barcode value={normalized.docNumber} height={is58mm ? 24 : 28} narrowWidth={is58mm ? 1.1 : 1.3} wideWidth={is58mm ? 2.6 : 3.2} />
              </div>
            ) : null
          }
        />
      </Box>
    );
  }

  const soldHeading = isDraft ? t.sItemsDraft : t.sItemsSold;
  const showSoldList = normalized.kind === "sale" || retail.showItemsSoldOnRentalReceipt;

  if (activeDesign === "clear") {
    const size = is58mm ? "9.5px" : "11.5px";
    return (
      <Box id={id} sx={containerStyle}>
        <ClearReceiptBody
          bill={normalized}
          lng={activeLang}
          company={{ name: companyName, address: companyAddress, phone: companyPhone, email: companyEmail }}
          currency={currencyCode}
          missing={["N/A", t.notOnFile]}
          narrow={is58mm}
          wide={isA4}
          compact={isCompact}
          showSoldList={showSoldList}
          showTerms={showTerms}
          showIdStatus={printIdStatus}
          customNotes={customNotes}
          extraRule={resolvedCallRecordingLine}
          signatures={
            <div className="avoid-break" style={{ display: "flex", alignItems: "flex-end", gap: "14px", marginTop: "8px", fontSize: size, breakInside: "avoid" }}>
              <SignatureSlot src={signatures.customer?.src} label={i18n.t("receipt.clear.customerSign", { lng: activeLang })} name={signatures.customer?.name || normalized.customer.name} align="left" nameSize={size} />
              <SignatureSlot src={signatures.operator?.src} label={i18n.t("receipt.clear.shopSign", { lng: activeLang })} name={signatures.operator?.name || operatorName} align="left" nameSize={size} />
            </div>
          }
          barcode={
            showBarcode ? (
              <div className="avoid-break" style={{ marginTop: "6px", breakInside: "avoid" }}>
                <Code39Barcode value={normalized.docNumber} height={is58mm ? 24 : 28} narrowWidth={is58mm ? 1.1 : 1.3} wideWidth={is58mm ? 2.6 : 3.2} />
              </div>
            ) : null
          }
        />
      </Box>
    );
  }

  if (activeDesign === "minimal") {
    return (
      <Box id={id} sx={containerStyle}>
        <MinimalReceiptBody
          soldHeading={soldHeading}
          showSoldList={showSoldList}
          partsCtx={partsCtx}
          lng={activeLang}
          t={t}
          normalized={normalized}
          company={{ name: companyName, address: companyAddress, contactLine }}
          currency={currencyCode}
          operatorName={operatorName}
          signatures={signatures}
          is58mm={is58mm}
          isSi={isSi}
          showTerms={showTerms}
          showBarcode={showBarcode}
          showIdStatus={printIdStatus}
          customNotes={customNotes}
          callRecordingTermsLine={resolvedCallRecordingLine}
        />
      </Box>
    );
  }

  return (
    <Box id={id} sx={containerStyle}>
      {/* ── 1. STORE HEADER ─────────────────────────────────────────────────── */}
      <div style={{ textAlign: "center", marginBottom: "3px", marginTop: "0" }}>
        <div
          style={{
            fontWeight: 800,
            fontSize: fontSizeHeader,
            textTransform: "uppercase",
            letterSpacing: "0.5px",
            color: "#000000",
            lineHeight: 1.15,
          }}
        >
          {companyName}
        </div>
        <div style={{ fontSize: is58mm ? "9px" : "10px", marginTop: "1px", color: "#000000", fontWeight: 600 }}>
          {t.category}
        </div>
        {companyAddress && (
          <div style={{ fontSize: is58mm ? "8.5px" : "9.5px", marginTop: "1px", color: "#000000", fontWeight: 500 }}>
            {companyAddress}
          </div>
        )}
        {contactLine && (
          <div style={{ fontSize: is58mm ? "8.5px" : "9.5px", color: "#000000", fontWeight: 500 }}>
            {contactLine}
          </div>
        )}
      </div>

      <hr style={{ border: "none", borderTop: "1px dashed #000000", margin: "2.5px 0" }} />

      {/* ── 2. DOCUMENT TYPE BANNER & METADATA ───────────────────────────────── */}
      <div style={{ textAlign: "center", margin: "2.5px 0" }}>
        <div style={{ fontWeight: 800, fontSize: is58mm ? "10px" : "11.5px", color: "#000000" }}>
          {normalized.docTitle}
        </div>
        {normalized.docSubtitle && (
          <div style={{ fontSize: is58mm ? "8px" : "9px", color: "#000000", fontWeight: 500 }}>
            {normalized.docSubtitle}
          </div>
        )}
      </div>

      <div style={{ fontSize: fontSizeBase, margin: "3px 0", fontWeight: 500 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ fontWeight: 600 }}>{t.docNumber}</span>
          <span style={{ fontWeight: 700 }}>{normalized.docNumber}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>{t.dateTime}</span>
          <span>{fmtDateTime(normalized.issuedDate)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>{t.operator}</span>
          <span>{operatorName}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>{t.status}</span>
          <span style={{ fontWeight: 700 }}>{normalized.statusDisplay.toUpperCase()}</span>
        </div>
      </div>

      <hr style={{ border: "none", borderTop: "1px dashed #000000", margin: "2.5px 0" }} />

      {/* ── 3. CLIENT & VERIFICATION DETAILS ─────────────────────────────────── */}
      <div style={{ fontSize: fontSizeBase, margin: "3px 0", fontWeight: 500 }}>
        <div style={{ fontWeight: 700, marginBottom: "1px" }}>
          {t.client} {normalized.customer.name.toUpperCase()}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>{t.nicReg}</span>
          <span style={{ fontWeight: 600 }}>{normalized.customer.nic}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>{t.phone}</span>
          <span>{normalized.customer.phone}</span>
        </div>
        {normalized.customer.address && (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>{t.address}</span>
            <span style={{ textAlign: "right", maxWidth: "60%" }}>
              {normalized.customer.address}
            </span>
          </div>
        )}
        {normalized.beneficiary && (
          <div
            style={{
              marginTop: "2px",
              paddingTop: "2px",
              borderTop: "1px dotted #000000",
              fontSize: is58mm ? "8.5px" : "9.5px",
            }}
          >
            <span style={{ fontWeight: 600 }}>{t.onBehalfOf} </span>
            {normalized.beneficiary.name} ({normalized.beneficiary.phone})
          </div>
        )}
        {printIdStatus && normalized.kind !== "sale" && (
          <div
            style={{
              marginTop: "2px",
              fontSize: is58mm ? "9px" : "10px",
              fontWeight: 600,
            }}
          >
            {t.vaultCollateral} [{normalized.vaultStatus}]
          </div>
        )}
      </div>

      {/* Double divider before equipment table */}
      <div
        style={{
          borderTop: "1.5px solid #000000",
          borderBottom: "1px solid #000000",
          height: "2px",
          margin: "3px 0",
        }}
      />

      {/* ── 4. ITEMIZED EQUIPMENT TABLE (OPTIMIZED FOR LONG INVOICES) ────────── */}
      <div style={{ margin: "2px 0" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontWeight: 700,
            fontSize: is58mm ? "9px" : "10px",
            marginBottom: "2px",
          }}
        >
          <span>{t.itemCol}</span>
          <span style={{ textAlign: "right" }}>{t.qtyTotalCol}</span>
        </div>

        <hr style={{ border: "none", borderTop: "1px dashed #000000", margin: "2px 0" }} />

        {normalized.lines.length === 0 ? (
          normalized.kind === "rental" && (
            <div style={{ textAlign: "center", padding: "4px 0", fontWeight: 500 }}>
              {t.noItems}
            </div>
          )
        ) : (
          normalized.lines.map((line: any, idx: number) => (
            <div
              key={line.id}
              className="avoid-break"
              style={{
                marginBottom: isCompact ? "2.5px" : "4px",
                pageBreakInside: "avoid",
                breakInside: "avoid",
              }}
            >
              {/* Row 1: Item Number & Name + Line Total */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                }}
              >
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: fontSizeBase,
                    textTransform: "uppercase",
                    paddingRight: "4px",
                    flex: 1,
                  }}
                >
                  {String(idx + 1).padStart(2, "0")}. {line.name}
                </div>
                <div
                  style={{
                    fontWeight: 700,
                    fontSize: fontSizeBase,
                    textAlign: "right",
                    whiteSpace: "nowrap",
                  }}
                >
                  {fmtMoney(line.lineTotal, currencyCode)}
                </div>
              </div>

              {/* Row 2: Rental duration & Qty (skipped on sale lines) */}
              {!line.isSale && (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: is58mm ? "8.5px" : "9.5px",
                    color: "#000000",
                    fontWeight: 500,
                    paddingLeft: "8px",
                    marginTop: "0.5px",
                  }}
                >
                  <span>
                    {fmtDate(line.start)} → {line.end ? fmtDate(line.end) : t.openEnded} ({line.days}{t.daysSuffix})
                  </span>
                  <span style={{ fontWeight: 600 }}>{t.qty}: {line.qty}</span>
                </div>
              )}

              {/* Row 3: Pricing math details */}
              <div
                style={{
                  fontSize: is58mm ? "8px" : "9px",
                  color: "#000000",
                  fontWeight: 500,
                  paddingLeft: "8px",
                }}
              >
                {line.isSale ? line.pricingText : `${t.rate}: ${line.pricingText}`}
              </div>

              {/* Line Status Badge (if Returned) */}
              {line.returnedDate && (
                <div
                  style={{
                    fontSize: "8.5px",
                    fontWeight: 600,
                    paddingLeft: "8px",
                  }}
                >
                  [{t.returnedOn} {fmtDate(line.returnedDate)}{partBack(line)}]
                </div>
              )}

              {idx < normalized.lines.length - 1 && (
                <hr
                  style={{
                    border: "none",
                    borderTop: "1px dotted #000000",
                    margin: "2px 0 2px 8px",
                  }}
                />
              )}
            </div>
          ))
        )}
      </div>

      {normalized.kind !== "rental" && showSoldList && normalized.sold.length > 0 && (
        <div style={{ margin: "4px 0" }}>
          <SoldItemsBlock lines={normalized.sold} c={partsCtx} heading={soldHeading} />
        </div>
      )}

      {normalized.hardware.length > 0 && (
        <div style={{ fontSize: fontSizeBase }}>
          <HardwareReceiptBlock amounts={normalized.hardware} lng={activeLang} fmt={partsCtx.fmt} />
        </div>
      )}

      {/* Equipment Metrics Count */}
      {normalized.lines.length > 0 && (
      <div
        style={{
          borderTop: "1px dashed #000000",
          borderBottom: "1px dashed #000000",
          padding: "2px 0",
          display: "flex",
          justifyContent: "space-between",
          fontSize: is58mm ? "8.5px" : "9.5px",
          fontWeight: 600,
          margin: "2.5px 0",
        }}
      >
        <span>{t.totalLineItems} {normalized.lines.length}</span>
        <span style={{ fontWeight: 700 }}>
          {t.totalMachines} {normalized.totalUnits}
        </span>
      </div>
      )}

      {/* ── 5. FINANCIAL BREAKDOWN ───────────────────────────────────────────── */}
      {normalized.soldTotals ? (
        <div style={{ margin: "3px 0", fontSize: fontSizeBase, fontWeight: 500 }}>
          <SoldTotalsBlock totals={normalized.soldTotals} c={partsCtx} />
        </div>
      ) : (
      <div style={{ margin: "3px 0", fontSize: fontSizeBase, fontWeight: 500 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>{t.subtotal}</span>
          <span style={{ fontWeight: 600 }}>{fmtMoney(normalized.subtotal, currencyCode)}</span>
        </div>

        {normalized.transport > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>{t.transport}</span>
            <span style={{ fontWeight: 600 }}>+{fmtMoney(normalized.transport, currencyCode)}</span>
          </div>
        )}

        {normalized.discount > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>{t.discount}</span>
            <span style={{ fontWeight: 600 }}>-{fmtMoney(normalized.discount, currencyCode)}</span>
          </div>
        )}

        {normalized.lateFees > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>{t.lateFees}</span>
            <span style={{ fontWeight: 600 }}>+{fmtMoney(normalized.lateFees, currencyCode)}</span>
          </div>
        )}

        {normalized.hardware.length > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <span>{t.hardware}</span>
            <span style={{ fontWeight: 600 }}>+{fmtMoney(normalized.hardware.reduce((sum, n) => sum + n, 0), currencyCode)}</span>
          </div>
        )}

        {/* Double solid border around GRAND TOTAL */}
        <div
          style={{
            borderTop: "1.5px solid #000000",
            borderBottom: "1.5px solid #000000",
            padding: "2.5px 0",
            margin: "3px 0",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontWeight: 700, fontSize: fontSizeTotal }}>
            {t.netTotal}
          </span>
          <span style={{ fontWeight: 800, fontSize: fontSizeTotal }}>
            {fmtMoney(normalized.grandTotal, currencyCode)}
          </span>
        </div>

        {/* Itemized Payments */}
        {normalized.payments.length > 0 && (
          <div style={{ margin: "2.5px 0" }}>
            {normalized.payments.map((p: any, pIdx: number) => (
              <div
                key={pIdx}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: is58mm ? "8.5px" : "9.5px",
                  fontWeight: 500,
                }}
              >
                <span>
                  {p.label} ({p.method}){p.date && fmtPaymentWhen(p.date) ? ` ${fmtPaymentWhen(p.date)}` : ""}:
                </span>
                <span style={{ fontWeight: 600, whiteSpace: "nowrap" }}>{p.refund ? "+" : "-"}{fmtMoney(p.amount, currencyCode)}</span>
              </div>
            ))}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontWeight: 700,
                marginTop: "1.5px",
              }}
            >
              <span>{t.totalPaid}</span>
              <span>{fmtMoney(normalized.totalPaid, currencyCode)}</span>
            </div>
          </div>
        )}

        {/* Double Border around BALANCE DUE */}
        <div
          style={{
            borderTop: "1px dashed #000000",
            borderBottom: "1.5px solid #000000",
            padding: "2.5px 0",
            marginTop: "2.5px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontWeight: 700, fontSize: fontSizeTotal }}>
            {t.balanceDue}
          </span>
          <span
            style={{
              fontWeight: 800,
              fontSize: fontSizeTotal,
            }}
          >
            {normalized.balanceDue === 0 ? t.paidInFull : fmtMoney(normalized.balanceDue, currencyCode)}
          </span>
        </div>
      </div>
      )}

      {/* ── 6. CUSTOM NOTES (IF SPECIFIED) ──────────────────────────────────── */}
      {customNotes && (
        <div
          style={{
            border: "1px dotted #000000",
            padding: "2.5px",
            margin: "3px 0",
            fontSize: is58mm ? "8.5px" : "9.5px",
            fontWeight: 500,
          }}
        >
          <div style={{ fontWeight: 700 }}>{t.remarks}</div>
          <div>{customNotes}</div>
        </div>
      )}

      {/* ── 7. RENTAL CONDITIONS (COMPACT & LEGALLY ESSENTIAL) ───────────────── */}
      {showTerms && normalized.kind !== "sale" && (
        <div
          className="avoid-break"
          style={{
            margin: "4px 0",
            fontSize: is58mm ? "8px" : "8.5px",
            lineHeight: "1.25",
            fontWeight: 500,
            pageBreakInside: "avoid",
            breakInside: "avoid",
          }}
        >
          <div style={{ fontWeight: 700, textAlign: "center", marginBottom: "1.5px" }}>
            {t.termsTitle}
          </div>
          <div style={{ margin: "0.5px 0" }}>{t.term1}</div>
          <div style={{ margin: "0.5px 0" }}>{t.term2}</div>
          <div style={{ margin: "0.5px 0" }}>{t.term3}</div>
          <div style={{ margin: "0.5px 0" }}>{t.term4}</div>
          {resolvedCallRecordingLine && (
            <div style={{ margin: "0.5px 0" }}>{resolvedCallRecordingLine}</div>
          )}
        </div>
      )}

      {/* ── 8. DUAL SIGNATURE BLOCK ─────────────────────────────────────────── */}
      {normalized.kind !== "sale" && <div
        className="avoid-break"
        style={{
          marginTop: "8px",
          marginBottom: "4px",
          fontSize: is58mm ? "8.5px" : "9.5px",
          pageBreakInside: "avoid",
          breakInside: "avoid",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-end", gap: "10px" }}>
          <SignatureSlot
            src={resolveImageUrl(capturedCustomer?.image_url)}
            label={t.custSign}
            name={capturedCustomer?.signatory_name || normalized.customer.name}
            align="left"
          />
          <SignatureSlot
            src={resolveImageUrl(capturedOperator?.image_url)}
            label={t.authSign}
            name={capturedOperator?.signatory_name || operatorName}
            align="right"
          />
        </div>
      </div>}

      {/* ── 9. VECTOR BARCODE & FOOTER ───────────────────────────────────────── */}
      {showBarcode && (
        <div className="avoid-break" style={{ pageBreakInside: "avoid", breakInside: "avoid" }}>
          <Code39Barcode
            value={normalized.docNumber}
            height={is58mm ? 26 : 30}
            narrowWidth={is58mm ? 1.1 : 1.3}
            wideWidth={is58mm ? 2.6 : 3.2}
          />
        </div>
      )}

      <div
        style={{
          textAlign: "center",
          marginTop: "2.5px",
          fontSize: is58mm ? "8.5px" : "9.5px",
          fontWeight: 600,
          color: "#000000",
        }}
      >
        <div>{t.thankYou(companyName)}</div>
        <div style={{ fontSize: "8px", marginTop: "1px", fontWeight: 500 }}>
          {t.poweredBy}
        </div>
      </div>

      {/* Minimal 2mm cutter gap so footer is never clipped */}
      <div style={{ height: "2mm", width: "100%" }} />
    </Box>
  );
};

// ─── Minimal bill ────────────────────────────────────────────────────────────
// Same facts as the classic bill (shop, bill no. and time, customer, every
// machine with its dates, rate and amount, charges, payments, balance, terms,
// signatures) with less ink: no boxes, no banners, one rule between sections.
const shortDate = (value: string | null | undefined) => {
  if (!value) return "—";
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : new Date(value);
  if (isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
};

const shortDateTime = (value: string | null | undefined) => {
  const d = value ? new Date(value) : new Date();
  if (isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true });
};

interface MinimalLine {
  id: string | number;
  name: string;
  code?: string;
  qty: number;
  start?: string;
  end?: string;
  days: number;
  lineTotal: number;
  pricingText: string;
  backQty?: number;
  returnedDate?: string | null;
  isSale?: boolean;
}

interface MinimalReceiptBodyProps {
  lng: ReceiptLanguage;
  t: ReceiptLabels;
  normalized: {
    docType: "ESTIMATE" | "DISPATCH" | "COMPLETED";
    docNumber: string;
    issuedDate: string;
    customer: { name: string; nic: string; phone: string; address?: string };
    beneficiary: { name: string; phone: string } | null;
    lines: MinimalLine[];
    subtotal: number;
    transport: number;
    discount: number;
    lateFees: number;
    grandTotal: number;
    payments: { label: string; amount: number; method: string; date?: string; refund?: boolean }[];
    totalPaid: number;
    balanceDue: number;
    idHeld: boolean;
    kind: "rental" | "sale" | "mixed";
    sold: SoldReceiptLine[];
    soldTotals: import("@/features/retail/receipts/receiptModel").SoldBillTotals | null;
    hardware: number[];
  };
  soldHeading: string;
  showSoldList: boolean;
  partsCtx: import("@/features/retail/receipts/SaleReceiptParts").PartsCtx;
  company: { name: string; address: string; contactLine: string };
  currency: string;
  operatorName: string;
  signatures: {
    customer: { src: string; name?: string | null } | null;
    operator: { src: string; name?: string | null } | null;
  };
  is58mm: boolean;
  isSi: boolean;
  showTerms: boolean;
  showBarcode: boolean;
  showIdStatus: boolean;
  customNotes?: string;
  callRecordingTermsLine?: string | null;
}

function MinimalReceiptBody({
  lng,
  soldHeading,
  showSoldList,
  partsCtx,
  t,
  normalized: n,
  company,
  currency,
  operatorName,
  signatures,
  is58mm,
  isSi,
  showTerms,
  showBarcode,
  showIdStatus,
  customNotes,
  callRecordingTermsLine,
}: MinimalReceiptBodyProps) {
  const small = is58mm ? "8.5px" : "9.5px";
  const big = is58mm ? "13px" : "15px";
  const bold = isSi ? 800 : 700;
  const rule = <div style={{ borderTop: "1px solid #000000", margin: "4px 0" }} />;
  const row = (label: string, value: string, opts: { strong?: boolean; size?: string } = {}) => (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: "6px",
        fontWeight: opts.strong ? bold : undefined,
        fontSize: opts.size,
      }}
    >
      <span>{label}</span>
      <span style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{value}</span>
    </div>
  );
  const title =
    n.docType === "ESTIMATE" ? t.mBillEstimate : n.kind === "sale" ? t.sSaleBill : n.docType === "COMPLETED" ? t.mBillCompleted : t.mBillDispatch;
  const hasSold = n.kind !== "rental";
  const saleOnly = n.kind === "sale";
  const hasExtras = n.transport > 0 || n.discount > 0 || n.lateFees > 0 || n.hardware.length > 0;
  const nicKnown = n.customer.nic && n.customer.nic !== t.notOnFile;
  const phoneKnown = n.customer.phone && n.customer.phone !== "N/A";

  return (
    <>
      {/* Shop */}
      <div style={{ textAlign: "center" }}>
        <div style={{ fontWeight: 800, fontSize: is58mm ? "14px" : "16px", lineHeight: 1.15, textTransform: "uppercase" }}>
          {company.name}
        </div>
        <div style={{ fontSize: small }}>{t.category}</div>
        {company.address && <div style={{ fontSize: small }}>{company.address}</div>}
        {company.contactLine && (
          <div style={{ fontSize: small, fontVariantNumeric: "tabular-nums" }}>{company.contactLine}</div>
        )}
      </div>

      {rule}

      {/* Bill no. + time */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "6px" }}>
        <span style={{ fontWeight: bold }}>{title}</span>
        <span style={{ fontWeight: bold, fontVariantNumeric: "tabular-nums" }}>{n.docNumber}</span>
      </div>
      <div style={{ fontSize: small, fontVariantNumeric: "tabular-nums" }}>{shortDateTime(n.issuedDate)}</div>

      {rule}

      {/* Customer */}
      <div style={{ fontWeight: bold }}>{n.customer.name}</div>
      {(nicKnown || phoneKnown) && (
        <div style={{ fontSize: small, fontVariantNumeric: "tabular-nums" }}>
          {[nicKnown && `${t.nicReg} ${n.customer.nic}`, phoneKnown && n.customer.phone].filter(Boolean).join("  ·  ")}
        </div>
      )}
      {n.customer.address && <div style={{ fontSize: small }}>{n.customer.address}</div>}
      {n.beneficiary && (
        <div style={{ fontSize: small }}>
          {t.onBehalfOf} {n.beneficiary.name}
          {n.beneficiary.phone ? ` (${n.beneficiary.phone})` : ""}
        </div>
      )}
      {showIdStatus && !saleOnly && <div style={{ fontSize: small }}>{n.idHeld ? t.mIdHeld : t.mIdNotHeld}</div>}

      {rule}

      {/* Machines */}
      {n.lines.length === 0 ? (
        !hasSold && <div style={{ textAlign: "center", fontSize: small }}>{t.noItems}</div>
      ) : (
        n.lines.map((line, idx) => (
          <div
            key={line.id}
            className="avoid-break"
            style={{ marginBottom: idx < n.lines.length - 1 ? "4px" : 0, breakInside: "avoid", pageBreakInside: "avoid" }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: "6px", fontWeight: bold }}>
              <span>
                {line.code ? `${line.code} · ` : ""}
                {line.name}
                {line.qty > 1 ? ` × ${line.qty}` : ""}
              </span>
              <span style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{fmtMoney(line.lineTotal, currency)}</span>
            </div>
            <div style={{ fontSize: small, fontVariantNumeric: "tabular-nums" }}>
              {line.isSale ? line.pricingText : `${shortDate(line.start)} → ${line.end ? shortDate(line.end) : t.openEnded} · ${line.pricingText}`}
            </div>
            {line.returnedDate && (
              <div style={{ fontSize: small, fontVariantNumeric: "tabular-nums" }}>{partBack(line) ? "" : "✓ "}{t.mReturned(shortDate(line.returnedDate))}{partBack(line)}</div>
            )}
          </div>
        ))
      )}

      {hasSold && showSoldList && n.sold.length > 0 && (
        <>
          {n.lines.length > 0 && rule}
          <SoldItemsBlock lines={n.sold} c={partsCtx} heading={soldHeading} />
        </>
      )}

      {n.hardware.length > 0 && (
        <>
          {rule}
          <HardwareReceiptBlock amounts={n.hardware} lng={lng} fmt={partsCtx.fmt} />
        </>
      )}

      {rule}

      {/* Money */}
      {n.soldTotals ? <SoldTotalsBlock totals={n.soldTotals} c={partsCtx} /> : <>
      {hasExtras && row(t.mSubtotal, fmtMoney(n.subtotal, currency))}
      {n.transport > 0 && row(t.mTransport, `+${fmtMoney(n.transport, currency)}`)}
      {n.discount > 0 && row(t.mDiscount, `-${fmtMoney(n.discount, currency)}`)}
      {n.lateFees > 0 && row(t.mLateFees, `+${fmtMoney(n.lateFees, currency)}`)}
      {n.hardware.length > 0 && row(t.hardware, `+${fmtMoney(n.hardware.reduce((sum, a) => sum + a, 0), currency)}`)}
      <div style={{ marginTop: hasExtras ? "2px" : 0 }}>{row(t.mTotal, fmtMoney(n.grandTotal, currency), { strong: true, size: big })}</div>
      {n.payments.map((p, i) => (
        <div key={i} style={{ fontSize: small }}>
          {row(`${p.label} · ${p.method}${p.date && fmtPaymentWhen(p.date) ? ` · ${fmtPaymentWhen(p.date)}` : ""}`, `${p.refund ? "-" : ""}${fmtMoney(p.amount, currency)}`)}
        </div>
      ))}
      {n.payments.length > 1 && row(t.mPaid, fmtMoney(n.totalPaid, currency))}
      <div style={{ marginTop: "2px" }}>
        {row(t.mBalance, n.balanceDue === 0 ? t.paidInFull : fmtMoney(n.balanceDue, currency), { strong: true, size: big })}
      </div>
      </>}

      {customNotes && (
        <>
          {rule}
          <div style={{ fontSize: small }}>
            <span style={{ fontWeight: bold }}>{t.mNote} </span>
            {customNotes}
          </div>
        </>
      )}

      {showTerms && !saleOnly && (
        <>
          {rule}
          <div className="avoid-break" style={{ fontSize: is58mm ? "8px" : "8.5px", lineHeight: 1.3, breakInside: "avoid" }}>
            <div>{t.term1}</div>
            <div>{t.term2}</div>
            <div>{t.term3}</div>
            <div>{t.term4}</div>
            {callRecordingTermsLine && <div>{callRecordingTermsLine}</div>}
          </div>
        </>
      )}

      {/* Signatures */}
      {!saleOnly && <div className="avoid-break" style={{ display: "flex", alignItems: "flex-end", gap: "10px", marginTop: "10px", fontSize: small, breakInside: "avoid" }}>
        <SignatureSlot src={signatures.customer?.src} label={t.custSign} name={signatures.customer?.name || n.customer.name} align="left" />
        <SignatureSlot src={signatures.operator?.src} label={t.authSign} name={signatures.operator?.name || operatorName} align="right" />
      </div>}

      {showBarcode && (
        <div className="avoid-break" style={{ marginTop: "6px", breakInside: "avoid" }}>
          <Code39Barcode value={n.docNumber} height={is58mm ? 24 : 28} narrowWidth={is58mm ? 1.1 : 1.3} wideWidth={is58mm ? 2.6 : 3.2} />
        </div>
      )}

      <div style={{ textAlign: "center", marginTop: "4px", fontSize: small }}>{t.thankYou(company.name)}</div>
      <div style={{ textAlign: "center", fontSize: "7.5px" }}>{t.poweredBy}</div>
      <div style={{ height: "2mm" }} />
    </>
  );
}
