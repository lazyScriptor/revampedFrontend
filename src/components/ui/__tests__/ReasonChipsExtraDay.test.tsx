import { describe, it, expect, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ThemeProvider } from "@mui/material";
import { I18nextProvider } from "react-i18next";
import { theme } from "@/app/theme";
import i18n from "@/i18n";
import { ReasonChips } from "../ReasonChips";
import { DEFAULT_REASONS } from "@/features/activity/constants";

const wrap = (ui: React.ReactNode) =>
  render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider theme={theme}>{ui}</ThemeProvider>
    </I18nextProvider>,
  );

describe("extra day counted quick amounts", () => {
  it("is a default discount reason", () => {
    expect(DEFAULT_REASONS.discount.some((r) => r.key === "extra_day_counted")).toBe(true);
  });

  it("offers 1, 2 and 3 day amounts and fills the field on click", async () => {
    await i18n.changeLanguage("en");
    const onQuick = vi.fn();
    wrap(
      <ReasonChips
        list="discount"
        optionsOverride={DEFAULT_REASONS.discount}
        value={{ key: "extra_day_counted", note: "" }}
        onChange={() => {}}
        dayRate={250}
        onQuickAmount={onQuick}
      />,
    );
    expect(screen.getByText("1 day = Rs 250")).toBeInTheDocument();
    fireEvent.click(screen.getByText("3 days = Rs 750"));
    expect(onQuick).toHaveBeenCalledWith(750);
  });

  it("shows no quick amounts for other reasons or with no rate", () => {
    wrap(
      <ReasonChips list="discount" optionsOverride={DEFAULT_REASONS.discount} value={{ key: "regular_customer", note: "" }} onChange={() => {}} dayRate={250} onQuickAmount={() => {}} />,
    );
    expect(screen.queryByTestId("extra-day-quick")).toBeNull();
  });
});
