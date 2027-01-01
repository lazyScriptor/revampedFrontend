import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const calls = vi.hoisted(() => ({ get: [] as string[], post: [] as [string, any, any][] }));
vi.mock("@/lib/api", () => ({
  api: {
    get: async (url: string) => {
      calls.get.push(url);
      return { data: { enabled: true, is_admin: true, support: false, staff_can_ask: true, can_ask: true, unread: 0, upgrade_pending: false, questions: [], balance: { month: "2027-01", allowance: 1000, extra: 0, held: 0, used: 0, left: 40 }, kinds: [{ id: "how_to", name_en: "", name_si: "", cost: 20 }, { id: "check", name_en: "", name_si: "", cost: 50 }, { id: "fault", name_en: "", name_si: "", cost: 0 }] } };
    },
    post: async (url: string, body?: any, config?: any) => {
      calls.post.push([url, body, config]);
      return { data: {} };
    },
    put: async () => ({ data: {} }),
  },
}));
vi.mock("@tanstack/react-router", () => ({ useLocation: ({ select }: any) => select({ pathname: "/locker" }), useNavigate: () => vi.fn() }));

import { useAuthStore } from "@/stores/useAuthStore";
import { FeatureGate } from "@/features/plan/usePlan";
import { AskPanel } from "@/features/ask/AskPanel";
import { useAskStore } from "@/features/ask/useAskStore";
import { LOCKED_SCREENS, lockedFor } from "@/features/locked/screens";

const plan = (off: string[], hidden: string[] = []) => ({
  tier: "Basic",
  limits: {},
  features: Object.fromEntries([
    ...LOCKED_SCREENS.map((s) => [s.feature, !off.includes(s.feature)]),
    ...LOCKED_SCREENS.map((s) => [`locked.${s.id}`, !hidden.includes(s.id)]),
    ["ask_geargrid", true],
  ]),
});
const signIn = (topAdmin: boolean, p = plan(LOCKED_SCREENS.map((s) => s.feature))) =>
  useAuthStore.setState({ isAuthenticated: true, user: { id: 1, roles: [], permissions: [], plan: p, topAdmin } } as any);
const wrap = (ui: React.ReactNode) => <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>;

const RealPage = vi.fn(() => <p>the real page</p>);

beforeEach(() => {
  calls.get.length = 0;
  calls.post.length = 0;
  RealPage.mockClear();
  useAskStore.setState({ open: false, topic: null });
});

describe("locked screens", () => {
  it.each(LOCKED_SCREENS)("$id: the top admin sees an example, and the screen's own page is never started", async (def) => {
    signIn(true);
    render(wrap(<FeatureGate feature={def.feature}><RealPage /></FeatureGate>));
    expect(await screen.findByTestId(`locked-${def.id}`)).toBeInTheDocument();
    expect(screen.getByTestId(`art-${def.id}`).children.length).toBeGreaterThan(3);
    expect(screen.getByText("Example")).toBeInTheDocument();
    expect(RealPage).not.toHaveBeenCalled();
    await waitFor(() => expect(calls.get.length).toBeGreaterThan(0));
    // Only the help box is asked anything: nothing of the locked screen's own data.
    expect(new Set(calls.get)).toEqual(new Set(["/ask"]));
    expect(screen.getByTestId(`locked-${def.id}`).querySelectorAll("button")).toHaveLength(2);
  });

  it("staff see the plain card, as before", () => {
    signIn(false);
    render(wrap(<FeatureGate feature="cash_locker"><RealPage /></FeatureGate>));
    expect(screen.getByText("Not included in your plan")).toBeInTheDocument();
    expect(screen.queryByTestId("locked-cash_locker")).toBeNull();
    expect(calls.get).toEqual([]);
  });

  it("the console decides which are shown, and a screen the shop has is never listed", () => {
    const p = plan(["cash_locker", "maintenance"], ["maintenance"]);
    expect(lockedFor(p, true).map((s) => s.id)).toEqual(["cash_locker"]);
    expect(lockedFor(p, false)).toEqual([]);
    expect(lockedFor(undefined, true)).toEqual([]);
  });

  it("Get Enterprise sends one request, Ask GearGrid opens the box about that screen", async () => {
    signIn(true);
    render(wrap(<FeatureGate feature="cash_locker"><RealPage /></FeatureGate>));
    fireEvent.click(await screen.findByRole("button", { name: /Ask GearGrid/ }));
    expect(useAskStore.getState()).toMatchObject({ open: true, topic: "cash_locker" });
    expect(await screen.findByText("from 20 credits")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Get Enterprise/ }));
    await waitFor(() => expect(calls.post).toEqual([["/ask/upgrade", { topic: "cash_locker", screen: "/locker" }, undefined]]));
    expect(await screen.findByRole("button", { name: /Sent to GearGrid/ })).toBeDisabled();
  });
});

describe("the question box", () => {
  it("shows the price, stops one that costs more than is left, and sends a free one with a key", async () => {
    signIn(true, plan([]));
    useAskStore.setState({ open: true, topic: null });
    render(wrap(<AskPanel />));
    fireEvent.click(await screen.findByTestId("ask-kind-check"));
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Where is my drill?" } });
    expect(screen.getByTestId("ask-price")).toHaveTextContent("Costs 50, you have 40 left");
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    fireEvent.click(screen.getByTestId("ask-kind-fault"));
    const send = screen.getByRole("button", { name: "Send" });
    fireEvent.click(send);
    fireEvent.click(send);
    await waitFor(() => expect(calls.post).toHaveLength(1));
    const [url, body, config] = calls.post[0];
    expect(url).toBe("/ask/questions");
    expect(body).toMatchObject({ kind: "fault", body: "Where is my drill?", expected_cost: 0 });
    expect(body).not.toHaveProperty("tenant_id");
    expect(config.headers["Idempotency-Key"]).toMatch(/.{8,}/);
  });
});
