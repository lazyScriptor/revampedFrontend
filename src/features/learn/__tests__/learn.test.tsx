import { existsSync, readdirSync, readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

import en from "@/i18n/locales/en.json";
import si from "@/i18n/locales/si.json";
import { useAuthStore } from "@/stores/useAuthStore";
import { GROUPS, GUIDES, guideFor, stopOfBill } from "../guides";
import { NO_GUIDE } from "../guides/noGuide";
import { SHOTS } from "../Picture";
import { placeStops } from "../RoadMap";
import { useLearn } from "../useLearn";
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
  const at = (path: string, mode?: string, guides = GUIDES) => guideFor(guides, path, mode ? { mode } : {});

  it("follows the screen", () => {
    expect(at("/invoices")?.id).toBe("new");
    expect(at("/invoices", "dispatch")?.id).toBe("new");
    expect(at("/invoices", "manage")?.id).toBe("bills");
    expect(at("/invoices/", "settle")?.id).toBe("settle");
    expect(at("/locker")?.id).toBe("cash");
    expect(at("/customers/")?.id).toBe("customers");
    expect(at("/admin/users")).toEqual({ id: "start", stop: "staff" });
    expect(at("/settings/activity")).toEqual({ id: "rules", stop: "reasons" });
    expect(at("/stock")).toBeNull();
  });

  it("gives the owner the daily check on the dashboard, and everyone else how to read it", () => {
    expect(at("/dashboard")?.id).toBe("daily");
    expect(at("/dashboard", undefined, GUIDES.filter((g) => g.id !== "daily"))?.id).toBe("home");
  });

  it("keeps every guide whole: a group, a story of four, and stops that exist", () => {
    expect(new Set(GUIDES.map((g) => g.id)).size).toBe(GUIDES.length);
    for (const g of GUIDES) {
      expect(GROUPS.map((x) => x.id), g.id).toContain(g.group);
      expect(g.story.frames.map((f) => f.mood), g.id).toEqual(["start", "think", "bad", "good"]);
      expect(g.stations.length, g.id).toBeGreaterThan(1);
      for (const s of g.screens) if (s.stop) expect(g.stations.map((x) => x.lesson), `${g.id} ${s.path}`).toContain(s.stop);
    }
    // More tabs than this don't fit beside the title.
    for (const group of GROUPS) expect(GUIDES.filter((g) => g.group === group.id).length, group.id).toBeLessThanOrEqual(4);
  });

  it("has a guide, or a reason why not, for every screen in the menu", () => {
    const menu = readFileSync("src/routes/_authenticated.tsx", "utf8").split("const allNavItems")[1].split("const planAllowsNav")[0];
    const paths = [...new Set([...menu.matchAll(/path: "([^"]+)"/g)].map((m) => m[1]))];
    expect(paths.length).toBeGreaterThan(15);
    const guided = new Set(GUIDES.flatMap((g) => g.screens.map((s) => s.path)));
    // A new screen landed here? Write its guide, or say in guides/noGuide.ts why it needs none.
    expect(paths.filter((p) => !guided.has(p) && !NO_GUIDE[p])).toEqual([]);
    expect(Object.keys(NO_GUIDE).filter((p) => guided.has(p) || !paths.includes(p))).toEqual([]);
  });

  it("keeps no picture that no lesson shows", () => {
    const spare = ["nb-tabs", "bl-boxes-new"];
    const used = new Set([...blocks.flatMap(({ block }) => (block.kind === "picture" ? [block.shot] : [])), ...[...readFileSync("src/features/learn/Drawings.tsx", "utf8").matchAll(/shot: "([^"]+)"/g)].map((m) => m[1])]);
    for (const lang of ["si", "en"]) expect(readdirSync(`public/learn/${lang}`).map((n) => n.replace(".webp", "")).filter((n) => !used.has(n) && !spare.includes(n))).toEqual([]);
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

  it.each(GUIDES.map((g) => [g.id, g] as const))("walks every page of %s to the end", (_id, g) => {
    here = { pathname: g.screens[0].path, search: g.screens[0].search ?? {} };
    render(<LearnWindow />);
    // Another guide may come first on this screen; then pick this one from the list.
    if (!screen.queryByTestId(`guide-${g.id}`)) fireEvent.click(screen.getByTestId("guide-all"));
    fireEvent.click(screen.getByTestId(screen.queryByTestId(`guide-${g.id}`) ? `guide-${g.id}` : `pick-${g.id}`));
    expect(screen.getByTestId("why-story")).toBeInTheDocument();
    for (let i = 0; i < g.lessons.length; i++) {
      fireEvent.click(screen.getByTestId("learn-next"));
      expect(screen.getByRole("heading", { level: 3 })).toBeInTheDocument();
    }
    fireEvent.click(screen.getByTestId("learn-next"));
    expect(useLearn.getState().open).toBe(false);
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
    here = { pathname: "/stock", search: {} };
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
    expect(screen.queryByTestId("guide-settle")).toBeNull();
  });

  it("keeps the owner's guides from a cashier, also on the owner's screens", () => {
    plan({}, ["locker:count", "invoice:view", "customer:view", "equipment:view", "whatsapp:send"]);
    here = { pathname: "/dashboard", search: {} };
    render(<LearnWindow />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("මුල් පිටුව කියවමු");
    fireEvent.click(screen.getByTestId("guide-all"));
    for (const id of ["new", "bills", "settle", "cash", "customers", "messages", "home"]) expect(screen.getByTestId(`pick-${id}`)).toBeInTheDocument();
    for (const id of ["start", "daily", "rules", "team", "expenses"]) expect(screen.queryByTestId(`pick-${id}`)).toBeNull();
    fireEvent.click(screen.getByTestId("pick-customers"));
    expect(screen.getByTestId("lesson-find")).toBeInTheDocument();
    expect(screen.queryByTestId("lesson-stop")).toBeNull();
  });

  it("leaves the locker and the daily check out of a plan without them", () => {
    plan({ cash_locker: false, activity: false });
    here = { pathname: "/locker", search: {} };
    render(<LearnWindow />);
    for (const id of ["cash", "daily"]) expect(screen.queryByTestId(`pick-${id}`)).toBeNull();
    expect(screen.getByTestId("pick-start")).toBeInTheDocument();
  });

  it("tells why it is needed before the road", () => {
    here = { pathname: "/invoices", search: { mode: "settle" } };
    render(<LearnWindow />);
    expect(screen.getByTestId("why-story")).toHaveTextContent("සුනිල්ගේ කතාව");
    expect(screen.getByTestId("why-story")).toHaveTextContent("15,000");
  });

  it("shows paying in parts only to people who may agree it", () => {
    here = { pathname: "/call-today", search: {} };
    plan({}, ["customer:view"]);
    const { unmount } = render(<LearnWindow />);
    expect(screen.queryByTestId("stop-parts")).toBeNull();
    unmount();
    plan({}, ["customer:view", "calls:view"]);
    render(<LearnWindow />);
    fireEvent.click(screen.getByTestId("stop-parts"));
    expect(screen.getByTestId("lesson-story")).toHaveTextContent("20,000");
  });
});
