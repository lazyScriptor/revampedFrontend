import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { useAuthStore } from "@/stores/useAuthStore";
import { InvoiceReceipt } from "../InvoiceReceipt";
import { rentalDraft, rentalInvoice } from "./rentalReceiptCases";

vi.mock("@/features/signatures/hooks/useSignatures", () => ({ useInvoiceSignatures: () => ({ data: { signatures: [] } }) }));

const show = (invoice: any, props: Record<string, unknown> = {}) => {
  const { container } = render(
    <QueryClientProvider client={new QueryClient()}>
      <InvoiceReceipt id="r" invoice={invoice} design="clear" language="en" isPreview {...props} />
    </QueryClientProvider>,
  );
  return container.textContent ?? "";
};
const line = (over: Record<string, unknown> = {}) => ({ ...rentalInvoice.InvoiceLines[0], borrow_quantity: 3, line_status: "Active", ...over });
const states = () => [...document.querySelectorAll("[data-returned]")].map((e) => [e.getAttribute("data-returned"), e.textContent]);

beforeEach(() => {
  useAuthStore.setState({ user: { first_name: "Nimal", plan: { features: { retail: false } }, configData: { business_display_name: "Shop", currency_code: "Rs." } } as any });
});

describe("the Clear bill", () => {
  it("says what is out, what came back, what was paid and what is left", () => {
    const text = show(rentalInvoice);
    expect(text).toContain("INV-1042");
    expect(states()).toEqual([["none", "NOT RETURNED YET"], ["all", "RETURNED"]]);
    expect(text).toContain("BRING BACK");
    expect(text).toContain("CAME BACK");
    expect(text).toContain("PAYMENTS YOU MADE");
    expect(screen.getByTestId("clear-owed").textContent).toMatch(/STILL TO PAY.*7,800\.00/);
  });

  it("a line with only some machines back is not called returned, in any design", () => {
    const some = { ...rentalInvoice, InvoiceLines: [line({ good_returned_qty: 1, actual_return_date: "2026-10-28" })] };
    show(some);
    expect(states()).toEqual([["some", "1 RETURNED, 2 NOT YET"]]);
    for (const design of ["classic", "minimal"]) expect(show(some, { design })).toContain("· 1/3");
  });

  it("an old bill with a return day but no counted machines is fully returned", () => {
    show({ ...rentalInvoice, InvoiceLines: [line({ actual_return_date: "2026-10-28" })] });
    expect(states()).toEqual([["all", "RETURNED"]]);
  });

  it("a fully paid, finished bill says so", () => {
    const text = show({ ...rentalInvoice, status: "Completed", Payments: [{ payment_amount: 11800, method: "Cash", payment_date: "2026-10-30T06:00:00Z" }] });
    expect(states().every(([s]) => s === "all")).toBe(true);
    expect(screen.getByTestId("clear-owed").textContent).toContain("ALL PAID");
    expect(text).toContain("All returned");
  });

  it("money given back is shown as given back, not as a payment", () => {
    const text = show({ ...rentalInvoice, Payments: [{ payment_amount: 13000, method: "Cash", payment_date: "2026-10-27T06:00:00Z" }, { payment_amount: -1200, method: "Cash", payment_date: "2026-10-28T06:00:00Z" }] });
    expect(text).toContain("We gave back");
    expect(screen.getByTestId("clear-owed").textContent).toContain("ALL PAID");
  });

  it("says when the shop owes the customer", () => {
    show({ ...rentalInvoice, Payments: [{ payment_amount: 13000, method: "Cash", payment_date: "2026-10-27T06:00:00Z" }] });
    expect(screen.getByTestId("clear-owed").textContent).toMatch(/WE OWE YOU.*1,200\.00/);
  });

  it("the ID box names the right card and only shows when switched on", () => {
    expect(show(rentalInvoice)).not.toContain("YOUR ID CARD");
    show({ ...rentalInvoice, held_document_type: "driving_licence" }, { showIdStatus: true });
    expect(screen.getByTestId("clear-id").textContent).toMatch(/YOUR DRIVING LICENCE.*KEPT AT THE SHOP/);
  });

  it("an estimate talks about days to come: nothing returned, no payments, no signatures", () => {
    const text = show(undefined, { isDraft: true, draftData: rentalDraft });
    expect(states()).toEqual([]);
    expect(text).toContain("FROM");
    expect(text).not.toMatch(/NOT RETURNED|PAYMENTS YOU MADE|TAKEN|RULES|signature/);
  });

  it("speaks only Sinhala on a Sinhala bill", () => {
    const text = show(rentalInvoice, { language: "si", showIdStatus: true, showTerms: true });
    expect(text).toContain("තවම ආපසු දී නැත");
    expect(text).toContain("තව ගෙවිය යුතු");
    expect(text).not.toMatch(/PAYMENTS|RETURNED|RULES|receipt\./);
  });

  it("everything is styled inline, because only the markup reaches the printer", () => {
    show(rentalInvoice);
    expect([...screen.getByTestId("clear-bill").querySelectorAll("[class*=css-], [class*=Mui]")]).toEqual([]);
  });
});
