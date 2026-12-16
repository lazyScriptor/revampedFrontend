import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material";
import { createAppTheme } from "@/app/theme";
import { CALL_FIELDS, DEFAULT_CALL_SCREEN, cloneDesign, renderRows, SAMPLE_BRIEFS } from "../lib/callScreenLayout";
import { CallScreenPreview } from "../components/CallScreenPreview";

describe("call screen tier field", () => {
  it("offers tier as a placeable field right after rating", () => {
    const i = CALL_FIELDS.indexOf("rating");
    expect(CALL_FIELDS[i + 1]).toBe("tier");
  });

  it("renders a tier row only when the caller has a tier", () => {
    const design = cloneDesign(DEFAULT_CALL_SCREEN);
    design.rows.splice(2, 0, { field: "tier", style: "chip" });
    const withTier = renderRows(design, SAMPLE_BRIEFS.good, "exact");
    expect(withTier.find((r) => r.field === "tier")?.tier).toEqual({ name: "Key", color: "amber" });
    expect(renderRows(design, SAMPLE_BRIEFS.unknown, "exact").some((r) => r.field === "tier")).toBe(false);
  });

  it("still shows the tier on the name-and-rating lock screen", () => {
    const design = cloneDesign(DEFAULT_CALL_SCREEN);
    design.rows.splice(2, 0, { field: "tier", style: "chip" });
    expect(renderRows(design, SAMPLE_BRIEFS.good, "exact", "name_rating").some((r) => r.field === "tier")).toBe(true);
    expect(renderRows(design, SAMPLE_BRIEFS.good, "exact", "name_only").some((r) => r.field === "tier")).toBe(false);
  });

  it("preview draws the tier chip next to the stars when no tier row is placed", () => {
    render(
      <ThemeProvider theme={createAppTheme()}>
        <CallScreenPreview design={cloneDesign(DEFAULT_CALL_SCREEN)} sample="good" appearance="light" locked={false} phoneSize="large" amounts="exact" textScale={1} footer="live" />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("call-tier-chip-inline")).toHaveTextContent("Key");
  });

  it("preview draws a separate chip when a tier row is placed (and no inline duplicate)", () => {
    const design = cloneDesign(DEFAULT_CALL_SCREEN);
    design.rows.splice(2, 0, { field: "tier", style: "chip" });
    render(
      <ThemeProvider theme={createAppTheme()}>
        <CallScreenPreview design={design} sample="dues" appearance="dark" locked={false} phoneSize="large" amounts="exact" textScale={1} footer="live" />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("call-tier-chip")).toHaveTextContent("Occasional");
    expect(screen.queryByTestId("call-tier-chip-inline")).toBeNull();
  });
});
