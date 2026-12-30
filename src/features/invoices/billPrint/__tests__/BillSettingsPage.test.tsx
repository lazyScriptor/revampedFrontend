import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@mui/material/styles";
import { beforeEach, describe, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import en from "@/i18n/locales/en.json";
import si from "@/i18n/locales/si.json";

const api = vi.hoisted(() => ({ get: vi.fn(), put: vi.fn() }));
vi.mock("@/lib/api", () => ({ api: { get: (...a: any[]) => api.get(...a), put: (...a: any[]) => api.put(...a), post: vi.fn() } }));
vi.mock("@/features/signatures/hooks/useSignatures", () => ({ useInvoiceSignatures: () => ({ data: { signatures: [] }, isFetching: false }) }));
const agent = vi.hoisted(() => ({ health: vi.fn() }));
vi.mock("../../utils/thermalPrint", async (orig) => ({ ...(await orig<any>()), checkPrintAgent: () => agent.health() }));

import { createAppTheme } from "@/app/theme";
import { useAuthStore } from "@/stores/useAuthStore";
import BillSettingsPage from "../../pages/BillSettingsPage";

const DEFAULTS = { design: "classic", language: "si", paper: "80mm", density: "standard", terms: true, barcode: false, idStatus: false };
let saved: any;
const mount = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider theme={createAppTheme()}>
        <BillSettingsPage />
      </ThemeProvider>
    </QueryClientProvider>,
  );
const example = () => screen.getByTestId("bill-example").textContent ?? "";
const chosen = (id: string) => screen.getByTestId(id).getAttribute("aria-checked");

beforeEach(async () => {
  await i18n.changeLanguage("en");
  saved = { ...DEFAULTS };
  api.get.mockReset().mockImplementation(async () => ({ data: { bill: { phone: "0110000000", address: "1 Test Road", email: "" }, print: saved } }));
  api.put.mockReset().mockImplementation(async (url: string, body: any) => {
    if (url === "/config/bill") return { data: { bill: body } };
    saved = { ...saved, ...body };
    return { data: { bill: {}, print: saved } };
  });
  agent.health.mockReset().mockResolvedValue({ ok: true, defaultPrinter: "XP-80" });
  useAuthStore.setState({ isAuthenticated: true, user: { first_name: "Nimal", roles: ["Administrator"], permissions: ["config:manage"], configData: { business_display_name: "Shop" } } as any });
});

describe("Settings → Bill", () => {
  it("starts with the detailed Sinhala bill, 80 mm, rules on, no barcode and no ID line", async () => {
    mount();
    await waitFor(() => expect(example()).toContain("1 Test Road"));
    expect(["design-classic", "design-clear", "design-minimal", "language-si", "language-en", "paper-80mm"].map(chosen)).toEqual(["true", "false", "false", "true", "false", "true"]);
    const on = (id: string) => (screen.getByTestId(id) as HTMLInputElement).checked;
    expect([on("show-terms"), on("show-id"), on("show-barcode"), on("small-letters")]).toEqual([true, false, false, false]);
  });

  it("a tap is saved for the shop at once and the example follows", async () => {
    mount();
    await waitFor(() => expect(example()).toContain("1 Test Road"));
    fireEvent.click(screen.getByTestId("design-clear"));
    await waitFor(() => expect(within(screen.getByTestId("bill-example")).getByTestId("clear-bill")).toBeTruthy());
    fireEvent.click(screen.getByTestId("language-en"));
    await waitFor(() => expect(example()).toContain("MACHINES YOU RENTED"));
    await waitFor(() => expect(api.put.mock.calls).toEqual([
      ["/config/bill-print", { design: "clear" }],
      ["/config/bill-print", { language: "en" }],
    ]));
    await waitFor(() => expect(screen.getByTestId("bill-save-status").textContent).toBe("Saved"));
    expect(chosen("design-clear")).toBe("true");
  });

  it("the switches change what the bill shows", async () => {
    saved = { ...DEFAULTS, design: "clear", language: "en" };
    mount();
    await waitFor(() => expect(example()).toContain("RULES"));
    expect(example()).not.toContain("YOUR ID CARD");
    fireEvent.click(screen.getByTestId("show-terms"));
    await waitFor(() => expect(example()).not.toContain("RULES"));
    fireEvent.click(screen.getByTestId("show-id"));
    await waitFor(() => expect(example()).toContain("YOUR ID CARD"));
  });

  it("goes back when the server refuses", async () => {
    api.put.mockRejectedValue(new Error("no"));
    mount();
    await waitFor(() => expect(example()).toContain("1 Test Road"));
    fireEvent.click(screen.getByTestId("design-minimal"));
    await waitFor(() => expect(screen.getByTestId("bill-save-status").textContent).toBe("Not saved. Try again."));
    expect(chosen("design-classic")).toBe("true");
  });

  it("the shop's phone and address are saved and show on the bill", async () => {
    mount();
    await waitFor(() => expect(example()).toContain("1 Test Road"));
    const address = screen.getByDisplayValue("1 Test Road");
    fireEvent.change(address, { target: { value: "2 New Road" } });
    fireEvent.click(screen.getByRole("button", { name: en.invoices.BillDetails.save }));
    await waitFor(() => expect(example()).toContain("2 New Road"));
    expect(api.put).toHaveBeenCalledWith("/config/bill", { phone: "0110000000", address: "2 New Road", email: "" });
  });

  it("says if the printer on this computer is ready, and looks again when asked", async () => {
    agent.health.mockResolvedValueOnce({ ok: false });
    mount();
    expect(await screen.findByText("Not connected")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Check again" }));
    expect(await screen.findByText("XP-80")).toBeTruthy();
  });

  it("has every word in both languages", () => {
    for (const pick of [(d: any) => d.invoices.billPrint, (d: any) => d.receipt.clear]) {
      expect(Object.keys(pick(si)).sort()).toEqual(Object.keys(pick(en)).sort());
      expect(Object.values(pick(si)).every(Boolean)).toBe(true);
    }
  });
});
