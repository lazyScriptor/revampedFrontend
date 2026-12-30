import { act, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";

const printSpy = vi.fn();
vi.mock("@/features/invoices/hooks/useInvoiceHooks", () => ({
  handlePrintInvoice: (...a: any[]) => printSpy(...a),
  checkPrintAgent: async () => ({ ok: true, defaultPrinter: "XP-80" }),
}));
vi.mock("@/features/signatures/hooks/useSignatures", () => ({ useInvoiceSignatures: () => ({ data: { signatures: [] } }) }));

import { useAuthStore } from "@/stores/useAuthStore";
import { BillPrintHost } from "@/features/invoices/billPrint/BillPrintHost";
import { useBillPrintStore } from "@/features/invoices/billPrint/useBillPrint";

const draft = {
  customer: { first_name: "Kasun", last_name: "Silva" },
  items: [{ cart_id: "c1", equipment_name: "Concrete Mixer", borrow_quantity: 1, borrow_date: "2026-10-27T12:00:00Z", expected_return_date: "2026-10-29T12:00:00Z", locked_base_price: 1500, locked_extra_daily_rate: 1500, locked_minimum_days: 1 }] as any[],
  saleLines: [{ cart_id: "s1", description: "Cement bag", qty: 2, unit_label: "bag", unit_price: 1800, line_discount: 0, line_total: 3600 }],
  fees: { transport: 0, discount: 100, advance: 0 },
  draftId: "EST-1",
};

beforeEach(() => {
  printSpy.mockReset();
  printSpy.mockResolvedValue({ method: "direct", printer: "XP-80", jobId: "1", heightMm: 120 });
  localStorage.clear();
  useBillPrintStore.setState({ queue: [], printed: null });
  useAuthStore.setState({ user: { first_name: "Nimal", configData: { business_display_name: "Shop", custom_settings: { bill_print: { language: "en", design: "minimal" } } } } as any });
});

/** Prints an estimate and hands back what the paper says and what was logged. */
const printEstimate = async (draftData: any) => {
  let paper = "";
  printSpy.mockImplementation(async (id: string) => {
    paper = document.getElementById(id)?.textContent ?? "";
    return { method: "direct", printer: "XP-80", jobId: "1", heightMm: 120 };
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider theme={createTheme()}>
        <BillPrintHost />
      </ThemeProvider>
    </QueryClientProvider>,
  );
  act(() => void useBillPrintStore.getState().print({ draftData }));
  await waitFor(() => expect(printSpy).toHaveBeenCalledTimes(1));
  return { paper, options: printSpy.mock.calls[0][1] };
};

describe("quotation / estimate with goods", () => {
  it("prints the goods and the Rent / Items rows and logs them with the totals", async () => {
    const { paper, options } = await printEstimate(draft);
    expect(paper).toContain("Cement bag");
    expect(paper).toMatch(/Rent\s*Rs\. 3,000\.00/);
    expect(paper).toMatch(/Items\s*Rs\. 3,600\.00/);
    expect(paper).toMatch(/TOTAL\s*Rs\. 6,500\.00/);
    expect(options).toMatchObject({ docType: "DRAFT", totalItems: 2, subtotal: 6600, discountAmount: 100, grandTotal: 6500 });
    expect(options.billSnapshot.saleLines).toHaveLength(1);
    expect(await screen.findByText("Price slip printed")).toBeTruthy();
  });

  it("a rental-only estimate is unchanged: no Items section and no Rent row", async () => {
    const { paper } = await printEstimate({ ...draft, saleLines: [] });
    expect(paper).toContain("Concrete Mixer");
    expect(paper).not.toContain("ITEMS");
    expect(paper).not.toMatch(/Rent\s*Rs\./);
  });
});
