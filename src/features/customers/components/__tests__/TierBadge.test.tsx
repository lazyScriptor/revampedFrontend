import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { ThemeProvider, createTheme } from "@mui/material";
import { createAppTheme } from "@/app/theme";
import { TierBadge } from "../TierBadge";

const lightTheme = createAppTheme();
const darkTheme = createTheme(createAppTheme(), { palette: { mode: "dark" } });

const wrap = (ui: React.ReactElement, theme = lightTheme) => render(<ThemeProvider theme={theme}>{ui}</ThemeProvider>);

const base = {
  tier_enabled: true,
  tier_level: 1,
  tier_name: "Key",
  tier_color: "amber",
  tier_icon: "star",
  tier_pinned: false,
  tier_metric_value: 31250,
  tier_bill_count: 7,
  tier_window_days: 180,
  tier_metric: "paid" as const,
  tier_since: "2026-11-02T00:00:00.000Z",
};

// Relative luminance and contrast ratio from "rgb(r, g, b)" / "#rrggbb" strings.
const toRgb = (c: string): [number, number, number] => {
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (m) return m[1].split(",").slice(0, 3).map((x) => Number(x.trim())) as [number, number, number];
  const h = c.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};
const lum = ([r, g, b]: [number, number, number]) => {
  const f = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const contrast = (a: string, b: string) => {
  const [l1, l2] = [lum(toRgb(a)), lum(toRgb(b))].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
};

describe("TierBadge", () => {
  it("shows the localized name", () => {
    wrap(<TierBadge customer={base} />);
    expect(screen.getByText("Key")).toBeInTheDocument();
  });

  it.each([
    ["light", lightTheme, "#ffffff"],
    ["dark", darkTheme, "#0f172a"],
  ])("keeps readable text for every colour token in %s mode", (_name, theme, surface) => {
    for (const color of ["amber", "brand", "success", "info", "warning", "danger", "neutral"]) {
      const { unmount } = wrap(<TierBadge customer={{ ...base, tier_color: color, tier_name: `T-${color}` }} disableTooltip />, theme);
      const chip = screen.getByText(`T-${color}`).closest(".MuiChip-root") as HTMLElement;
      const fg = getComputedStyle(chip).color;
      expect({ color, fg, ratio: contrast(fg, surface) >= 4.5 }).toMatchObject({ ratio: true });
      unmount();
    }
  });

  it("shows a pin indicator when the tier is pinned", () => {
    wrap(<TierBadge customer={{ ...base, tier_pinned: true }} />);
    expect(screen.getByLabelText("Pinned")).toBeInTheDocument();
  });

  it("tooltip lists amount, bills, window, since date, and the override reason with the automatic tier", async () => {
    wrap(
      <TierBadge
        customer={{
          ...base,
          tier_pinned: true,
          tier_override_reason: "Known contractor",
          tier_auto_name: "Regular",
        }}
      />,
    );
    fireEvent.mouseOver(screen.getByText("Key"));
    await waitFor(() => expect(screen.getByRole("tooltip")).toBeInTheDocument());
    const tip = screen.getByRole("tooltip");
    expect(tip).toHaveTextContent("LKR 31,250");
    expect(tip).toHaveTextContent("7 bills");
    expect(tip).toHaveTextContent("180 days");
    expect(tip).toHaveTextContent("Since");
    expect(tip).toHaveTextContent("Known contractor");
    expect(tip).toHaveTextContent("automatic tier: Regular");
  });

  it("renders nothing for a customer with no tier, or the unranked chip when asked", () => {
    const { container, rerender } = wrap(<TierBadge customer={{ tier_enabled: true, tier_level: null }} />);
    expect(container.querySelector(".MuiChip-root")).toBeNull();
    rerender(
      <ThemeProvider theme={lightTheme}>
        <TierBadge customer={{ tier_enabled: true, tier_level: null }} showUnranked />
      </ThemeProvider>,
    );
    expect(screen.getByText("No tier")).toBeInTheDocument();
  });

  it("hides when tiers are off or the place is switched off", () => {
    const { container } = wrap(
      <TierBadge customer={{ ...base, tier_enabled: false }} />,
    );
    expect(container.querySelector(".MuiChip-root")).toBeNull();
    const second = wrap(
      <TierBadge customer={{ ...base, tier_show_on: { pos: false, customer_list: true, invoices: true, call_popup: true, reports: true } }} placement="pos" />,
    );
    expect(second.container.querySelector(".MuiChip-root")).toBeNull();
  });

  it("renders amounts with tabular numerals in the tooltip", async () => {
    wrap(<TierBadge customer={base} />);
    fireEvent.mouseOver(screen.getByText("Key"));
    await waitFor(() => screen.getByRole("tooltip"));
    const inner = screen.getByRole("tooltip").querySelector("[class*=MuiStack-root]") as HTMLElement;
    expect(getComputedStyle(inner).fontVariantNumeric).toBe("tabular-nums");
  });
});
