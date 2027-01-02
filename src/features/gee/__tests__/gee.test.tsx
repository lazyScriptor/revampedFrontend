import { MenuList } from "@mui/material";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { AfterGiveDialog } from "@/features/invoices/components/newBill/dialogs";
import { useAuthStore } from "@/stores/useAuthStore";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Gee } from "../Gee";
import { GeeMenuItem } from "../GeeMenuItem";
import { Gee as Live } from "../mascot.js";
import VIEWS from "../views.json";
import { useGeeStore } from "../useGee";
import { existsSync } from "node:fs";

const plan = (features: Record<string, boolean>) => useAuthStore.setState({ user: { plan: { features } } as any });
const motion = (reduced: boolean) => vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduced && query.includes("reduced-motion"), media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));

beforeEach(() => {
  useGeeStore.setState({ shown: true });
  useAuthStore.setState({ user: null });
  motion(false);
});
afterEach(() => vi.unstubAllGlobals());

describe("Gee", () => {
  it("has a picture for every pose", () => {
    for (const pose of Object.keys(VIEWS)) expect(existsSync(`public/gee/${pose}.svg`), pose).toBe(true);
  });

  it("is a still picture unless asked to move, and can't be pressed", () => {
    const { container } = render(<Gee pose="paid" size={40} />);
    expect(container.querySelector("img")?.getAttribute("src")).toBe("/gee/paid.svg");
    expect(container.querySelector("svg")).toBeNull();
    expect(screen.getByTestId("gee-paid").style.pointerEvents).toBe("none");
  });

  it("moves for the time given, then stands still", async () => {
    const stop = vi.spyOn(Live.prototype, "stop");
    const { container } = render(<Gee pose="back" size={40} play={0.05} />);
    await waitFor(() => expect(container.querySelector("svg")).not.toBeNull());
    expect(stop).not.toHaveBeenCalled();
    await waitFor(() => expect(stop).toHaveBeenCalled());
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("stops when his place goes away", async () => {
    const stop = vi.spyOn(Live.prototype, "stop");
    const { container, unmount } = render(<Gee pose="loading" size={60} play={Infinity} />);
    await waitFor(() => expect(container.querySelector("svg")).not.toBeNull());
    stop.mockClear();
    unmount();
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("stays still for people who asked their computer for less movement", async () => {
    motion(true);
    const { container } = render(<Gee pose="back" size={40} play={1} />);
    await act(() => new Promise((r) => setTimeout(r, 60)));
    expect(container.querySelector("svg")).toBeNull();
  });

  it("gives his place back when the person switches him off in the menu", () => {
    render(<><MenuList><GeeMenuItem /></MenuList><Gee pose="paid" size={40} off={<b>tick</b>} /></>);
    fireEvent.click(screen.getByRole("menuitemcheckbox"));
    expect(screen.queryByTestId("gee-paid")).toBeNull();
    expect(screen.getByText("tick")).toBeTruthy();
    fireEvent.click(screen.getByRole("menuitemcheckbox"));
    expect(screen.getByTestId("gee-paid")).toBeTruthy();
  });

  it("is gone, with his menu line, when the console has him off for the shop", () => {
    plan({ "settings.gee": false });
    render(<><MenuList><GeeMenuItem /></MenuList><Gee pose="paid" size={40} off={<b>tick</b>} /></>);
    expect(screen.queryByRole("menuitemcheckbox")).toBeNull();
    expect(screen.getByText("tick")).toBeTruthy();
  });

  it("carries the machine to the customer when a bill is given", () => {
    const bill = { invoice_id: 5, bill_kind: "rental", total_amount: 1500, Customer: { customer_id: 1, first_name: "Test" }, InvoiceLines: [{ borrow_quantity: 1, Equipment: { equipment_name: "Grinder" } }] };
    render(<QueryClientProvider client={new QueryClient()}><AfterGiveDialog open onClose={() => {}} invoice={bill} /></QueryClientProvider>);
    expect(screen.getByTestId("gee-out")).toBeTruthy();
  });
});
