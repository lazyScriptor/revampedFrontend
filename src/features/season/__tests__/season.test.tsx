import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createAppTheme } from "@/app/theme";
import en from "@/i18n/locales/en.json";
import si from "@/i18n/locales/si.json";
import { SEASONS, isOn, seasonOn } from "../seasons";
import { SeasonPart } from "../SeasonPart";
import { isLoadingSeason, useSeason } from "../useSeason";
import { greeting } from "../christmas/greeting";
import { HeaderNote, HeaderScene } from "../christmas/dashboard/Header";

const day = (date: string) => vi.useFakeTimers({ now: new Date(`${date}T12:00:00`), toFake: ["Date"] });
const Page = () => {
  const season = useSeason();
  return <div data-testid="page">{season ? "dressed" : "plain"}</div>;
};
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the festival calendar", () => {
  it("has Christmas from 1 December to 6 January, every year", () => {
    const on = (d: string) => seasonOn(d)?.id;
    expect(["2026-11-30", "2026-12-01", "2027-01-06", "2027-01-07", "2030-12-25"].map(on)).toEqual([undefined, "christmas", "christmas", undefined, "christmas"]);
  });
  it("knows festivals whose date changes every year", () => {
    const vesak = { dates: [["2027-05-18", "2027-05-22"]] as [string, string][] };
    expect(["2027-05-17", "2027-05-18", "2027-05-22", "2027-05-23", "2028-05-20"].map((d) => isOn(vesak, d))).toEqual([false, true, true, false, false]);
  });
  it("can be asked for one by name, or for none", () => {
    expect(seasonOn("2026-06-01", "christmas")?.id).toBe("christmas");
    expect(seasonOn("2026-12-25", "off")).toBeUndefined();
  });
});

describe("a page during a festival", () => {
  // Order matters: a pack stays loaded once it was downloaded.
  it("stays plain, and does not reload, when the decorations cannot be downloaded", async () => {
    day("2026-12-10");
    const load = vi.spyOn(SEASONS[0], "load").mockRejectedValue(new Error("offline"));
    render(<Page />);
    expect(isLoadingSeason()).toBe(true);
    await waitFor(() => expect(isLoadingSeason()).toBe(false));
    expect(load).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("page")).toHaveTextContent("plain");
  });
  it("downloads nothing out of season", () => {
    day("2026-06-01");
    const load = vi.spyOn(SEASONS[0], "load");
    render(<Page />);
    expect(load).not.toHaveBeenCalled();
  });
  it("is dressed once the decorations arrive", async () => {
    day("2026-12-10");
    render(<Page />);
    await waitFor(() => expect(screen.getByTestId("page")).toHaveTextContent("dressed"));
  });
  it("carries on when a decoration breaks", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const Broken = () => {
      throw new Error("broken");
    };
    render(<div>the bill<SeasonPart of={Broken} /></div>);
    expect(screen.getByText("the bill")).toBeTruthy();
  });
});

describe("Christmas on the dashboard", () => {
  it("counts the days, then wishes", () => {
    expect(["2026-12-01", "2026-12-24", "2026-12-25", "2026-12-31", "2027-01-01"].map((d) => Object.values(greeting(d)).slice(0, 2).join(" "))).toEqual(["daysLeft 24", "daysLeft 1", "merry 0", "merry 0", "newYear 0"]);
    expect(greeting("2027-01-01").year).toBe("2027");
  });
  it("sends Santa when the greeting is pressed, and he leaves again", () => {
    vi.useFakeTimers({ now: new Date("2026-12-10T12:00:00") });
    render(<ThemeProvider theme={createAppTheme()}><HeaderScene /><HeaderNote /></ThemeProvider>);
    const flying = () => screen.getByTestId("season-header").dataset.flying;
    expect(flying()).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: "15 days to Christmas. Call Santa" }));
    expect(flying()).toBe("true");
    act(() => void vi.advanceTimersByTime(7000));
    expect(flying()).toBe("false");
  });
  it("has every word in both languages", () => {
    expect(Object.keys((si as any).season.christmas).sort()).toEqual(Object.keys((en as any).season.christmas).sort());
  });
});
