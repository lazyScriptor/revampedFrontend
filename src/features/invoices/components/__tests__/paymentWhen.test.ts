import { describe, it, expect } from "vitest";
import { fmtPaymentWhen } from "@/features/invoices/components/InvoiceReceipt";
describe("fmtPaymentWhen", () => {
  it("prints short shop time", () => {
    expect(fmtPaymentWhen("2026-12-18T09:00:00Z")).toBe("18 Dec 2:30pm");
    expect(fmtPaymentWhen("2026-12-17T18:30:00Z")).toBe("18 Dec");
    expect(fmtPaymentWhen(null)).toBe("");
    expect(fmtPaymentWhen("bad")).toBe("");
  });
});
