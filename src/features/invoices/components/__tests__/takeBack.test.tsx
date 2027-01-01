import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import bodies from "./__fixtures__/takeBackBodies.json";
import { CHOICES, NOW, takeBackBill, type Choice } from "./takeBackCases";
import { ReturnSettlementDialog } from "../ReturnSettlementDialog";
import i18n from "@/i18n";

const mutate = vi.fn();
vi.mock("../../hooks/useInvoiceHooks", () => ({ useProcessReturn: () => ({ mutate, isPending: false }) }));
vi.mock("@/features/activity/hooks/useActivityHooks", async (o) => ({ ...(await o<any>()), useReturnDatePreview: () => ({ data: undefined }), useActivitySettings: () => ({ data: undefined }) }));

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
  if (c.pay) type(screen.getByRole("textbox", { name: /Collect now/i }), c.pay);
  if (c.payAll) fireEvent.click(screen.getByRole("button", { name: "All" }));
  if (c.method) fireEvent.click(screen.getByRole("button", { name: c.method === "Transfer" ? "Bank" : c.method }));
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
  // The bodies were recorded from the previous window before it was redrawn. One thing changed on purpose:
  // the old window always said the ID went back; now only the cashier's own press says so.
  it.each(CHOICES)("sends exactly what it sent before: $name", (c) => {
    open(!c.noId);
    choose(c);
    confirm();
    const before = (bodies as Record<string, any>)[c.name];
    expect(JSON.parse(JSON.stringify(mutate.mock.calls[0][0]))).toEqual({ ...before, data: { ...before.data, release_id_card: false } });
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
