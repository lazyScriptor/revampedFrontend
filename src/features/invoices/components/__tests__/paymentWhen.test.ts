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

import { paymentMoment } from "@/features/invoices/components/ManageFinancialPanel";
describe("back-dated payment time", () => {
  it("old date-only payments (UTC midnight) print the day only", () => {
    expect(fmtPaymentWhen("2026-12-16T00:00:00.000Z")).toBe("16 Dec");
  });
  it("a chosen day and time is sent as that moment", () => {
    const iso = paymentMoment("2026-12-16", "15:15");
    expect(new Date(iso).getHours()).toBe(15);
    expect(new Date(iso).getMinutes()).toBe(15);
    expect(fmtPaymentWhen(paymentMoment("2026-12-16", "15:15"))).toMatch(/^16 Dec/);
  });
});
