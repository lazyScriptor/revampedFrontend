import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import i18n from "@/i18n";
import { CustomerBadge, type CustomerBadgeData } from "../CustomerBadge";

const base: CustomerBadgeData = {
  status: "Active", tier_enabled: true, tier_level: 2, tier_name: "Regular", tier_name_en: "Regular", tier_name_si: "නිතිපතා",
  tier_color: "success", tier_icon: "repeat", tier_metric: "points", tier_metric_value: 108, tier_window_days: 180,
  lifetime_paid: 4800, lifetime_visits: 6, returned_owed: 0, damage_warning: false,
  next_tier: { level: 1, name: "Key", color: "amber", min_amount: 250, min_bills: 3, combine: "both", amount_needed: 142, bills_needed: 0 },
};
const show = (extra: CustomerBadgeData = {}, props = {}) => render(<CustomerBadge customer={{ ...base, ...extra }} placement="pos" {...props} />);

describe("CustomerBadge", () => {
  it("shows level, lifetime money and visits in one picture", () => {
    show();
    const badge = screen.getByTestId("customer-badge");
    expect(badge).toHaveTextContent("Rs 4,800");
    expect(badge).toHaveTextContent("6 visits");
    expect(badge.querySelector('[data-icon="repeat"]')).toBeTruthy();
    expect(badge).toHaveAccessibleName(/Regular.*Paid Rs 4,800 so far.*108 points in 180 days.*142 more points to Key/);
  });
  it("speaks one language: the next level is named in Sinhala too", async () => {
    await i18n.changeLanguage("si");
    show({ next_tier: { ...base.next_tier!, name_en: "Key", name_si: "ප්‍රධාන" } });
    expect(screen.getByTestId("customer-badge")).toHaveAccessibleName(/^නිතිපතා.*ප්‍රධාන වීමට තව ලකුණු 142/);
    await i18n.changeLanguage("en");
  });
  it("says the level for someone who has paid nothing yet", () => {
    show({ tier_level: 4, tier_name_en: "New", tier_icon: "seed", lifetime_paid: 0, lifetime_visits: 0 });
    expect(screen.getByTestId("customer-badge")).toHaveTextContent(/^New$/);
  });
  it("tells how many visits are missing when the points are enough", () => {
    show({ next_tier: { ...base.next_tier!, amount_needed: 0, bills_needed: 2 } });
    expect(screen.getByTestId("customer-badge")).toHaveAccessibleName(/2 more visits to Key/);
  });
  it("adds red marks for owed money and broken machines, and the dashboard can leave owed out", () => {
    const { unmount } = show({ returned_owed: 2500, damage_warning: true, damage_bills: 2 });
    expect(screen.getByTestId("badge-owes")).toHaveTextContent("Rs 2,500");
    expect(screen.getByTestId("badge-damage")).toHaveAccessibleName("Broke machines on 2 bills");
    unmount();
    show({ returned_owed: 2500 }, { showOwed: false });
    expect(screen.queryByTestId("badge-owes")).toBeNull();
  });
  it("shows only a red mark for a blocked customer", () => {
    show({ status: "Blacklisted" });
    expect(screen.getByTestId("badge-blocked")).toBeInTheDocument();
    expect(screen.queryByTestId("customer-badge")).toBeNull();
  });
  it("shows nothing when levels are off, hidden here, or not worked out yet", () => {
    for (const extra of [{ tier_enabled: false }, { tier_level: null }, { tier_show_on: { pos: false } as any }]) {
      const { container, unmount } = show(extra);
      expect(container).toBeEmptyDOMElement();
      unmount();
    }
  });
});
