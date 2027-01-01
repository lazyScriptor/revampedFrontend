import { createRef } from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import type { LockerStatus, LockerTile, Movement } from "../api/locker.api";

const record = vi.fn();
const cancel = vi.fn();
const saveTile = vi.fn();
let tiles: LockerTile[] = [];
const idle = { isPending: false, isError: false, error: null, reset: vi.fn() };
vi.mock("../hooks/useLocker", () => ({
  useLockerTiles: () => ({ data: tiles }),
  useRecordMove: () => ({ ...idle, mutate: record }),
  useCancelMove: () => ({ ...idle, mutate: cancel }),
  useChangePaymentMethod: () => ({ ...idle, mutate: vi.fn() }),
  useSaveTile: () => ({ ...idle, mutate: saveTile }),
}));
vi.mock("@/components/ui/AppToast", () => ({ useToast: () => ({ showSuccess: vi.fn(), showError: vi.fn() }) }));

import { CashScreen } from "../components/CashScreen";
import { cleanAmount } from "../components/MoneyPad";
import { firstLetter } from "../components/art";

const tile = (tile_id: number, over: Partial<LockerTile>): LockerTile => ({ tile_id, system_key: null, kind: "person", name: null, icon: null, photo: null, sort_order: tile_id, is_hidden: false, ...over });
const status = (movements: Movement[] = []) => ({ expected_now: 12000, held_total: 4000, movements }) as unknown as LockerStatus;
const show = (props: Partial<Parameters<typeof CashScreen>[0]> = {}) => render(<CashScreen status={status()} editing={false} canManage drawerRef={createRef()} {...props} />);
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));

beforeEach(() => {
  vi.clearAllMocks();
  tiles = [tile(1, { name: "Chintaka", balance: 5000 }), tile(2, { system_key: "diesel", kind: "expense", icon: "diesel" }), tile(3, { system_key: "other", kind: "other", icon: "other" }), tile(4, { name: "Gone", is_hidden: true })];
});
afterEach(() => vi.useRealTimers());

describe("cash screen", () => {
  it("face, two notes, one press: cash out", () => {
    show();
    press(/^Chintaka/);
    press("+1000");
    press("+1000");
    press("Chintaka Out 2,000");
    expect(record.mock.calls[0][0]).toEqual({ tile_id: 1, direction: "OUT", amount: 2000, note: undefined });
  });

  it("in: shop costs are switched off, and it goes back to out by itself", () => {
    vi.useFakeTimers();
    record.mockImplementation((_v, { onSuccess }) => onSuccess({ move_id: 9 }));
    show();
    fireEvent.click(screen.getByRole("radio", { name: "In" }));
    expect((screen.getByRole("button", { name: "Diesel" }) as HTMLButtonElement).disabled).toBe(true);
    press(/^Chintaka/);
    press("5");
    press("00");
    press("Chintaka In 500");
    expect(record.mock.calls[0][0]).toMatchObject({ direction: "IN", amount: 500 });
    act(() => { vi.advanceTimersByTime(2500); });
    expect(screen.getByRole("radio", { name: "Out" }).getAttribute("aria-checked")).toBe("true");
    press("Undo");
    expect(cancel.mock.calls[0][0]).toBe(9);
  });

  it("warns about advances and about more than the drawer has, but still saves", () => {
    show();
    press(/^Chintaka/);
    fireEvent.change(screen.getByRole("textbox", { name: "Amount" }), { target: { value: "9000" } });
    expect(screen.getByText("Customers’ advances")).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Amount" }), { target: { value: "15,000" } });
    expect(screen.getByText("Only 12,000 in the locker")).toBeTruthy();
    press("Chintaka Out 15,000");
    expect(record).toHaveBeenCalledTimes(1);
  });

  it("the same person and amount within a minute asks once more", () => {
    const before = { id: "m1", type: "cash_out", at: new Date().toISOString(), amount: -100, method: "Cash", in_drawer: true, move_id: 1, tile_id: 1 } as Movement;
    show({ status: status([before]) });
    press(/^Chintaka/);
    press("+100");
    press("Chintaka Out 100");
    expect(record).not.toHaveBeenCalled();
    expect(screen.getByText(/Again\?/)).toBeTruthy();
    press("Chintaka Out 100");
    expect(record).toHaveBeenCalledTimes(1);
  });

  it("staff see no debts and no hidden buttons; the owner's edit mode opens the editor", () => {
    tiles[0] = tile(1, { name: "Chintaka" });
    const view = show({ canManage: false });
    expect(screen.queryByText("5,000", { selector: "span" })).toBeNull();
    expect(screen.queryByText("Gone")).toBeNull();
    view.unmount();
    show({ editing: true });
    expect(screen.getByText("Gone")).toBeTruthy();
    press(/^Diesel/);
    press("Save");
    // The built-in name was not changed, so it keeps following the app language.
    expect(saveTile.mock.calls[0][0]).toEqual({ tile_id: 2 });
  });
});

describe("amounts and letters", () => {
  it("cleans what is typed", () => {
    expect(["007", "1,500", "12.345", "abc", ".5", "1.2.3"].map(cleanAmount)).toEqual(["7", "1500", "12.34", "", "0.5", "1.23"]);
  });
  it("keeps a Sinhala letter whole", () => {
    expect([firstLetter("චින්තක"), firstLetter("saman"), firstLetter("")]).toEqual(["චි", "S", "?"]);
  });
});
