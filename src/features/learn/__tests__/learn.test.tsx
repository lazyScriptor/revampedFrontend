import { existsSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

import en from "@/i18n/locales/en.json";
import si from "@/i18n/locales/si.json";
import { useAuthStore } from "@/stores/useAuthStore";
import { GROUPS, GUIDES, stopOfBill } from "../guides";
import { SHOTS } from "../Picture";
import { placeStops } from "../RoadMap";
import { guideFor, useLearn } from "../useLearn";
import LearnWindow from "../LearnWindow";

let here = { pathname: "/invoices", search: {} as { mode?: string } };
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<object>()),
  useLocation: ({ select }: { select: (l: typeof here) => unknown }) => select(here),
}));

const word = (pack: unknown, key: string) => key.split(".").reduce<any>((o, k) => o?.[k], pack);
const blocks = GUIDES.flatMap((g) => g.lessons.flatMap((l) => l.blocks.map((block) => ({ where: `${g.id}/${l.id}`, block }))));

/** Every [Sinhala, English] pair anywhere in the guides. */
const texts = (() => {
  const out: [string, string][] = [];
  const walk = (x: unknown) => {
    if (Array.isArray(x) && x.length === 2 && x.every((v) => typeof v === "string") && !x.some((v) => /^[a-z]+\.[a-z_]+$/.test(v))) out.push(x as [string, string]);
    else if (x && typeof x === "object") Object.values(x).forEach(walk);
  };
  walk(GUIDES);
  return out;
})();

describe("the lessons", () => {
  it("are written in both languages, Sinhala first", () => {
    expect(texts.length).toBeGreaterThan(200);
    for (const [s, e] of texts) {
      expect(e.trim(), s).not.toBe("");
      expect(e, s).not.toMatch(/[\u0D80-\u0DFF]/);
      if (/[a-z]/i.test(e.replace(/\[\[.*?\]\]/g, "").replace(/Rs\./, ""))) expect(s, e).toMatch(/[\u0D80-\u0DFF]/);
    }
  });

  it("name only buttons the app has, the same ones in both languages", () => {
    for (const pair of texts) {
      const [s, e] = pair.map((t) => [...t.matchAll(/\[\[(.+?)\]\]/g)].map((m) => m[1]).sort());
      expect(s, pair[1]).toEqual(e);
      for (const key of s) for (const pack of [si, en]) {
        expect(typeof word(pack, key), key).toBe("string");
        expect(word(pack, key), key).not.toContain("{{");
      }
    }
  });

  it("use pictures that exist, with every number on a real spot", () => {
    for (const { where, block } of blocks) {
      if (block.kind !== "picture") continue;
      for (const lang of ["si", "en"] as const) {
        expect(existsSync(`public/learn/${lang}/${block.shot}.webp`), `${where} ${lang} ${block.shot}`).toBe(true);
        for (const step of block.steps ?? []) if (step.mark) expect(SHOTS[lang][block.shot].marks[step.mark - 1], `${where} ${block.shot} ${step.mark}`).toBeTruthy();
      }
    }
  });

  it("are all reachable from a road whose stops open a real lesson", () => {
    for (const g of GUIDES) {
      const ids = g.lessons.map((l) => l.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const s of g.stations) expect(ids, `${g.id} ${s.lesson}`).toContain(s.lesson);
    }
  });
});

describe("which guide opens", () => {
  it("follows the screen", () => {
    expect(guideFor("/invoices")).toBe("new");
    expect(guideFor("/invoices", "dispatch")).toBe("new");
    expect(guideFor("/invoices", "manage")).toBe("bills");
    expect(guideFor("/invoices/", "settle")).toBe("settle");
    expect(guideFor("/locker")).toBe("cash");
    for (const path of ["/dashboard", "/activity"]) expect(guideFor(path)).toBe("daily");
    for (const path of ["/equipment", "/customers/", "/admin/users", "/settings/bill"]) expect(guideFor(path)).toBe("start");
    expect(guideFor("/reports")).toBeNull();
  });

  it("puts every guide in one row of tabs", () => {
    expect(GROUPS.flat().sort()).toEqual(GUIDES.map((g) => g.id).sort());
  });

  it("knows how far the half-made bill is", () => {
    const line = (track_overdue: boolean) => ({ kind: "rental", track_overdue });
    expect(stopOfBill({ selectedCustomer: null, lines: [line(true)] }, true)).toBe("find");
    expect(stopOfBill({ selectedCustomer: { status: "Blacklisted" }, lines: [] }, true)).toBe("find");
    expect(stopOfBill({ selectedCustomer: {}, lines: [] }, true)).toBe("pick");
    expect(stopOfBill({ selectedCustomer: {}, lines: [line(true), line(false)] }, true)).toBe("day");
    expect(stopOfBill({ selectedCustomer: {}, lines: [line(false)] }, false)).toBe("money");
    expect(stopOfBill({ selectedCustomer: {}, lines: [line(true)] }, true)).toBe("money");
  });

  it("keeps every stop inside the drawing, whatever the plan leaves out", () => {
    for (const tall of [true, false]) for (let n = 2; n <= 8; n++) {
      const { points, width, height } = placeStops(n, tall);
      expect(points).toHaveLength(n);
      for (const [x, y] of points) {
        expect(x).toBeGreaterThan(50);
        expect(x).toBeLessThan(width - 50);
        expect(y).toBeLessThan(height - 50);
      }
    }
  });
});

