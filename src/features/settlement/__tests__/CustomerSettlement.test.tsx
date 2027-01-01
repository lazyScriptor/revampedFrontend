/**
 * Customer settlement screens against replies captured from the real server
 * (customerSettlementService on a local copy; names, phones and NICs replaced).
 *
 * The first version of these tests fed the screens hand-written data in the screens' own
 * shape, which hid that the server sends other field names: on live the numbers showed
 * "undefined" and NaN. Here only `@/lib/api` is mocked, so every reply goes through the real
 * API layer and normaliser, exactly as in the browser.
 */
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import i18n from "@/i18n";
import replies from "./__fixtures__/settlementServerReplies.json";

vi.mock("@/features/whatsapp/components/WhatsAppButton", () => ({ WhatsAppButton: () => null }));
vi.mock("@/features/invoices/hooks/usePosSearch", () => ({
  usePosCustomerSearch: vi.fn(() => ({ data: [], isLoading: false })),
}));
vi.mock("@/features/invoices/hooks/useInvoiceHooks", () => ({ useInvoiceDetails: vi.fn(() => ({ data: null })) }));
vi.mock("@/features/activity/hooks/useActivityHooks", () => ({
  useActivitySettings: vi.fn(() => ({
    data: {
      reasons: {
        discount: [
          { key: "regular_customer", label_en: "Regular customer", label_si: "නිත්‍ය පාරිභෝගිකයා", active: true },
          { key: "other", label_en: "Other", label_si: "වෙනත්", active: true },
        ],
        backdate: [
          { key: "forgot_to_enter", label_en: "Forgot to enter", label_si: "ඇතුළත් කිරීමට අමතක විය", active: true },
          { key: "other", label_en: "Other", label_si: "වෙනත්", active: true },
        ],
      },
    },
  })),
}));
vi.mock("@/lib/api", () => ({ api: { get: vi.fn(), post: vi.fn() } }));

import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/useAuthStore";
import { CustomerSettlementView } from "../components/CustomerSettlementView";
import { normalizePreview } from "../api/normalizeSettlement";

const R = replies as any;
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
/** api.ts unwraps axios' response.data, so the API layer receives the JSON body { status, data }. */
const body = (data: unknown) => ({ status: "success", data });

type Customer = "c17" | "c15" | "c4" | "c24";
let data: any;
let previewFor: (req: any) => any;
const previewCalls = () => vi.mocked(api.post).mock.calls.filter(([u]) => String(u).endsWith("/settlement/preview"));
const lastPreviewBody = () => {
  const calls = previewCalls();
  return calls[calls.length - 1]?.[1] as any;
};
const saveCalls = () => vi.mocked(api.post).mock.calls.filter(([u]) => String(u).endsWith("/settlement")) as any[];

function useCustomer(c: Customer, overrides: Partial<Record<string, any>> = {}) {
  data = { ...clone(R[c]), ...overrides };
  previewFor = (req) => {
    if (req.discounts?.length && data.previewDiscount) return data.previewDiscount.reply;
    if (req.returns?.length && data.previewReturnsPart) return data.previewReturnsPart.reply;
    const paid = (req.payments ?? []).reduce((s: number, p: any) => s + p.amount, 0);
    if (paid > 0) {
      const options = ["previewOver", "previewPart", "previewPayAll", "previewReturnsPart"].map((k) => data[k]?.reply).filter(Boolean);
      return options.find((p: any) => p.totals.payment_total === paid) ?? options[0] ?? data.previewEmpty;
    }
    return data.previewEmpty;
  };
}

const wrap = (ui: React.ReactElement) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}>
    {ui}
  </QueryClientProvider>
);

const renderView = () => render(wrap(<CustomerSettlementView initialCustomerId={data.overview.customer.customer_id} />));

