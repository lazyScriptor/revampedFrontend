import { act, fireEvent, render, screen } from "@testing-library/react";
import { Menu, Paper } from "@mui/material";
import { ThemeProvider, useTheme } from "@mui/material/styles";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { contrast, createAppTheme } from "@/app/theme";
import en from "@/i18n/locales/en.json";
import si from "@/i18n/locales/si.json";
import BreakPage from "../break/BreakPage";
import { LookArea, onPaper, OriginalArea } from "../LookArea";
import { LookMenuItems, LookSwitch } from "../LookSwitch";
import { LOOKS } from "../looks";
import { SEASONS } from "../seasons";
import { lookIdFor, useLookStore } from "../useLook";

const at = (date: string) => vi.useFakeTimers({ now: new Date(`${date}T12:00:00`), toFake: ["Date"] });
const Mode = ({ id }: { id: string }) => <span data-testid={id}>{useTheme().palette.mode}</span>;
const mode = (id = "page") => screen.getByTestId(id).textContent;
const show = (ui: React.ReactElement) => render(<ThemeProvider theme={createAppTheme()}>{ui}</ThemeProvider>);

beforeEach(() => {
  at("2026-06-01");
  localStorage.clear();
  useLookStore.setState({ choice: null, last: null, sound: false });
});
afterEach(() => vi.useRealTimers());

describe("every look can be read", () => {
  // Also for shops whose own colour is very dark or very light.
  const brands = ["#F59E0B", "#0F172A", "#7F1D1D", "#1D4ED8", "#FFFFFF"];
  it.each(LOOKS.map((l) => [l.id, l] as const))("%s", (_, look) => {
    for (const brand of brands) {
      const { palette, lookVars } = createAppTheme(brand, brand, brand, look);
      const surfaces = [palette.background.default, palette.background.paper, palette.surface.muted];
      const words = [palette.text.primary, palette.text.secondary, palette.primary.main, palette.primary.dark, palette.error.main, palette.success.main, palette.warning.main, palette.info.main];
      for (const on of surfaces) for (const word of words) expect(contrast(word, on), `${word} on ${on}`).toBeGreaterThanOrEqual(4.5);
      for (const c of [palette.primary, palette.secondary, palette.error, palette.success, palette.warning, palette.info]) {
        expect(contrast(c.contrastText, c.main), `button ${c.main}`).toBeGreaterThanOrEqual(4.5);
        expect(contrast(c.contrastText, c.dark), `pressed button ${c.dark}`).toBeGreaterThanOrEqual(4.5);
      }
      for (const tone of ["good", "bad", "warn", "info"]) expect(contrast(lookVars[`--gg-${tone}`], lookVars[`--gg-${tone}-soft`]), tone).toBeGreaterThanOrEqual(4.5);
      expect(contrast(lookVars["--gg-grey"], lookVars["--gg-raised"])).toBeGreaterThanOrEqual(4.5);
    }
  });
  it("has a name in both languages, and pictures only for a look that exists", () => {
    for (const words of [en, si] as any[]) for (const { id } of LOOKS) expect([words.season.looks[id], words.season.wish[id]].every(Boolean)).toBe(true);
    for (const { id } of SEASONS) expect(LOOKS.some((l) => l.id === id)).toBe(true);
  });
});

describe("which look is on", () => {
  it("follows the festivals until the person chooses", () => {
    expect([lookIdFor(null, "2026-06-01"), lookIdFor(null, "2026-12-25"), lookIdFor(null, "2027-01-07"), lookIdFor("original", "2026-12-25"), lookIdFor("vesak", "2026-12-25")]).toEqual(["original", "christmas", "original", "original", "vesak"]);
  });
  it("goes to the original with one press, and back with one press", () => {
    at("2026-12-25");
    show(<LookArea><Mode id="page" /><LookSwitch /></LookArea>);
    expect(mode()).toBe("dark");
    fireEvent.click(screen.getByRole("button", { name: "Back to the original look" }));
    expect(mode()).toBe("light");
    fireEvent.click(screen.getByRole("button", { name: "Night look" }));
    expect(mode()).toBe("dark");
    expect(useLookStore.getState().choice).toBe("christmas");
  });
  it("comes back to the look the person had, and remembers it", () => {
    show(<LookArea><Mode id="page" /><LookSwitch /></LookArea>);
    expect(mode()).toBe("light");
    act(() => useLookStore.getState().choose("avurudu"));
    fireEvent.click(screen.getByTestId("look-switch"));
    fireEvent.click(screen.getByTestId("look-switch"));
    expect(JSON.parse(localStorage.getItem("geargrid-look")!).state.choice).toBe("avurudu");
  });
  it("can be chosen from the list; sounds are offered only with a look", () => {
    show(<LookArea><Mode id="page" /><Menu open anchorEl={document.body}><LookMenuItems onDone={() => {}} /></Menu></LookArea>);
    expect(screen.queryByText("Sounds")).toBeNull();
    fireEvent.click(screen.getByText("Look"));
    fireEvent.click(screen.getByText("Vesak"));
    expect(mode()).toBe("dark");
    expect(screen.getByText("Sounds")).toBeTruthy();
  });
});

describe("what stays original", () => {
  it("pages without night colours, and paper windows", () => {
    act(() => useLookStore.getState().choose("night"));
    const Bill = onPaper(() => <Paper data-testid="paper"><Mode id="bill" /></Paper>);
    show(<LookArea><Paper data-testid="night"><Mode id="page" /></Paper><Bill /><OriginalArea when={false}><Mode id="converted" /></OriginalArea><OriginalArea><Mode id="other" /></OriginalArea></LookArea>);
    expect([mode(), mode("bill"), mode("converted"), mode("other")]).toEqual(["dark", "light", "dark", "light"]);
    // the night colours outside must not reach the paper
    const words = (id: string) => getComputedStyle(screen.getByTestId(id)).getPropertyValue("--gg-text");
    expect(words("night")).toMatch(/^#/);
    expect(words("paper")).not.toMatch(/^#/);
  });
  it("everything, when no look is on", () => {
    const theme = createAppTheme();
    let seen: any;
    const See = () => ((seen = useTheme()), null);
    render(<ThemeProvider theme={theme}><LookArea><See /></LookArea></ThemeProvider>);
    expect(seen.palette).toBe(theme.palette);
  });
});

describe("the Break page", () => {
  it("pops each ball once, and fills them again", () => {
    show(<LookArea><BreakPage /></LookArea>);
    const ball = () => screen.getByRole("button", { name: "Ball 7" });
    fireEvent.click(ball());
    fireEvent.click(ball());
    expect(screen.getAllByRole("button", { name: /^Ball/, pressed: true })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Fill again" }));
    expect(ball()).toHaveAttribute("aria-pressed", "false");
  });
  it("is silent until sounds are turned on", () => {
    const made = vi.fn();
    vi.stubGlobal("AudioContext", class { constructor() { made(); throw new Error("not needed"); } });
    show(<LookArea><BreakPage /></LookArea>);
    fireEvent.click(screen.getByRole("button", { name: "Ball 1" }));
    expect(made).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
