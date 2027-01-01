import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "@/app/theme";

const h = vi.hoisted(() => ({ places: [] as any[], groups: [] as any[], rights: [] as string[], next: {} as any, found: [] as any[], create: vi.fn(), update: vi.fn(), upload: vi.fn(), addGroup: vi.fn() }));
vi.mock("@/features/warehouses/hooks/useWarehouseOptions", () => ({ useWarehouseOptions: () => ({ data: h.places }) }));
vi.mock("../../hooks/useCategoryHooks", () => ({ useCategoryOptions: () => ({ data: h.groups, isLoading: false }), useCreateCategory: () => ({ mutateAsync: h.addGroup, isPending: false }) }));
vi.mock("../../hooks/useEquipmentHooks", () => ({ useCreateEquipment: () => ({ mutate: h.create, isPending: false }), useUpdateEquipment: () => ({ mutate: h.update, isPending: false }) }));
vi.mock("../../hooks/useEquipmentPhoto", () => ({ useUploadEquipmentImage: () => ({ mutateAsync: h.upload, isPending: false }) }));
vi.mock("../../api/equipment.api", () => ({ fetchNextEquipment: vi.fn(async (id?: number) => (id ? { ...h.next, equipment_name: "Drill - 9", category_id: 1, warehouse_id: 9, base_rental_price: "700.00", extra_daily_rate: "700.00", minimum_rental_days: 1 } : h.next)), fetchEquipment: vi.fn(async () => ({ equipment: h.found, total: h.found.length })) }));
vi.mock("../EquipmentPhotoDialog", () => ({ EquipmentPhotoDialog: () => null }));
vi.mock("../../lib/compressImage", () => ({ assertImageFile: vi.fn(), compressImage: vi.fn(async (f: Blob) => ({ blob: f })), CompressError: class extends Error {} }));
vi.mock("@/lib/api", () => ({ api: { get: vi.fn(async () => null) } }));
vi.mock("@/stores/useAuthStore", () => {
  const state = { hasPermission: (p: string) => h.rights.includes(p), user: null };
  return { useAuthStore: Object.assign((s: any) => s(state), { getState: () => state }) };
});

import { EquipmentFormDialog } from "../EquipmentFormDialog";

const onClose = vi.fn();
const machine = (extra = {}): any => ({ equipment_id: 5, equipment_name: "Drill - 8", serial_number: "EQ-8", category_id: 1, warehouse_id: 9, base_rental_price: "600.00", extra_daily_rate: "600.00", minimum_rental_days: 1, total_owned_qty: 1, rented_qty: 0, defective_qty: 0, is_bulk_item: false, ...extra });
const open = (initialData: any = null) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider theme={createAppTheme()}><EquipmentFormDialog open onClose={onClose} initialData={initialData} /></ThemeProvider>
    </QueryClientProvider>,
  );
const type = (label: string | RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const price = (value: string) => type("Rent for one", value);
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const save = () => press(/^Save/);

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(h, { places: [{ warehouse_id: 9, location_name: "Main" }], groups: [{ category_id: 1, category_name: "Drills" }], rights: ["equipment:create", "equipment:edit", "category:create"], next: { serial_number: "EQ-9", room: null }, found: [] });
});