describe("the window", () => {
  const plan = (features: Record<string, boolean>, rights?: string[]) =>
    useAuthStore.setState({ user: { plan: { features } } as any, hasPermission: (code: string) => !rights || rights.includes(code) });
  beforeEach(() => {
    here = { pathname: "/invoices", search: {} };
    useLearn.setState({ open: true, lang: null, seen: [], at: {} });
    plan({});
  });

  it("starts in Sinhala on the road, and a stop opens its lesson", () => {
    render(<LearnWindow />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("අලුත් බිලක් දාන හැටි");
    expect(screen.getByTestId("stop-find")).toHaveAttribute("aria-current", "step");
    fireEvent.click(screen.getByTestId("stop-pick"));
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("මැෂින් තෝරමු");
  });

  it("switches to English and remembers it", () => {
    render(<LearnWindow />);
    fireEvent.click(screen.getByTestId("learn-lang-en"));
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("How to make a new bill");
    expect(useLearn.getState().lang).toBe("en");
  });

  it("walks every page of every guide to the end", () => {
    const bills = (mode: string) => ({ pathname: "/invoices", search: { mode } });
    for (const [at, count] of [[bills("dispatch"), 17], [bills("manage"), 11], [bills("settle"), 5], [{ pathname: "/equipment", search: {} }, 9], [{ pathname: "/locker", search: {} }, 5], [{ pathname: "/activity", search: {} }, 4]] as const) {
      here = at;
      useLearn.setState({ open: true });
      const { unmount } = render(<LearnWindow />);
      for (let i = 0; i < count; i++) {
        fireEvent.click(screen.getByTestId("learn-next"));
        expect(screen.getByRole("heading", { level: 3 })).toBeInTheDocument();
      }
      fireEvent.click(screen.getByTestId("learn-next"));
      expect(useLearn.getState().open).toBe(false);
      unmount();
    }
  }, 30000);

  it("leaves out what the shop's plan doesn't have", () => {
    plan({ "invoices.settle": false, "invoices.hardware": false, "invoices.held_id": false });
    render(<LearnWindow />);
    expect(screen.queryByTestId("guide-settle")).toBeNull();
    expect(screen.queryByTestId("lesson-hardware")).toBeNull();
    expect(screen.queryByTestId("stop-kept")).toBeNull();
    expect(screen.getByTestId("lesson-find")).toBeInTheDocument();
  });

  it("lights up the spot of a pressed number, and answers the question", () => {
    useLearn.setState({ at: { new: "find" } });
    render(<LearnWindow />);
    const step = screen.getByTestId("learn-step-2");
    fireEvent.click(step);
    expect(step).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByTestId("quiz-wrong"));
    expect(screen.getByRole("status")).toHaveTextContent("ආයෙත් බලමු");
    fireEvent.click(screen.getByTestId("quiz-right"));
    expect(screen.getByRole("status")).toHaveTextContent("නියමයි");
  });

  it("offers the bill guides on a screen without its own", () => {
    here = { pathname: "/reports", search: {} };
    render(<LearnWindow />);
    expect(screen.getByTestId("learn-page")).toHaveTextContent("පාඩමක් තාම නෑ");
    act(() => screen.getByTestId("pick-bills").click());
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("බිල්පත් බලන හැටි");
  });

  it("marks the stop of the screen that is open on the start road", () => {
    here = { pathname: "/admin/users", search: {} };
    render(<LearnWindow />);
    expect(screen.getByTestId("stop-staff")).toHaveAttribute("aria-current", "step");
  });

  it("goes to the list of every guide and into another one", () => {
    render(<LearnWindow />);
    expect(screen.queryByTestId("guide-cash")).toBeNull();
    fireEvent.click(screen.getByTestId("guide-all"));
    fireEvent.click(screen.getByTestId("pick-cash"));
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("ලොකරයේ සල්ලි ගණන් කරමු");
    expect(screen.getByTestId("guide-daily")).toBeInTheDocument();
  });

  it("keeps the owner's guides from a cashier, also on the owner's screens", () => {
    plan({}, ["locker:count", "invoice:view"]);
    here = { pathname: "/dashboard", search: {} };
    render(<LearnWindow />);
    for (const id of ["new", "bills", "settle", "cash"]) expect(screen.getByTestId(`pick-${id}`)).toBeInTheDocument();
    for (const id of ["start", "daily"]) expect(screen.queryByTestId(`pick-${id}`)).toBeNull();
  });

  it("leaves the locker and the daily check out of a plan without them", () => {
    plan({ cash_locker: false, activity: false });
    here = { pathname: "/locker", search: {} };
    render(<LearnWindow />);
    for (const id of ["cash", "daily"]) expect(screen.queryByTestId(`pick-${id}`)).toBeNull();
    expect(screen.getByTestId("pick-start")).toBeInTheDocument();
  });

  it("tells why settling is needed before its road, and only there", () => {
    here = { pathname: "/invoices", search: { mode: "settle" } };
    const { unmount } = render(<LearnWindow />);
    expect(screen.getByTestId("why-story")).toHaveTextContent("සුනිල්ගේ කතාව");
    expect(screen.getByTestId("why-story")).toHaveTextContent("15,000");
    unmount();
    here = { pathname: "/invoices", search: { mode: "manage" } };
    render(<LearnWindow />);
    expect(screen.queryByTestId("why-story")).toBeNull();
  });
});
