import { act, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import i18n from "@/i18n";

const listeners = vi.hoisted(() => new Map<string, Set<(p: any) => void>>());
vi.mock("@/lib/socket", () => ({
  connectSocket: vi.fn(),
  getSocket: () => ({
    on: (e: string, fn: any) => (listeners.get(e) ?? listeners.set(e, new Set()).get(e)!).add(fn),
    off: (e: string, fn: any) => listeners.get(e)?.delete(fn),
  }),
}));
const request = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({ api: { request } }));

import { SignatureCaptureDialog } from "../components/SignatureCaptureDialog";

const say = (event: string, payload: any) => act(() => listeners.get(event)?.forEach((fn) => fn(payload)));
const session = (status: string, captured: string[]) => ({
  status,
  checkpoint: "EQUIPMENT_DISPATCHED",
  invoice: { invoice_id: 9, invoice_number: "INV-9", total_amount: 100, amount_paid: 0, deposit_held: 0, customer_name: null },
  tenant: { business_display_name: "Shop", logo_url: null, primary_color: "#d97706", secondary_color: "#111111" },
  terms: { markdown: "Rules", version: 1 },
  required_roles: ["CUSTOMER", "OPERATOR"],
  captured_roles: captured.map((role) => ({ role, signatory_name: "A", captured_at: "2026-12-30T10:00:00.000Z" })),
  pending_roles: ["CUSTOMER", "OPERATOR"].filter((r) => !captured.includes(r)),
  operator_saved_signature: null,
  expires_at: "2026-12-30T11:00:00.000Z",
});

let onServer = session("PARTIAL", ["OPERATOR"]);
let tellNumber = true;
const onCompleted = vi.fn();

beforeEach(async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  listeners.clear();
  tellNumber = true;
  onCompleted.mockReset();
  onServer = session("PARTIAL", ["OPERATOR"]);
  await i18n.changeLanguage("en");
  request.mockReset().mockImplementation(async ({ method }: any) => ({
    status: "success",
    data:
      method === "POST"
        ? { token: "tok-1234567890", sign_path: "/sign/tok-1234567890", checkpoint: "EQUIPMENT_DISPATCHED", required_roles: ["CUSTOMER", "OPERATOR"], expires_at: "2026-12-30T11:00:00.000Z", ...(tellNumber && { request_id: 31 }), status: "PARTIAL", auto_signed_roles: ["OPERATOR"], pending_roles: ["CUSTOMER"] }
        : onServer,
  }));
});
afterEach(() => vi.useRealTimers());

const open = async () => {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <SignatureCaptureDialog open onClose={vi.fn()} invoiceId={9} checkpoint="EQUIPMENT_DISPATCHED" required_roles={["CUSTOMER", "OPERATOR"]} onCompleted={onCompleted} />
    </QueryClientProvider>,
  );
  await screen.findByText("Waiting…");
};

describe("the counter while the phone signs", () => {
  it("shows the shop's saved signature as signed straight away", async () => {
    await open();
    expect(screen.getAllByText("Signed")).toHaveLength(1);
  });

  it("is done the moment the phone has signed, on the very first message", async () => {
    await open();
    const asked = request.mock.calls.length;
    say("signature:captured", { request_id: 31, invoice_id: 9, role: "CUSTOMER", pending_roles: [] });
    say("signature:all-captured", { request_id: 31, invoice_id: 9 });
    expect(screen.getByText("All signatures captured")).toBeTruthy();
    expect(onCompleted).toHaveBeenCalledTimes(1);
    // It did not have to ask the server.
    expect(request.mock.calls.length).toBe(asked);
  });

  it("is done at once even when the server does not tell the request's number", async () => {
    tellNumber = false;
    await open();
    say("signature:all-captured", { request_id: 31, invoice_id: 9 });
    expect(screen.getByText("All signatures captured")).toBeTruthy();
  });

  it("does not listen to another bill's signatures", async () => {
    await open();
    say("signature:all-captured", { request_id: 30, invoice_id: 8 });
    say("signature:all-captured", { request_id: 29, invoice_id: 9 }); // an earlier try on the same bill
    expect(screen.queryByText("All signatures captured")).toBeNull();
  });

  it("finds out within 2 seconds when no live message comes, and tells it once", async () => {
    await open();
    onServer = session("COMPLETED", ["OPERATOR", "CUSTOMER"]);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_100);
    });
    expect(screen.getByText("All signatures captured")).toBeTruthy();
    say("signature:all-captured", { request_id: 31, invoice_id: 9 });
    expect(onCompleted).toHaveBeenCalledTimes(1);
  });
});