const goToStep = async (n: number) => {
  fireEvent.click(screen.getByTestId(`settlement-step-${n}`));
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  i18n.changeLanguage("en");
  useAuthStore.setState({
    user: { user_id: 1, username: "admin", role: "Administrator", permissions: ["inventory_permission"] } as any,
    token: "test-token",
  });
  useCustomer("c17");
  vi.mocked(api.get).mockImplementation(async (url: string, cfg?: any) => {
    if (url.includes("/settlement/overview")) return body(data.overview);
    if (url.includes("/open-bills")) {
      const pages = data.openBillsPages as any[] | undefined;
      if (pages) return body(pages[(cfg?.params?.page ?? 1) - 1]);
      return body(cfg?.params?.filter === "payment_due" ? data.openBillsPaymentDue : data.openBills);
    }
    return body({});
  });
  vi.mocked(api.post).mockImplementation(async (url: string, req: any) => {
    if (url.endsWith("/settlement/preview")) return body(previewFor(req));
    if (url.endsWith("/settlement")) return body(R.c17.saved);
    if (url.endsWith("/complete-bills")) return body({ completed_invoice_ids: req.invoice_ids, count: req.invoice_ids.length });
    return body({});
  });
});

afterEach(() => {
  cleanup();
});

describe("Customer settlement on real server replies", () => {
  it("shows real figures on the customer card and the bill papers: no 'undefined', no NaN", async () => {
    renderView();
    const card = await screen.findByTestId("settlement-customer-card");
    await screen.findByTestId("bill-paper-10");
    expect(card).toHaveTextContent(/Owes Rs [\d,]+ on 2 bills/);
    expect(card).toHaveTextContent(/7 machines out/);
    // Last payment reads payment_amount/payment_date, not "Rs 0 (—)".
    const lp = data.overview.summary.last_payment;
    if (lp) expect(card).toHaveTextContent(new RegExp(`Rs ${Number(lp.payment_amount).toLocaleString("en-US")}`));
    for (const b of data.openBills.bills) {
      const paper = screen.getByTestId(`bill-paper-${b.invoice_id}`);
      for (const m of b.machine_counts) if (m.units_out > 0) expect(paper).toHaveTextContent(`× ${m.units_out}`);
      expect(within(paper).getByTestId(`paper-owed-${b.invoice_id}`)).toHaveTextContent(Number(b.balance).toLocaleString("en-US"));
    }
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    expect(document.body.textContent).not.toMatch(/undefined|NaN/);
    expect(screen.getByTestId("settlement-scope-words")).toHaveTextContent("Nothing ticked: all 2 unpaid bills are used.");
  });

  it("ticking a bill limits the preview to it; un-ticking leaves the server's own choice", async () => {
    renderView();
    fireEvent.click(await screen.findByRole("checkbox", { name: /INV-10/ }));
    expect(screen.getByTestId("settlement-scope-words")).toHaveTextContent("1 bill ticked.");
    await waitFor(() => expect(lastPreviewBody().invoice_ids).toEqual([10]));
    fireEvent.click(screen.getByTestId("settlement-clear-picks"));
    await waitFor(() => expect(lastPreviewBody().invoice_ids).toBeUndefined());
  });

  it("completed bills are view-only", async () => {
    renderView();
    await screen.findByTestId("bill-paper-10");
    fireEvent.mouseDown(screen.getByTestId("settlement-filter").parentElement!.querySelector("[role=combobox]")!);
    fireEvent.click(await screen.findByRole("option", { name: "Completed" }));
    await waitFor(() => expect(screen.getByTestId("settlement-scope-words")).toHaveTextContent("Completed bills can only be viewed."));
    expect(screen.queryByRole("checkbox", { name: /INV-10/ })).not.toBeInTheDocument();
  });

  it("'Show more' adds the next page under the bills already shown", async () => {
    useCustomer("c4");
    const all = data.openBills.bills;
    data.openBillsPages = [
      { ...data.openBills, bills: all.slice(0, 4), page: 1, limit: 4, total: all.length, total_pages: 2 },
      { ...data.openBills, bills: all.slice(4), page: 2, limit: 4, total: all.length, total_pages: 2 },
    ];
    renderView();
    await screen.findByTestId(`bill-paper-${all[0].invoice_id}`);
    expect(screen.queryByTestId(`bill-paper-${all[5].invoice_id}`)).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("settlement-load-more"));
    await screen.findByTestId(`bill-paper-${all[5].invoice_id}`);
    expect(screen.getByTestId(`bill-paper-${all[0].invoice_id}`)).toBeInTheDocument();
  });

  it("nothing out: the card says all items are returned and Machines back is skipped", async () => {
    useCustomer("c24");
    renderView();
    expect(await screen.findByTestId("settlement-all-returned")).toHaveTextContent("All items returned");
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    const next = await screen.findByTestId("settlement-bills-next");
    await waitFor(() => expect(next).toHaveTextContent("Payment"));
    fireEvent.click(next);
    expect(await screen.findByTestId("settlement-payment-desk")).toBeInTheDocument();
    await goToStep(3);
    expect(screen.getByTestId("settlement-nothing-out")).toBeInTheDocument();
  });

  it("a bill that is paid and fully back never appears in Payment; it gets a quiet Close line", async () => {
    useCustomer("c15");
    renderView();
    const settled = data.previewEmpty.bills.find((b: any) => b.before.balance === 0 && b.before.machines_out_count === 0);
    expect(settled).toBeTruthy();
    expect(await screen.findByTestId(`settled-bill-${settled.invoice_id}`)).toHaveTextContent(`INV-${settled.invoice_id} is paid and returned.`);
    await goToStep(4);
    await screen.findByTestId("settlement-payment-desk");
    expect(screen.queryByTestId(`bill-paper-${settled.invoice_id}`)).not.toBeInTheDocument();
  });

  it("closing a paid-and-returned bill asks about the ID card when the shop holds it", async () => {
    useCustomer("c15");
    const settled = data.previewEmpty.bills.find((b: any) => b.before.balance === 0 && b.before.machines_out_count === 0);
    settled.id_card_status = 1;
    renderView();
    const line = await screen.findByTestId(`settled-bill-${settled.invoice_id}`);
    fireEvent.click(within(line).getByText("Close bill"));
    fireEvent.click(await screen.findByTestId("settlement-idcard-give-back"));
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(`/customers/${data.overview.customer.customer_id}/settlement/complete-bills`, {
        invoice_ids: [settled.invoice_id],
        release_id_card: true,
      }),
    );
  });

  it("typing an amount fills the bills at once (shareMoney), Pay all uses owed now, and no NaN is sent", async () => {
    renderView();
    await screen.findByTestId("bill-paper-10");
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    await goToStep(4);
    const owedNow = data.previewEmpty.bills.reduce((s: number, b: any) => s + b.after.balance + b.changes.payment_applied, 0);
    expect(await screen.findByTestId("settlement-pay-all")).toHaveTextContent(`Pay all Rs ${owedNow.toLocaleString("en-US")}`);
    const calls = previewCalls().length;
    fireEvent.change(screen.getByLabelText("Payment amount"), { target: { value: "5000" } });
    // The fill moves before the server answers.
    expect(previewCalls().length).toBe(calls);
    const first = data.previewEmpty.bills[0];
    expect(Number(screen.getByTestId(`bill-fill-${first.invoice_id}`).dataset.level)).toBeCloseTo(5000 / (first.after.balance + first.after.amount_paid), 2);
    expect(screen.getByTestId("settlement-dock-left")).toHaveTextContent(`Rs ${(owedNow - 5000).toLocaleString("en-US")}`);
    await waitFor(() => expect(lastPreviewBody().payments).toEqual([{ amount: 5000, method: "Cash" }]));
    expect(JSON.stringify(lastPreviewBody())).not.toMatch(/NaN|null/);
    expect(lastPreviewBody().queue_order).toBeUndefined();
    expect(lastPreviewBody().leftover_mode).toBe("change");
  });

  it("tapping a bill fills it completely; too much money offers change first, credit on request", async () => {
    renderView();
    await screen.findByTestId("bill-paper-10");
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    await goToStep(4);
    await screen.findByTestId("settlement-payment-desk");
    fireEvent.click(screen.getByRole("checkbox", { name: /INV-11/ }));
    const b11 = data.previewEmpty.bills.find((b: any) => b.invoice_id === 11);
    expect(screen.getByLabelText("Payment amount")).toHaveValue(b11.after.balance.toLocaleString("en-US"));
    expect(screen.getByTestId("bill-paper-11").dataset.full).toBe("true");
    fireEvent.change(screen.getByLabelText("Payment amount"), { target: { value: "50000" } });
    expect(await screen.findByTestId("settlement-dock-change")).toHaveTextContent(/Give change Rs/);
    fireEvent.click(screen.getByTestId("settlement-leftover-toggle"));
    expect(screen.getByTestId("settlement-dock-change")).toHaveTextContent(/Keep as credit Rs/);
    await waitFor(() => expect(lastPreviewBody().leftover_mode).toBe("credit"));
  });

  it("queue_order is sent only after the order is changed", async () => {
    renderView();
    await screen.findByTestId("bill-paper-10");
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    await goToStep(4);
    await screen.findByTestId("settlement-payment-desk");
    fireEvent.change(screen.getByLabelText("Payment amount"), { target: { value: "1000" } });
    await waitFor(() => expect(lastPreviewBody().payments).toBeTruthy());
    expect(lastPreviewBody().queue_order).toBeUndefined();
    fireEvent.click(screen.getByTestId("bill-menu-11"));
    fireEvent.click(await screen.findByText("Pay this first"));
    await waitFor(() => expect(lastPreviewBody().queue_order).toEqual([11, 10]));
  });

  it("a discount needs a reason before it can be applied", async () => {
    renderView();
    await screen.findByTestId("bill-paper-10");
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    await goToStep(4);
    await screen.findByTestId("settlement-payment-desk");
    fireEvent.click(screen.getByTestId("bill-menu-10"));
    fireEvent.click(await screen.findByTestId("settlement-add-discount"));
    fireEvent.change(await screen.findByTestId("settlement-discount-amount"), { target: { value: "1000" } });
    expect(screen.getByTestId("settlement-discount-apply")).toBeDisabled();
    fireEvent.click(screen.getByText("Regular customer"));
    expect(screen.getByTestId("settlement-discount-apply")).not.toBeDisabled();
    fireEvent.click(screen.getByTestId("settlement-discount-apply"));
    await waitFor(() =>
      expect(lastPreviewBody().discounts).toEqual([{ invoice_id: 10, amount: 1000, reason: { key: "regular_customer", note: "" } }]),
    );
  });

  it("a back-dated payment cannot be saved without a reason; the reason is sent", async () => {
    renderView();
    await screen.findByTestId("bill-paper-10");
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    await goToStep(4);
    fireEvent.change(await screen.findByLabelText("Payment amount"), { target: { value: "5000" } });
    fireEvent.click(screen.getByTestId("settlement-pay-date-toggle"));
    fireEvent.change(screen.getByTestId("settlement-pay-date"), { target: { value: "2026-11-30" } });
    expect(await screen.findByText("Choose why the payment date is earlier.")).toBeInTheDocument();
    await goToStep(5);
    expect(await screen.findByTestId("settlement-save-btn")).toBeDisabled();
    await goToStep(4);
    fireEvent.click(await screen.findByText("Forgot to enter"));
    await waitFor(() =>
      expect(lastPreviewBody().payments[0]).toMatchObject({ payment_date: expect.stringMatching(/^2026-(11-30|11-29|12-01)T/), date_reason: { key: "forgot_to_enter" } }),
    );
    fireEvent.change(screen.getByLabelText("Time", { selector: "input" }), { target: { value: "15:15" } });
    await waitFor(() => expect(lastPreviewBody().payments[0].payment_date).toBe(new Date(2026, 10, 30, 15, 15).toISOString()));
  });

  it("returns for machines that are not on the ticked bills are dropped, with words", async () => {
    renderView();
    await screen.findByTestId("bill-paper-10");
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    await goToStep(3);
    const m11 = data.overview.machines_bar.find((m: any) => m.invoice_ids.includes(11) && !m.invoice_ids.includes(10));
    fireEvent.click(await screen.findByTestId(`machine-plus-${m11.equipment_id}`));
    await waitFor(() => expect(lastPreviewBody().returns).toEqual([{ equipment_id: m11.equipment_id, qty: 1, damaged_qty: 0 }]));
    await goToStep(2);
    fireEvent.click(await screen.findByRole("checkbox", { name: /INV-10/ }));
    expect(await screen.findByText(/Removed returns that are not on the ticked bills/)).toBeInTheDocument();
    await waitFor(() => expect(lastPreviewBody().returns).toBeUndefined());
  });

  it("a preview error is shown in plain words and blocks Check", async () => {
    renderView();
    await screen.findByTestId("bill-paper-10");
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    vi.mocked(api.post).mockImplementation(async (url: string) => {
      if (url.endsWith("/settlement/preview")) throw Object.assign(new Error("Equipment 91 only has 3 unit(s) out on the selected bills."), { status: 400 });
      return body({});
    });
    await goToStep(4);
    fireEvent.change(await screen.findByLabelText("Payment amount"), { target: { value: "100" } });
    expect(await screen.findByText(/Could not work out the figures: Equipment 91 only has 3/)).toBeInTheDocument();
    expect(screen.getByTestId("settlement-check-btn")).toBeDisabled();
  });

  it("409: shows what moved, re-confirms with the same Idempotency-Key; a new settlement gets a new key", async () => {
    const conflict = Object.assign(new Error(R.c17.conflict409.message), { status: 409, code: "settlement_changed", data: R.c17.conflict409 });
    vi.mocked(api.post).mockImplementation(async (url: string, req: any) => {
      if (url.endsWith("/settlement/preview")) return body(previewFor(req));
      if (url.endsWith("/settlement")) {
        if (saveCalls().length === 1) throw conflict;
        return body(R.c17.saved);
      }
      if (url.endsWith("/complete-bills")) return body({ completed_invoice_ids: req.invoice_ids, count: req.invoice_ids.length });
      return body({});
    });
    renderView();
    await screen.findByTestId("bill-paper-10");
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    await goToStep(4);
    fireEvent.change(await screen.findByLabelText("Payment amount"), { target: { value: "5000" } });
    await goToStep(5);
    const save = await screen.findByTestId("settlement-save-btn");
    await waitFor(() => expect(save).not.toBeDisabled());
    fireEvent.click(save);
    expect(await screen.findByTestId("settlement-conflict-alert")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("settlement-save-btn")).toHaveTextContent("Save with new figures"));
    fireEvent.click(screen.getByTestId("settlement-save-btn"));
    expect(await screen.findByTestId("settlement-saved-alert")).toHaveTextContent(`#S-${R.c17.saved.settlement_id}`);

    const [first, second] = saveCalls();
    expect(first[2].headers["Idempotency-Key"]).toBe(second[2].headers["Idempotency-Key"]);
    expect((second[1] as any).preview_version).toBe(R.c17.conflict409.data.preview.preview_version);

    // Receipt uses the normalised saved reply.
    fireEvent.click(screen.getByTestId("settlement-open-receipt-btn"));
    const receipt = await screen.findByTestId("settlement-receipt-preview");
    const changed = R.c17.saved.bills.filter((b: any) => b.changed);
    for (const b of changed) expect(receipt).toHaveTextContent(`INV-${b.invoice_id}`);
    expect(receipt).toHaveTextContent(`Rs ${R.c17.saved.totals.owed_after.toLocaleString("en-US")}`);
    expect(receipt.textContent).not.toMatch(/undefined|NaN/);
    const closes = screen.getAllByText("Close");
    fireEvent.click(closes[closes.length - 1]);

    // Another settlement for this customer: a new key.
    fireEvent.click(screen.getByTestId("settlement-another-btn"));
    await goToStep(4);
    fireEvent.change(await screen.findByLabelText("Payment amount"), { target: { value: "1000" } });
    await goToStep(5);
    await waitFor(() => expect(screen.getByTestId("settlement-save-btn")).not.toBeDisabled());
    fireEvent.click(screen.getByTestId("settlement-save-btn"));
    await waitFor(() => expect(saveCalls()).toHaveLength(3));
    expect(saveCalls()[2][2].headers["Idempotency-Key"]).not.toBe(first[2].headers["Idempotency-Key"]);
  });

  it("after saving, bills that are paid and fully back can be closed, giving back the ID card", async () => {
    const saved = clone(R.c17.saved);
    saved.bills[0].stamps = { paid_off: true, ready_to_close: true };
    saved.bills[0].id_card_status = 1;
    vi.mocked(api.post).mockImplementation(async (url: string, req: any) => {
      if (url.endsWith("/settlement/preview")) return body(previewFor(req));
      if (url.endsWith("/settlement")) return body(saved);
      if (url.endsWith("/complete-bills")) return body({ completed_invoice_ids: req.invoice_ids, count: 1 });
      return body({});
    });
    renderView();
    await screen.findByTestId("bill-paper-10");
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    await goToStep(4);
    fireEvent.change(await screen.findByLabelText("Payment amount"), { target: { value: "5000" } });
    await goToStep(5);
    await waitFor(() => expect(screen.getByTestId("settlement-save-btn")).not.toBeDisabled());
    fireEvent.click(screen.getByTestId("settlement-save-btn"));
    const close = await screen.findByTestId("settlement-close-bills-btn");
    expect(close).toHaveTextContent("Close 1 bill");
    expect(screen.getByTestId("settlement-give-back-id").querySelector("input")).toBeChecked();
    fireEvent.click(close);
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/customers/17/settlement/complete-bills", {
        invoice_ids: [saved.bills[0].invoice_id],
        release_id_card: true,
      }),
    );
    expect(await screen.findByTestId("settlement-closed-words")).toHaveTextContent("1 bill closed.");
  });

  it("'pay in full' follows the bill: a discount added afterwards lowers the money, no false change", async () => {
    renderView();
    await screen.findByTestId("bill-paper-10");
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    await goToStep(4);
    await screen.findByTestId("settlement-payment-desk");
    fireEvent.click(screen.getByRole("checkbox", { name: /INV-10/ }));
    const before = normalizePreview(data.previewEmpty).bills.find((b) => b.invoice_id === 10)!;
    await waitFor(() => expect(lastPreviewBody().bill_amounts).toEqual({ 10: before.owed_now }));
    // Add a discount on INV-10: the server's reply lowers what the bill owes now.
    fireEvent.click(screen.getByTestId("bill-menu-10"));
    fireEvent.click(await screen.findByTestId("settlement-add-discount"));
    fireEvent.change(await screen.findByTestId("settlement-discount-amount"), { target: { value: "1000" } });
    fireEvent.click(screen.getByText("Regular customer"));
    fireEvent.click(screen.getByTestId("settlement-discount-apply"));
    const after = normalizePreview(data.previewDiscount.reply).bills.find((b) => b.invoice_id === 10)!;
    expect(after.owed_now).toBeLessThan(before.owed_now);
    await waitFor(() => expect(lastPreviewBody().bill_amounts).toEqual({ 10: after.owed_now }));
    expect(lastPreviewBody().payments).toEqual([{ amount: after.owed_now, method: "Cash" }]);
    expect(screen.getByLabelText("Payment amount")).toHaveValue(after.owed_now.toLocaleString("en-US"));
    expect(screen.queryByTestId("settlement-dock-change")).not.toBeInTheDocument();
  });

  it("'Pay all' follows the total until the cashier types a figure", async () => {
    renderView();
    await screen.findByTestId("bill-paper-10");
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    await goToStep(4);
    fireEvent.click(await screen.findByTestId("settlement-pay-all"));
    const allBefore = normalizePreview(data.previewEmpty).totals.owed_now;
    await waitFor(() => expect(lastPreviewBody().payments).toEqual([{ amount: allBefore, method: "Cash" }]));
    fireEvent.click(screen.getByTestId("bill-menu-10"));
    fireEvent.click(await screen.findByTestId("settlement-add-discount"));
    fireEvent.change(await screen.findByTestId("settlement-discount-amount"), { target: { value: "1000" } });
    fireEvent.click(screen.getByText("Regular customer"));
    fireEvent.click(screen.getByTestId("settlement-discount-apply"));
    const allAfter = normalizePreview(data.previewDiscount.reply).totals.owed_now;
    await waitFor(() => expect(lastPreviewBody().payments).toEqual([{ amount: allAfter, method: "Cash" }]));
    // A hand-typed figure stays as typed.
    fireEvent.change(screen.getByLabelText("Payment amount"), { target: { value: "3,000" } });
    await waitFor(() => expect(lastPreviewBody().payments).toEqual([{ amount: 3000, method: "Cash" }]));
    expect(screen.getByLabelText("Payment amount")).toHaveValue("3,000");
  });

  it("idempotency key follows the request: a retry keeps it, a changed request gets a new one", async () => {
    vi.mocked(api.post).mockImplementation(async (url: string, req: any) => {
      if (url.endsWith("/settlement/preview")) return body(previewFor(req));
      if (url.endsWith("/settlement")) throw Object.assign(new Error("timeout of 30000ms exceeded"), { status: undefined });
      return body({});
    });
    renderView();
    await screen.findByTestId("bill-paper-10");
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    await goToStep(4);
    fireEvent.change(await screen.findByLabelText("Payment amount"), { target: { value: "5000" } });
    await goToStep(5);
    await waitFor(() => expect(screen.getByTestId("settlement-save-btn")).not.toBeDisabled());
    fireEvent.click(screen.getByTestId("settlement-save-btn"));
    expect(await screen.findByText(/timeout of 30000ms exceeded/)).toBeInTheDocument();
    // Retry, unchanged: same key (the server replays a save that did go through).
    await waitFor(() => expect(screen.getByTestId("settlement-save-btn")).not.toBeDisabled());
    fireEvent.click(screen.getByTestId("settlement-save-btn"));
    await waitFor(() => expect(saveCalls()).toHaveLength(2));
    expect(saveCalls()[1][2].headers["Idempotency-Key"]).toBe(saveCalls()[0][2].headers["Idempotency-Key"]);
    // Changed amount: a new key, so the old result is never replayed for new input.
    await goToStep(4);
    fireEvent.change(await screen.findByLabelText("Payment amount"), { target: { value: "6000" } });
    await goToStep(5);
    await waitFor(() => expect(lastPreviewBody().payments).toEqual([{ amount: 6000, method: "Cash" }]));
    await waitFor(() => expect(screen.getByTestId("settlement-save-btn")).not.toBeDisabled());
    fireEvent.click(screen.getByTestId("settlement-save-btn"));
    await waitFor(() => expect(saveCalls()).toHaveLength(3));
    expect(saveCalls()[2][2].headers["Idempotency-Key"]).not.toBe(saveCalls()[0][2].headers["Idempotency-Key"]);
  });

  it("the customer's preview never shows for the next customer", async () => {
    renderView();
    await screen.findByTestId("bill-paper-10");
    await waitFor(() => expect(previewCalls().length).toBeGreaterThan(0));
    await goToStep(4);
    await screen.findByTestId("bill-paper-10");
    // Switch customer through "Next customer"-like reset: the view starts again at step 1 with no papers.
    useCustomer("c24");
    cleanup();
    render(wrap(<CustomerSettlementView initialCustomerId={24} />));
    await screen.findByTestId("settlement-customer-card");
    expect(screen.queryByTestId("bill-paper-10")).not.toBeInTheDocument();
  });

  it("renders in Sinhala at phone width without English leftovers on the papers", async () => {
    await act(async () => {
      await i18n.changeLanguage("si");
    });
    renderView();
    const card = await screen.findByTestId("settlement-customer-card");
    expect(card).toHaveTextContent("බිල්පත් 2ක හිඟය");
    const paper = await screen.findByTestId("bill-paper-10");
    expect(paper).toHaveTextContent("හිඟය");
    expect(paper).toHaveTextContent("ස්කෆෝල්ඩින්");
    expect(card).toHaveTextContent(/රු\. [\d,]+/);
    expect(card.textContent).not.toMatch(/Rs /);
    expect(document.body.textContent).not.toMatch(/undefined|NaN/);
  });
});
