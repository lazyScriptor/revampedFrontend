import { act, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";

const state = vi.hoisted(() => ({ print: vi.fn(), get: vi.fn(), share: vi.fn(), phone: false, signatures: { data: { signatures: [] as any[] }, isFetching: false } }));
vi.mock("@/features/invoices/hooks/useInvoiceHooks", () => ({ handlePrintInvoice: (...a: any[]) => state.print(...a) }));
vi.mock("@/lib/api", () => ({ api: { get: (...a: any[]) => state.get(...a), put: vi.fn() } }));
vi.mock("@/features/signatures/hooks/useSignatures", () => ({ useInvoiceSignatures: () => state.signatures }));
vi.mock("@/features/phone-assistant/lib/nativeBridge", async (orig) => ({ ...(await orig<any>()), isNativePhoneApp: () => state.phone }));
vi.mock("@/features/phone-assistant/lib/sharePdf", () => ({ shareElementAsPdf: (...a: any[]) => state.share(...a) }));

import { useAuthStore } from "@/stores/useAuthStore";
import { BillPrintHost } from "../BillPrintHost";
import { sampleBill } from "../sampleBill";
import { useBillPrintStore } from "../useBillPrint";

const bill = (over: Record<string, unknown> = {}) => ({ ...sampleBill(), invoice_id: 1042, ...over });
const answer = (print: Record<string, unknown> = {}) => ({ data: { bill: { phone: "0110000000", address: "1 Test Road", email: "" }, print } });
let paper = "";

const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <BillPrintHost />
    </QueryClientProvider>,
  );
const press = (what: any) => {
  let taken = false;
  act(() => {
    taken = useBillPrintStore.getState().print(what);
  });
  return taken;
};

beforeEach(async () => {
  await i18n.changeLanguage("en");
  paper = "";
  state.phone = false;
  state.signatures = { data: { signatures: [] }, isFetching: false };
  state.get.mockReset().mockResolvedValue(answer());
  state.share.mockReset().mockResolvedValue(true);
  state.print.mockReset().mockImplementation(async (id: string) => {
    paper = document.getElementById(id)?.textContent ?? "";
    return { method: "direct", printer: "XP-80", jobId: "1", heightMm: 120 };
  });
  useBillPrintStore.setState({ queue: [], printed: null });
  useAuthStore.setState({ isAuthenticated: true, user: { first_name: "Nimal", configData: { business_display_name: "Shop" } } as any });
});
afterEach(() => vi.useRealTimers());

describe("the print button", () => {
  it("prints at once with the shop's defaults: detailed, Sinhala, 80 mm, no barcode", async () => {
    mount();
    press({ invoice: bill() });
    await screen.findByText("Bill 1042 printed");
    expect(state.print).toHaveBeenCalledTimes(1);
    const [id, options] = state.print.mock.calls[0];
    expect(id).toMatch(/^bill-print-/);
    expect(options).toMatchObject({ invoiceId: 1042, paperWidth: "80mm" });
    expect(paper).toContain("යන්ත්‍රෝපකරණ");
    expect(paper).toContain("1 Test Road");
    expect(paper).not.toMatch(/RENTAL BILL|\*INV/);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("uses what the shop chose in Settings, not what this computer knew at sign-in", async () => {
    state.get.mockResolvedValue(answer({ language: "en", design: "clear", paper: "58mm" }));
    mount();
    press({ invoice: bill() });
    await screen.findByText("Bill 1042 printed");
    expect(paper).toContain("MACHINES YOU RENTED");
    expect(state.print.mock.calls[0][1].paperWidth).toBe("58mm");
  });

  it("two quick presses print one bill; two different bills both print, one after the other", async () => {
    mount();
    expect(press({ invoice: bill() })).toBe(true);
    expect(press({ invoice: bill() })).toBe(false);
    expect(press({ invoice: bill({ invoice_id: 1043 }) })).toBe(true);
    await waitFor(() => expect(state.print).toHaveBeenCalledTimes(2));
    expect(state.print.mock.calls.map((c) => c[1].invoiceId)).toEqual([1042, 1043]);
    await waitFor(() => expect(useBillPrintStore.getState().queue).toHaveLength(0));
    expect(press({ invoice: bill({ invoice_id: 1043 }) })).toBe(false); // it has only just come out
    expect(state.print).toHaveBeenCalledTimes(2);
  });

  it("says so when the bill printer did not answer and the browser window opened instead", async () => {
    state.print.mockResolvedValue({ method: "dialog", reason: "printer not found" });
    mount();
    press({ invoice: bill() });
    expect(await screen.findByText(/The bill printer is not working/)).toBeTruthy();
    expect(press({ invoice: bill() })).toBe(true); // may be tried again straight away
  });

  it("A4 always uses the browser window, so nothing is said to be wrong", async () => {
    state.get.mockResolvedValue(answer({ paper: "a4" }));
    state.print.mockResolvedValue({ method: "dialog", reason: "A4" });
    mount();
    press({ invoice: bill() });
    await waitFor(() => expect(useBillPrintStore.getState().queue).toHaveLength(0));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("a print that breaks says so and does not block the next bill", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    state.print.mockRejectedValueOnce(new Error("boom"));
    mount();
    press({ invoice: bill() });
    expect(await screen.findByText("The bill did not print. Try again.")).toBeTruthy();
    press({ invoice: bill() });
    await screen.findByText("Bill 1042 printed");
  });

  it("waits for the signatures, but never longer than a moment", async () => {
    vi.useFakeTimers();
    state.signatures = { data: undefined as any, isFetching: true };
    mount();
    press({ invoice: bill() });
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(state.print).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(600));
    expect(state.print).toHaveBeenCalledTimes(1);
  });

  it("prints a note for one bill only", async () => {
    mount();
    press({ invoice: bill(), note: "Gate 3" });
    await screen.findByText("Bill 1042 printed");
    expect(paper).toContain("Gate 3");
  });

  it("still prints when the server cannot be reached", async () => {
    state.get.mockRejectedValue(new Error("offline"));
    mount();
    press({ invoice: bill() });
    await waitFor(() => expect(state.print).toHaveBeenCalledTimes(1), { timeout: 4000 });
    expect(paper).toContain("යන්ත්‍රෝපකරණ");
  });

  it("does not wait for signatures the server fails to send", async () => {
    state.signatures = { data: undefined as any, isFetching: true, failureCount: 1 } as any;
    const from = Date.now();
    mount();
    press({ invoice: bill() });
    await waitFor(() => expect(state.print).toHaveBeenCalledTimes(1));
    expect(Date.now() - from).toBeLessThan(1000);
  });

  it("the phone app hands over a PDF instead", async () => {
    state.phone = true;
    mount();
    press({ invoice: bill() });
    expect(await screen.findByText("PDF is ready to send")).toBeTruthy();
    expect(state.share.mock.calls[0][1]).toBe("invoice-1042.pdf");
    expect(state.print).not.toHaveBeenCalled();
  });
});
