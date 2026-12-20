export type HeldDocumentType = "nic" | "driving_licence" | "passport" | null;

export const HELD_DOCUMENT_TYPES = ["nic", "driving_licence", "passport"] as const;
export type ConcreteDocumentType = (typeof HELD_DOCUMENT_TYPES)[number];

/**
 * Resolves what document to show for a bill.
 * Old bills (held_document_type null, id_card_status 1) show as "nic" with legacyFallback = true.
 */
export function resolveHeldDocument(invoice: any): {
  type: HeldDocumentType;
  held: boolean;
  legacyFallback: boolean;
  returnedAt: string | null;
} {
  const rawType = invoice?.held_document_type;
  const validType: HeldDocumentType =
    rawType === "nic" || rawType === "driving_licence" || rawType === "passport" ? rawType : null;
  const held = Boolean(invoice?.id_card_status);
  const legacyFallback = !validType && held;
  const type: HeldDocumentType = validType ?? (held ? "nic" : null);
  const returnedAt = invoice?.document_returned_at ? String(invoice.document_returned_at) : null;
  return { type, held, legacyFallback, returnedAt };
}

export function heldDocumentLabelKey(type: HeldDocumentType): string {
  if (type === "driving_licence") return "invoices.VisualPanel.doc.drivingLicence";
  if (type === "passport") return "invoices.VisualPanel.doc.passport";
  if (type === "nic") return "invoices.VisualPanel.doc.nic";
  return "invoices.VisualPanel.doc.none";
}

export function formatCustomerDisplayName(customer: any): string {
  if (!customer) return "";
  if (customer.customer_type === "Business" && customer.company_name) {
    return String(customer.company_name).trim();
  }
  const full = `${customer.first_name || ""} ${customer.last_name || ""}`.trim();
  return full || String(customer.company_name || "").trim();
}
