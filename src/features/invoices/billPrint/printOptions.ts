import { calculateLineMath } from "../components/PosLedgerPanel";
import { hardwareOf, hardwareTotal, rentalBillTotal } from "../lib/hardware";
import type { PrintInvoiceOptions } from "../utils/thermalPrint";
import type { InvoiceReceiptProps } from "../components/InvoiceReceipt";
import { billKindOf } from "@/features/retail/receipts/receiptModel";
import type { BillPrintSettings } from "./settings";

export interface BillToPrint {
  /** The bill; left out for a price estimate. */
  invoice?: any;
  /** A price estimate made from what is in the cart. */
  draftData?: InvoiceReceiptProps["draftData"];
  /** One line of text for this print only. */
  note?: string;
}

const customerName = (c: any) => c?.company_name || `${c?.first_name || ""} ${c?.last_name || ""}`.trim() || "Walk-in Customer";
const money = (v: unknown) => Number(v) || 0;

/** The print record that goes with a bill: who, what, how much, and a copy of the bill for reprints. */
export function printOptionsFor({ invoice, draftData, note }: BillToPrint, print: BillPrintSettings, title: string, shortSaleReceipt: boolean): PrintInvoiceOptions {
  const isDraft = !!draftData;
  const cust = isDraft ? draftData?.customer : invoice?.Customer || invoice?.customer;
  const lines: any[] = (isDraft ? draftData?.items : invoice?.InvoiceLines) || [];
  const goods: any[] = (isDraft ? draftData?.saleLines : invoice?.SaleLines) || [];
  const docNumber = isDraft ? draftData?.draftId || "DRAFT-QUOTE" : `INV-${invoice?.invoice_id || "POS"}`;
  const status = String(invoice?.status || "").toLowerCase();
  const saleOnly = !isDraft && billKindOf(invoice) === "sale";
  const docType = isDraft
    ? "DRAFT"
    : saleOnly && shortSaleReceipt
      ? "SALE_RECEIPT"
      : status === "completed" || status === "returned"
        ? "COMPLETED"
        : "DISPATCH";

  const subtotal = isDraft
    ? lines.reduce((sum, it) => sum + (calculateLineMath(it).lineCost || money(it.line_total || it.base_price)), 0) + goods.reduce((sum, l) => sum + money(l.line_total), 0)
    : money(saleOnly ? invoice?.sale_total ?? invoice?.sub_total : invoice?.sub_total);
  const transportFee = money(isDraft ? draftData?.fees?.transport : invoice?.transport_fee);
  const discountAmount = money(isDraft ? draftData?.fees?.discount : invoice?.discount_amount);
  const grandTotal = isDraft ? rentalBillTotal(subtotal, { transport: transportFee, discount: discountAmount }, hardwareTotal(hardwareOf(draftData))) : money(invoice?.total_amount);
  const payments: any[] = invoice?.Payments || [];
  const totalPaid = isDraft ? money(draftData?.fees?.advance) : payments.reduce((sum, p) => sum + money(p.payment_amount), 0);
  const balanceDue = Math.max(0, grandTotal - totalPaid);
  const onBehalfOf = isDraft ? draftData?.onBehalfOfCustomer : invoice?.OnBehalfOfCustomer;
  const customNotes = note?.trim() || undefined;

  return {
    paperWidth: print.paper,
    title,
    invoiceId: invoice?.invoice_id || null,
    docNumber,
    docType,
    changeDue: invoice?.change_due ?? null,
    customerName: customerName(cust),
    customerPhone: cust?.phone_number || "",
    totalItems: lines.length + goods.length,
    totalMachines: saleOnly ? goods.reduce((sum, l) => sum + money(l.qty), 0) : lines.reduce((sum, it) => sum + Number(it.borrow_quantity || it.quantity || 1), 0),
    subtotal,
    transportFee,
    discountAmount,
    grandTotal,
    totalPaid,
    balanceDue,
    language: print.language,
    customNotes,
    billSnapshot: {
      ...(isDraft ? draftData : invoice),
      invoice_id: invoice?.invoice_id || null,
      doc_number: docNumber,
      status: invoice?.status || (docType === "COMPLETED" ? "Completed" : "Active"),
      issued_date: invoice?.issued_date || new Date().toISOString(),
      Customer: cust,
      customer: cust,
      OnBehalfOfCustomer: onBehalfOf,
      onBehalfOfCustomer: onBehalfOf,
      InvoiceLines: lines,
      items: lines,
      Payments: payments,
      sub_total: subtotal,
      transport_fee: transportFee,
      discount_amount: discountAmount,
      total_amount: grandTotal,
      fees: { subtotal, transportFee, discountAmount, grandTotal, totalPaid, balanceDue, transport: transportFee, discount: discountAmount, advance: totalPaid },
      paperWidth: print.paper,
      density: print.density,
      showTerms: print.terms,
      showBarcode: print.barcode,
      customNotes,
      language: print.language,
    },
  };
}
