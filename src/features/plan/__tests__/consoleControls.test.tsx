import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";

import { useAuthStore } from "@/stores/useAuthStore";
import { ModeTabs } from "@/features/invoices/components/newBill/Frame";
import { FeeTiles } from "@/features/invoices/components/newBill/shared";
import { SupportBar } from "@/features/super-admin/components/SupportBar";
import { lookIdFor, useLookId, useLookStore } from "@/features/season/useLook";
import { useIdReader } from "@/features/customers/photos/idReader.api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import en from "@/i18n/locales/en.json";
import si from "@/i18n/locales/si.json";

const shop = (off: string[], more = {}) =>
  useAuthStore.setState({ user: { id: 1, roles: ["Admin"], permissions: [], plan: { tier: "Basic", features: Object.fromEntries(off.map((k) => [k, false])), limits: {} }, ...more } } as any);
const fees = (transport = 0, discount = 0) => <FeeTiles transport={transport} discount={discount} onChange={() => {}} reason={null} onReasonChange={() => {}} reasonMissing={false} />;

beforeEach(() => shop([]));

describe("parts the console can switch off", () => {
  it("everything shows while it is on", () => {
    render(<><ModeTabs mode="dispatch" onChange={() => {}} />{fees()}</>);
    expect(screen.getByTestId("invoices-mode-settle")).toBeTruthy();
    expect(screen.getByTestId("fee-discount")).toBeTruthy();
    expect(screen.getByTestId("fee-transport")).toBeTruthy();
  });
  it("Settle, discount and transport go when they are off", () => {
    shop(["invoices.settle", "invoices.discount", "invoices.transport"]);
    render(<><ModeTabs mode="dispatch" onChange={() => {}} />{fees()}</>);
    expect(screen.queryByTestId("invoices-mode-settle")).toBeNull();
    expect(screen.queryByTestId("fee-discount")).toBeNull();
    expect(screen.queryByTestId("fee-transport")).toBeNull();
  });
  it("a discount already there still shows, so it can be taken away", () => {
    shop(["invoices.discount"]);
    render(fees(0, 500));
    expect(screen.getByTestId("fee-discount")).toBeTruthy();
  });
  it("festival looks off means the original look, whatever was chosen before", () => {
    useLookStore.setState({ choice: "night" });
    const Show = () => <p>{useLookId()}</p>;
    const { unmount } = render(<Show />);
    expect(screen.getByText("night")).toBeTruthy();
    unmount();
    shop(["settings.festive"]);
    render(<Show />);
    expect(screen.getByText(lookIdFor("original", "2027-03-01"))).toBeTruthy();
    useLookStore.setState({ choice: null });
  });
  it("card reading off gives no reader, even one remembered from before", () => {
    const client = new QueryClient();
    client.setQueryData(["id-reader"], { mode: "on" });
    const Show = () => <p>{useIdReader().data?.mode ?? "none"}</p>;
    shop(["customers.id_reading"]);
    render(<QueryClientProvider client={client}><Show /></QueryClientProvider>);
    expect(screen.getByText("none")).toBeTruthy();
  });
});

describe("super admin", () => {
  it("the bar with Leave is only there when GearGrid opened the shop", () => {
    const { rerender } = render(<SupportBar />);
    expect(screen.queryByTestId("support-bar")).toBeNull();
    shop([], { support: { shop: "Test shop" } });
    rerender(<SupportBar />);
    expect(screen.getByTestId("support-bar")).toBeTruthy();
  });
  it("the shops' login page only links to the console, and fills in nobody's password", () => {
    const page = readFileSync("src/routes/login.tsx", "utf8");
    expect(page.match(/super-admin[^"]*/gi)).toEqual(["super-admin/login"]);
    expect(page).toMatch(/password: ""/);
    expect(page).not.toMatch(/setValue|@1234/);
  });
  it("every option has a name and a line of help in both languages", () => {
    for (const words of [en, si] as any[]) {
      const { features, featureHelp } = words.superAdmin.plans;
      expect(Object.keys(features).sort()).toEqual(Object.keys(featureHelp).sort());
    }
    expect(Object.keys((en as any).superAdmin.plans.features).sort()).toEqual(Object.keys((si as any).superAdmin.plans.features).sort());
  });
});
