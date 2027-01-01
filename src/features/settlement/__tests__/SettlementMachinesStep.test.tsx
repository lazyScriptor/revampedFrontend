import { expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "@/app/theme";
import { SettlementMachinesStep } from "../components/SettlementMachinesStep";

it("how many came from each bill can be typed, and the total stays the same", () => {
  const onChangeReturn = vi.fn();
  const line = (line_id: number, invoice_id: number, out: number, placed: number) => ({ line_id, invoice_id, out, placed });
  const props: any = {
    machines: [{ equipment_id: 1, equipment_name: "Plank", out: 60, bills_count: 3, lines: [line(11, 1, 30, 30), line(12, 2, 20, 10), line(13, 3, 10, 0)] }],
    returns: { 1: { qty: 40, damaged: 2 } },
    onChangeReturn, onAllBack: vi.fn(), returnDate: "2027-01-02", onChangeReturnDate: vi.fn(), dateReason: null, onChangeDateReason: vi.fn(),
    cheaper: { available: false, saving: 0 }, splitRule: "oldest", onChangeSplitRule: vi.fn(), pickedCount: 3, onShowAllBills: vi.fn(), nothingOut: false, onNext: vi.fn(),
  };
  render(<ThemeProvider theme={createAppTheme()}><SettlementMachinesStep {...props} /></ThemeProvider>);
  fireEvent.click(screen.getByTestId("machine-from-1"));
  const first = screen.getAllByDisplayValue("30")[0];
  fireEvent.change(first, { target: { value: "15" } });
  // 15 fewer from the first: the second gives its last 10, the third 5.
  expect(onChangeReturn).toHaveBeenLastCalledWith(1, { qty: 40, damaged: 2, placement: { 11: 15, 12: 20, 13: 5 } });
});
