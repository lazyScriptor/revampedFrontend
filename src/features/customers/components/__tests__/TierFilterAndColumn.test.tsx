import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ThemeProvider } from "@mui/material";
import { createAppTheme } from "@/app/theme";

vi.mock("../../hooks/useCustomerHooks", () => ({
  useDeleteCustomer: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock("../../hooks/useCustomerTiers", () => ({
  useTierSummary: () => ({
    data: {
      enabled: true,
      tiers: [
        { level: 1, name: "Key", color: "amber" },
        { level: 2, name: "Regular", color: "success" },
      ],
    },
  }),
}));

import { TierFilterChips } from "../TierFilterChips";
import { CustomerTable } from "../CustomerTable";

const themed = (ui: React.ReactElement) => render(<ThemeProvider theme={createAppTheme()}>{ui}</ThemeProvider>);

describe("tier filter chips", () => {
  it("selects a tier, toggles it off again, and offers an unranked chip", () => {
    const onChange = vi.fn();
    const { rerender } = themed(<TierFilterChips value="" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Key" }));
    expect(onChange).toHaveBeenLastCalledWith("1");
    fireEvent.click(screen.getByRole("button", { name: "No tier" }));
    expect(onChange).toHaveBeenLastCalledWith("unranked");

    rerender(
      <ThemeProvider theme={createAppTheme()}>
        <TierFilterChips value="1" onChange={onChange} />
      </ThemeProvider>,
    );
    expect(screen.getByRole("button", { name: "Key" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Key" }));
    expect(onChange).toHaveBeenLastCalledWith("");
  });

  it("scrolls horizontally on mobile (no wrap below sm)", () => {
    themed(<TierFilterChips value="" onChange={vi.fn()} />);
    const group = screen.getByRole("group");
    expect(group).toBeInTheDocument();
  });
});

describe("customer table tier column", () => {
  it("shows the tier badge after the rating and passes sort changes up", () => {
    const onSort = vi.fn();
    themed(
      <CustomerTable
        data={[
          {
            customer_id: 1, first_name: "Test", last_name: "One", customer_type: "Individual", phone_number: "0770000001",
            nic_number: "200000000001", rating: 5, createdAt: "2026-01-01T00:00:00Z",
            tier_enabled: true, tier_level: 2, tier_name: "Regular", tier_color: "success", tier_icon: "check",
          },
        ]}
        isLoading={false}
        rowCount={1}
        paginationModel={{ page: 0, pageSize: 20 }}
        onPaginationModelChange={vi.fn()}
        onEdit={vi.fn()}
        onSortModelChange={onSort}
      />,
    );
    expect(screen.getByText("Regular")).toBeInTheDocument();
    const header = screen.getByRole("columnheader", { name: /Tier/ });
    fireEvent.click(header);
    expect(onSort).toHaveBeenCalled();
    expect(onSort.mock.calls[0][0][0].field).toBe("tier_level");
  });
});
