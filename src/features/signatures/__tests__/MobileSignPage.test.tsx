import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import "@/i18n";
import i18n from "@/i18n";

const request = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({ api: { request } }));

import { MobileSignPage } from "../components/MobileSignPage";

const session = {
  status: "PENDING",
  checkpoint: "EQUIPMENT_DISPATCHED",
  invoice: { invoice_id: 9, invoice_number: "INV-9", total_amount: 100, amount_paid: 0, deposit_held: 0, customer_name: null },
  tenant: { business_display_name: "Shop", logo_url: null, primary_color: "#d97706", secondary_color: "#111111" },
  terms: { markdown: "Rules", version: 1 },
  required_roles: ["CUSTOMER", "WITNESS"],
  captured_roles: [],
  pending_roles: ["CUSTOMER", "WITNESS"],
  operator_saved_signature: null,
  expires_at: "2026-12-30T11:00:00.000Z",
};
const signed = { status: "success", data: { signature_id: 1, role: "CUSTOMER", status: "PARTIAL", captured_roles: ["CUSTOMER"], pending_roles: ["WITNESS"], all_captured: false } };
let post: Mock<(body: unknown) => Promise<unknown>>;
const lineDropped = () => Object.assign(new Error("Network Error"), { status: undefined });

beforeEach(async () => {
  await i18n.changeLanguage("en");
  HTMLCanvasElement.prototype.getContext = (() => null) as any;
  HTMLCanvasElement.prototype.toDataURL = () => "data:image/png;base64,AAAA";
  HTMLElement.prototype.setPointerCapture = () => {};
  (globalThis as any).ResizeObserver ??= class {
    observe() {}
    disconnect() {}
  };
  post = vi.fn(async () => signed as unknown);
  request.mockReset().mockImplementation((c: any) => (c.method === "POST" ? post(c.data) : Promise.resolve({ status: "success", data: session })));
});

const open = async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MobileSignPage token="tok-1234567890" />
    </QueryClientProvider>,
  );
  return screen.findByRole("button", { name: "Submit signature" });
};
const fillIn = () => {
  const canvas = document.querySelector("canvas")!;
  fireEvent.pointerDown(canvas, { pointerId: 1, clientX: 50, clientY: 50 });
  fireEvent.pointerMove(canvas, { pointerId: 1, clientX: 80, clientY: 90 });
  fireEvent.pointerUp(canvas, { pointerId: 1 });
  fireEvent.change(screen.getByPlaceholderText("Your full name"), { target: { value: "Kasun" } });
  fireEvent.click(screen.getByRole("checkbox"));
};

describe("signing after scanning the code", () => {
  it("says what is missing when Submit is pressed too early", async () => {
    fireEvent.click(await open());
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(post).not.toHaveBeenCalled();
  });

  it("moves to the next person on the first press, without asking the server again", async () => {
    const button = await open();
    fillIn();
    const asked = request.mock.calls.length;
    fireEvent.click(button);
    await waitFor(() => expect(screen.queryByRole("button", { name: /^Customer$/ })).toBeNull());
    expect(screen.getByRole("button", { name: /Witness/ })).toBeTruthy();
    expect(post).toHaveBeenCalledTimes(1);
    expect(request.mock.calls.length).toBe(asked + 1);
  });

  it("sends again by itself when the line drops, and accepts 'already signed'", async () => {
    post.mockRejectedValueOnce(lineDropped()).mockRejectedValueOnce(Object.assign(new Error("CUSTOMER has already signed"), { status: 409 }));
    const button = await open();
    fillIn();
    await act(async () => fireEvent.click(button));
    await waitFor(() => expect(screen.getByText(/signature captured/i)).toBeTruthy(), { timeout: 4000 });
    expect(post).toHaveBeenCalledTimes(2);
  });

  it("shows the server's own refusal once, with no repeats", async () => {
    post.mockRejectedValue(Object.assign(new Error("This session is cancelled."), { status: 410 }));
    const button = await open();
    fillIn();
    fireEvent.click(button);
    expect(await screen.findByText("This session is cancelled.")).toBeTruthy();
    expect(post).toHaveBeenCalledTimes(1);
  });
});