describe("adding a machine", () => {
  it("a name and a price are enough; the group is guessed and one location is not asked", () => {
    open();
    expect(screen.queryByText("Where is it kept?")).toBeNull();
    type("Name", "Hilti drill");
    expect((screen.getByLabelText("Which group?") as HTMLInputElement).value).toBe("Drills");
    price("600");
    expect(screen.getByTestId("price-examples").textContent).toContain("1,800");
    save();
    expect(h.create.mock.calls[0][0]).toMatchObject({ equipment_name: "Hilti drill", category_id: 1, warehouse_id: 9, base_rental_price: 600, extra_daily_rate: 600, total_owned_qty: 1, is_bulk_item: false, serial_number: null });
  });

  it("an empty form says what is missing and sends nothing", () => {
    open();
    save();
    for (const words of ["Write the name.", "Choose the group.", "Write the price."]) expect(screen.getByText(words)).toBeTruthy();
    expect(h.create).not.toHaveBeenCalled();
  });

  it("no price: asks whether it is free", () => {
    open();
    type("Name", "Drill pin");
    save();
    press("No, write the price");
    expect(h.create).not.toHaveBeenCalled();
    save();
    press("Yes, free");
    expect(h.create.mock.calls[0][0]).toMatchObject({ base_rental_price: 0, extra_daily_rate: 0 });
  });

  it("several with own numbers, or one pile", () => {
    open();
    type("Name", "Drill");
    price("600");
    fireEvent.change(screen.getByRole("textbox", { name: "How many?" }), { target: { value: "3" } });
    expect(screen.getByTestId("several").textContent).toContain("Drill - 3");
    press("Save 3");
    expect(h.create.mock.calls[0][0]).toMatchObject({ copies: 3, equipment_name: "Drill - 1" });
    press(/Count them together/);
    expect(screen.queryByTestId("several")).toBeNull();
    press("Save");
    expect(h.create.mock.calls[1][0]).toMatchObject({ total_owned_qty: 3, is_bulk_item: true });
  });

  it("more than one location: has to be chosen", () => {
    h.places = [{ warehouse_id: 9, location_name: "Main" }, { warehouse_id: 10, location_name: "Yard" }];
    open();
    type("Name", "Drill");
    price("600");
    save();
    expect(screen.getByText("Choose where it is kept.")).toBeTruthy();
    press("Yard");
    save();
    expect(h.create.mock.calls[0][0].warehouse_id).toBe(10);
  });

  it("a new shop with no groups can make the first one here", async () => {
    h.groups = [];
    h.addGroup.mockResolvedValue({ category: { category_id: 77, category_name: "Pumps" } });
    open();
    type("Name", "Water pump");
    type("Which group?", "Pumps");
    fireEvent.click(await screen.findByRole("option", { name: /Pumps/ }));
    await waitFor(() => expect(h.addGroup).toHaveBeenCalledWith({ category_name: "Pumps" }));
    price("900");
    save();
    await waitFor(() => expect(h.create.mock.calls[0][0].category_id).toBe(77));
  });

  it("no groups and not allowed to make one: says who can", () => {
    h.groups = [];
    h.rights = ["equipment:create"];
    open();
    expect(screen.getByText(/Ask the owner to add one/)).toBeTruthy();
    expect(screen.queryByText("Add a photo")).toBeNull();
  });

  it("a name that is already here offers one more, with its group and price", async () => {
    h.found = [machine()];
    open();
    type("Name", "Drill");
    press(await screen.findByText("Add one more").then(() => "Add one more"));
    await waitFor(() => expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Drill - 9"));
    save();
    expect(h.create.mock.calls[0][0]).toMatchObject({ equipment_name: "Drill - 9", base_rental_price: 700, category_id: 1 });
  });

  it("one that is counted together leads to changing its count", async () => {
    h.found = [machine({ equipment_name: "Plank", is_bulk_item: true, total_owned_qty: 50 })];
    open();
    type("Name", "Plank");
    fireEvent.click(await screen.findByText("Add one more"));
    expect(screen.getByTestId("counted-together").textContent).toContain("You have 50");
    press("Change how many");
    expect((screen.getByRole("textbox", { name: "How many?" }) as HTMLInputElement).value).toBe("50");
  });

  it("a full plan says so before anything is typed", async () => {
    h.next = { serial_number: "EQ-201", room: 0 };
    open();
    expect(await screen.findByText(/Your plan is full/)).toBeTruthy();
    expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("a used number is said beside the number", () => {
    h.create.mockImplementation((_d: any, o: any) => o.onError({ status: 409, code: "number_taken", data: { data: { name: "Old pump" } } }));
    open();
    type("Name", "Drill");
    price("600");
    save();
    expect(screen.getByText('This number is on "Old pump". Write another.')).toBeTruthy();
    expect(screen.getByLabelText("Its number")).toBeTruthy();
  });

  it("no internet: says nothing was saved and keeps what was typed", () => {
    h.create.mockImplementation((_d: any, o: any) => o.onError(new Error("x")));
    open();
    type("Name", "Drill");
    price("600");
    save();
    expect(screen.getByText(/No internet/)).toBeTruthy();
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("Drill");
  });

  it("saved: shows the numbers to write on them; a photo that failed is said", async () => {
    h.create.mockImplementation((_d: any, o: any) => o.onSuccess([machine({ serial_number: "EQ-9" })]));
    h.upload.mockRejectedValue(new Error("x"));
    open();
    type("Name", "Drill");
    price("600");
    fireEvent.change(screen.getByLabelText("Add a photo"), { target: { files: [new File(["x"], "a.jpg", { type: "image/jpeg" })] } });
    await screen.findByTestId("new-photo");
    save();
    const done = await screen.findByTestId("machine-saved");
    expect(within(done).getByText("EQ-9")).toBeTruthy();
    expect(done.textContent).toContain("The photo did not go");
    press("Add another machine");
    expect((screen.getByLabelText("Name") as HTMLInputElement).value).toBe("");
  });

  it("closing asks only when something was typed", () => {
    open();
    press("Close");
    expect(onClose).toHaveBeenCalledTimes(1);
    type("Name", "Drill");
    press("Close");
    expect(screen.getByText("Close without saving?")).toBeTruthy();
    press("No, stay");
    press("Close");
    press("Yes, close");
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("changing a machine", () => {
  it("shows where they are and won't go below what is out or broken", () => {
    open(machine({ is_bulk_item: true, total_owned_qty: 10, rented_qty: 3, defective_qty: 1 }));
    expect(screen.getByTestId("stock-here").textContent).toContain("6");
    fireEvent.change(screen.getByRole("textbox", { name: "How many?" }), { target: { value: "2" } });
    save();
    expect(screen.getByText(/4 are with customers or broken/)).toBeTruthy();
    expect(h.update).not.toHaveBeenCalled();
    expect((screen.getByRole("button", { name: /Each has its own number/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("a new price says old bills stay, and sends only the price", () => {
    open(machine());
    price("800");
    expect(screen.getByText(/Old bills keep the old price/)).toBeTruthy();
    save();
    expect(h.update.mock.calls[0][0]).toEqual({ id: 5, data: { base_rental_price: 800, extra_daily_rate: 800 } });
  });

  it("nothing changed: just closes", () => {
    open(machine());
    save();
    expect(h.update).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });
});
