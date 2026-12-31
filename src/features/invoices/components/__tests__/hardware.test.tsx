import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { useAuthStore } from "@/stores/useAuthStore";
import { usePosCartStore } from "../../store/posCartStore";
import { rentalBillTotal } from "../../lib/hardware";
import { invoiceTotals } from "../../lib/invoiceTotals";
import { soldBillTotals } from "@/features/retail/receipts/receiptModel";
import { printOptionsFor } from "../../billPrint/printOptions";
import { HardwareBar } from "../newBill/Hardware";
import { HardwareItems } from "../billWindow/BillLines";
import { InvoiceReceipt } from "../InvoiceReceipt";
import { rentalDraft, rentalInvoice } from "./rentalReceiptCases";

vi.mock("@/features/signatures/hooks/useSignatures", () => ({ useInvoiceSignatures: () => ({ data: { signatures: [] } }) }));

const store = () => usePosCartStore.getState();
const items = [{ name: "Cutting disc", amount: 700 }, { name: "Drill bit", amount: 300 }];
const bill = { ...rentalInvoice, hardware_items: items, hardware_total: 1000, total_amount: Number(rentalInvoice.total_amount) + 1000 };

beforeEach(() => {
  act(() => store().resetAll());
  useAuthStore.setState({ user: { first_name: "Nimal", plan: { features: { retail: false } }, configData: { business_display_name: "Shop", currency_code: "Rs." } } as any });
});

describe("typing hardware", () => {
  const open = () => {
    render(<HardwareBar />);
    fireEvent.click(screen.getByTestId("hardware-bar"));
    return within(screen.getByRole("dialog"));
  };
  const type = (d: ReturnType<typeof open>, name: string, amount: string) => {
    fireEvent.change(d.getByRole("textbox", { name: "Item name" }), { target: { value: name } });
    fireEvent.change(d.getByRole("textbox", { name: "Amount" }), { target: { value: amount } });
  };

  it("adds several items, takes one off, and Done keeps what is still typed", () => {
    const d = open();
    type(d, "Cutting disc", "700");
    fireEvent.click(d.getByRole("button", { name: "Add" }));
    type(d, "Rope", "50");
    fireEvent.click(d.getByRole("button", { name: "Add" }));
    expect(d.getAllByTestId("hardware-line").map((l) => l.textContent)).toEqual(["Item 1Cutting disc700", "Item 2Rope50"]);
    fireEvent.click(d.getByRole("button", { name: "Remove Rope" }));
    type(d, "Drill bit", "300.505");
    fireEvent.click(d.getByRole("button", { name: "Done" }));
    expect(store().hardware).toMatchObject([{ name: "Cutting disc", amount: 700 }, { name: "Drill bit", amount: 300.5 }]);
    expect(screen.getByTestId("hardware-bar")).toHaveTextContent("Hardware21,000.5");
  });

  it("does not take half an item", () => {
    const d = open();
    type(d, "Rope", "");
    fireEvent.click(d.getByRole("button", { name: "Done" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(store().hardware).toEqual([]);
    expect(d.getByRole("textbox", { name: "Amount" })).toHaveFocus();
  });

  it("clearing the order clears the hardware", () => {
    act(() => store().addHardware(items[0]));
    act(() => store().clearCart());
    expect(store().hardware).toEqual([]);
  });
});

describe("the money", () => {
  it("a discount never takes from the hardware", () => {
    expect(rentalBillTotal(1000, { transport: 200, discount: 5000 }, 700)).toBe(700);
    expect(rentalBillTotal(1000, { transport: 200, discount: 100 }, 700)).toBe(1800);
  });
  it("hardware is not read as a late fee", () => {
    const before = invoiceTotals(rentalInvoice);
    expect(invoiceTotals(bill)).toMatchObject({ hardware: 1000, lateFees: before.lateFees, subTotal: before.subTotal });
    const mixed = { bill_kind: "mixed", sub_total: 1500, sale_total: 500, total_amount: 2500, InvoiceLines: [{}], SaleLines: [{ description: "Cable", qty: 1, unit_price: 500, line_total: 500 }], hardware_items: items };
    expect(soldBillTotals(mixed)).toMatchObject({ hardware: 1000, lateFees: 0, rent: 1000 });
  });
  it("a price slip adds it", () => {
    const base = printOptionsFor({ draftData: rentalDraft as any }, {} as any, "", false).grandTotal!;
    expect(printOptionsFor({ draftData: { ...rentalDraft, hardware_items: items } as any }, {} as any, "", false).grandTotal).toBe(base + 1000);
  });
});

describe("on the printed bill", () => {
  const show = (props: Record<string, unknown>) =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <InvoiceReceipt id="r" language="en" isPreview {...props} />
      </QueryClientProvider>,
    ).container.textContent ?? "";

  it.each(["clear", "classic", "minimal"])("%s: Item 1, Item 2 and never the typed names", (design) => {
    for (const props of [{ invoice: bill }, { isDraft: true, draftData: { ...rentalDraft, hardware_items: items } }]) {
      const text = show({ design, ...props });
      expect(text).toMatch(/Hardware.*Item 1.*700\.00.*Item 2.*300\.00/);
      expect(text).not.toMatch(/Cutting disc|Drill bit/);
      expect(text).not.toMatch(/late (fee|charge)/i);
    }
  });
  it.each(["clear", "classic", "minimal"])("%s: a bill without hardware says nothing about it", (design) => {
    expect(show({ design, invoice: rentalInvoice })).not.toMatch(/Hardware/);
  });
  it("in Sinhala", () => {
    expect(show({ design: "clear", invoice: bill, language: "si" })).toMatch(/හාඩ්වෙයාර්.*අයිතමය 1.*අයිතමය 2/);
  });
});

it("staff see the names on the saved bill", () => {
  render(<HardwareItems invoice={bill} />);
  expect(screen.getByTestId("bill-hardware")).toHaveTextContent("Item 1Cutting disc700Item 2Drill bit300");
});
