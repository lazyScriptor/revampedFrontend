import type { ReceiptLanguage } from "./InvoiceReceipt";
import i18n from "@/i18n";

/** Hardware on the classic and short bills: "Item 1", "Item 2" and the amounts, never the typed names. */
export function HardwareReceiptBlock({ amounts, lng, fmt }: { amounts: number[]; lng: ReceiptLanguage; fmt: (n: number) => string }) {
  if (amounts.length === 0) return null;
  return (
    <div data-testid="receipt-hardware" className="avoid-break" style={{ margin: "4px 0", breakInside: "avoid", pageBreakInside: "avoid" }}>
      <div style={{ fontWeight: 800 }}>{i18n.t("receipt.hardware.title", { lng })}</div>
      {amounts.map((amount, i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: "6px" }}>
          <span>{i18n.t("receipt.hardware.item", { lng, n: i + 1 })}</span>
          <span style={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{fmt(amount)}</span>
        </div>
      ))}
    </div>
  );
}
