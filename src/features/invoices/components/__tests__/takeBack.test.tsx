import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import bodies from "./__fixtures__/takeBackBodies.json";
import { CHOICES, NOW, takeBackBill, type Choice } from "./takeBackCases";
import { ReturnSettlementDialog } from "../ReturnSettlementDialog";
import i18n from "@/i18n";

const mutate = vi.fn();
let preview: any;
vi.mock("../../hooks/useInvoiceHooks", () => ({ useProcessReturn: () => ({ mutate, isPending: false }) }));
vi.mock("@/features/activity/hooks/useActivityHooks", async (o) => ({ ...(await o<any>()), useReturnDatePreview: () => ({ data: preview }), useActivitySettings: () => ({ data: undefined }) }));

const type = (el: HTMLElement, value: string) => fireEvent.change(el, { target: { value } });
const open = (retained = true) => render(<ReturnSettlementDialog open onClose={vi.fn()} invoice={takeBackBill(retained)} showToast={vi.fn()} />);
const confirm = () => fireEvent.click(screen.getByTestId("confirm-take-back"));

const choose = (c: Choice) => {
  c.lines?.forEach((l, i) => {
    type(screen.getAllByRole("textbox", { name: "Broken" })[i], String(l.broken));
    type(screen.getAllByRole("textbox", { name: "Good" })[i], String(l.good));
  });
  if (c.date) {
    fireEvent.click(screen.getByRole("button", { name: "Returned on" }));
    type(screen.getByLabelText("Returned on", { selector: "input" }), c.date);
    fireEvent.click(screen.getByTestId("reason-chips-backdate").querySelector(".MuiChip-root")!);
  }
  if (c.waive) fireEvent.click(screen.getByRole("button", { name: /Waive late fees/i }));
};

beforeAll(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});
afterAll(() => vi.useRealTimers());
beforeEach(() => {
  mutate.mockReset();
  void i18n.changeLanguage("en");
});

describe("take back window", () => {
  // The bodies were recorded from the previous window before it was redrawn. Changed on purpose since:
  // only the cashier's own press says the ID went back, and money is no longer taken in this window.
  it.each(CHOICES)("sends exactly what it sent before: $name", (c) => {
    open(!c.noId);
    choose(c);
    confirm();
    const before = (bodies as Record<string, any>)[c.name];
    const { payment_method: _method, ...rest } = before.data;
    expect(JSON.parse(JSON.stringify(mutate.mock.calls[0][0]))).toEqual({ ...before, data: { ...rest, final_payment_amount: 0, release_id_card: false } });
  });

  it("starts at 'Now'; a picked day and time are what is sent", () => {
    open();
    const when = screen.getByRole("button", { name: "Returned on" });
    expect(when).toHaveTextContent("Now");
    fireEvent.click(when);
    type(screen.getByLabelText("Time", { selector: "input" }), "09:15");
    expect(when).not.toHaveTextContent("Now");
    confirm();
    const sent = new Date(mutate.mock.calls[0][0].data.lines_returned[0].actual_return_at);
    expect([sent.getHours(), sent.getMinutes()]).toEqual([9, 15]);
  });

  it("a time later than now cannot be saved", () => {
    vi.setSystemTime(new Date(2026, 11, 25, 9, 0));
    open();
    fireEvent.click(screen.getByRole("button", { name: "Returned on" }));
    type(screen.getByLabelText("Time", { selector: "input" }), "11:00");
    expect(screen.getByTestId("confirm-take-back")).toBeDisabled();
    vi.setSystemTime(NOW);
  });

  it("has no money field", () => {
    open();
    expect(screen.queryByRole("button", { name: "All" })).toBeNull();
    expect(screen.queryByRole("button", { name: "+1000" })).toBeNull();
  });

  it("back early: shows the days used, what comes off and the money to give back", () => {
    preview = { early_credit: 9500, early_lines: [{ line_id: 1, agreed_days: 10, used_days: 2, credit: 9500 }] };
    open();
    expect(screen.getByTestId("line-early")).toHaveTextContent("Agreed 10 days · used 2−9,500");
    expect(screen.getByTestId("total-early")).toHaveTextContent("9,500");
    // 8,000 billed + late fees and extra days on screen − 9,500 off − 500 paid: below zero is money to hand back.
    preview = { early_credit: 20000, early_lines: [] };
    type(screen.getAllByRole("textbox", { name: "Good" })[0], "3");
    expect(screen.getByTestId("balance-after")).toHaveTextContent("Give back to the customer");
    preview = undefined;
  });

  it("good and broken together never pass what is outside", () => {
    open();
    type(screen.getAllByRole("textbox", { name: "Broken" })[0], "3");
    expect(screen.getAllByRole("textbox", { name: "Good" })[0]).toHaveValue("1");
    type(screen.getAllByRole("textbox", { name: "Good" })[0], "4");
    expect(screen.getAllByRole("textbox", { name: "Broken" })[0]).toHaveValue("0");
  });

  it("'All back' brings everything at once, and the button counts it", () => {
    open();
    type(screen.getAllByRole("textbox", { name: "Good" })[0], "0");
    expect(screen.getByTestId("big-action-count")).toHaveTextContent("2");
    fireEvent.click(screen.getByTestId("all-back"));
    expect(screen.getByTestId("big-action-count")).toHaveTextContent("6");
  });

  it("names the machine in Sinhala on a Sinhala screen, and still sends the English name", async () => {
    await i18n.changeLanguage("si");
    open();
    expect(screen.getByText("ග්‍රයින්ඩරය")).toBeInTheDocument();
    expect(screen.getByText("Mixer")).toBeInTheDocument();
    confirm();
    expect(mutate.mock.calls[0][0].data.lines_returned[0].equipment_name).toBe("Angle Grinder");
  });
});
