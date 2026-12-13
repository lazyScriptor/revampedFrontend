// The Permissions screen rendered with real /matrix replies captured from a local shop database
// (people's names replaced with Staff1, Staff2…).
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@mui/material/styles";
import { createAppTheme } from "@/app/theme";
import "@/i18n";
import threeRoles from "./fixtures/matrix-shop-3-roles.json";
import fiveRoles from "./fixtures/matrix-shop-5-roles.json";

const apiGet = vi.fn();
const apiPut = vi.fn();
const assign = vi.fn();
const toast = { showSuccess: vi.fn(), showError: vi.fn(), showToast: vi.fn(), showWarning: vi.fn(), showInfo: vi.fn() };

vi.mock("@/lib/api", () => ({ api: { get: (...a: unknown[]) => apiGet(...a), put: (...a: unknown[]) => apiPut(...a), post: vi.fn() } }));
vi.mock("@/features/admin/api/admin.api", () => ({
  roleApi: { assignPermissions: (...a: unknown[]) => assign(...a), deleteRole: vi.fn(), createRole: vi.fn() },
  userApi: {},
}));
vi.mock("@/components/ui/AppToast", () => ({ useToast: () => toast }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children, to }: any) => <a href={to}>{children}</a> }));
vi.mock("@/features/admin/components/RoleFormDrawer", () => ({ default: () => null }));

import PermissionsPage from "../PermissionsPage";

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ThemeProvider theme={createAppTheme()}>
        <PermissionsPage />
      </ThemeProvider>
    </QueryClientProvider>,
  );

const serve = (fixture: unknown) => apiGet.mockResolvedValue(JSON.parse(JSON.stringify(fixture)));
const cell = (role: string, permission: string) => screen.getByRole("checkbox", { name: `${role}: ${permission}` }) as HTMLInputElement;

beforeEach(() => {
  [apiGet, apiPut, assign, ...Object.values(toast)].forEach((f) => f.mockReset());
  assign.mockResolvedValue({});
  apiPut.mockResolvedValue({});
});

describe("Permissions page: roles view", () => {
  it("shows groups, a column per role, and locks the Administrator column", async () => {
    serve(threeRoles);
    renderPage();
    expect(await screen.findByText("Bills & POS")).toBeInTheDocument();
    for (const g of ["Payments & discounts", "Returns", "Customers", "Cash locker", "Staff, roles & permissions"]) expect(screen.getAllByText(g).length).toBeGreaterThan(0);
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByText("Manager")).toBeInTheDocument();
    expect(screen.getByText("Technician")).toBeInTheDocument();
    const adminBox = cell("Admin", "See bills");
    expect(adminBox).toBeChecked();
    expect(adminBox).toBeDisabled();
    expect(screen.getByText(/of 94 shown/)).toBeInTheDocument();
  });

  it("ticking is a draft: a bar counts changes, Discard clears them, nothing is sent", async () => {
    serve(threeRoles);
    renderPage();
    await screen.findByText("Bills & POS");
    const box = cell("Technician", "Delete equipment");
    const was = box.checked;
    fireEvent.click(box);
    expect(cell("Technician", "Delete equipment").checked).toBe(!was);
    expect(await screen.findByText(/1 change/)).toBeInTheDocument();
    expect(assign).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Discard" }));
    expect(cell("Technician", "Delete equipment").checked).toBe(was);
    expect(screen.queryByText(/1 change/)).not.toBeInTheDocument();
  });

  it("Save sends the whole permission list for each changed role, then Undo puts it back", async () => {
    serve(threeRoles);
    renderPage();
    await screen.findByText("Bills & POS");
    const rolePerms = (name: string) => (threeRoles.data.roles as any[]).find((r) => r.role_name === name).Permissions.map((p: any) => p.permission_id) as number[];
    const techId = (threeRoles.data.roles as any[]).find((r) => r.role_name === "Technician").role_id as number;
    const target = (threeRoles.data.permissions as any[]).find((p) => p.permission_code === "equipment:delete").permission_id as number;
    const before = rolePerms("Technician");
    expect(before).not.toContain(target);

    fireEvent.click(cell("Technician", "Delete equipment"));
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(assign).toHaveBeenCalledTimes(1));
    expect(assign.mock.calls[0][0]).toBe(techId);
    expect(assign.mock.calls[0][1]).toEqual([...before, target].sort((a, b) => a - b));
    await waitFor(() => expect(toast.showSuccess).toHaveBeenCalled());

    const undo = await screen.findByRole("button", { name: "Undo" });
    fireEvent.click(undo);
    await waitFor(() => expect(assign).toHaveBeenCalledTimes(2));
    expect(assign.mock.calls[1]).toEqual([techId, [...before].sort((a, b) => a - b)]);
  });

  it("a group tick grants the whole group in the draft", async () => {
    serve(threeRoles);
    renderPage();
    await screen.findByText("Bills & POS");
    const name = "Technician: all of Equipment & categories";
    const groupBox = () => screen.getByRole("checkbox", { name }) as HTMLInputElement;
    expect(groupBox().checked).toBe(false); // this real role lacks at least one of them
    fireEvent.click(groupBox());
    expect(cell("Technician", "Delete equipment")).toBeChecked();
    expect(cell("Technician", "Delete categories")).toBeChecked();
    expect(groupBox()).toBeChecked();
    expect(groupBox().getAttribute("data-indeterminate")).toBe("false");
    fireEvent.click(cell("Technician", "Delete equipment"));
    expect(groupBox().getAttribute("data-indeterminate")).toBe("true");
  });

  it("searches label, description and code, and can show risky rows only", async () => {
    serve(threeRoles);
    renderPage();
    await screen.findByText("Bills & POS");
    fireEvent.change(screen.getByRole("textbox", { name: "Search permissions" }), { target: { value: "recorded phone calls" } });
    expect(await screen.findByText("Listen to recordings")).toBeInTheDocument();
    expect(screen.queryByText("Delete any bill")).not.toBeInTheDocument();
    fireEvent.change(screen.getByRole("textbox", { name: "Search permissions" }), { target: { value: "" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Risky only" }));
    expect(await screen.findByText("Delete any bill")).toBeInTheDocument();
    expect(screen.queryByText("See bills")).not.toBeInTheDocument();
  });

  it("keeps working with five roles, and shows codes the list does not know under Other", async () => {
    serve(fiveRoles);
    renderPage();
    expect(await screen.findByText("Inventory Manager")).toBeInTheDocument();
    expect(screen.queryByText("tesy")).not.toBeInTheDocument(); // a deleted role is not offered
    expect(screen.getAllByText("Other (not in the list)").length).toBeGreaterThan(0);
  });

  it("arrow keys move between boxes", async () => {
    serve(threeRoles);
    renderPage();
    await screen.findByText("Bills & POS");
    const first = cell("Manager", "See bills");
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowDown" });
    expect(document.activeElement).toBe(cell("Manager", "Make bills"));
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(document.activeElement).toBe(cell("Technician", "Make bills"));
  });
});

describe("Permissions page: people and compare", () => {
  it("lists people with their count of personal changes; an administrator is told overrides do not apply", async () => {
    serve(fiveRoles);
    renderPage();
    await screen.findByText("Bills & POS");
    fireEvent.click(screen.getByRole("button", { name: "People" }));
    const row = await screen.findByRole("button", { name: /Staff6 Sample/ });
    expect(within(row).getByLabelText("2 personal changes")).toBeInTheDocument();
    fireEvent.click(row);
    expect(await screen.findByText(/Administrators have every permission/)).toBeInTheDocument();
  });

  it("an Allow for someone shows as given to this person and nothing is sent until Save", async () => {
    serve(fiveRoles);
    renderPage();
    await screen.findByText("Bills & POS");
    fireEvent.click(screen.getByRole("button", { name: "People" }));
    fireEvent.click(await screen.findByRole("button", { name: /Staff4 Sample/ }));
    const group = await screen.findByRole("group", { name: "Personal setting for Delete any bill" });
    fireEvent.click(within(group).getByRole("button", { name: "Allow" }));
    expect(await screen.findByText("Given to this person")).toBeInTheDocument();
    expect(apiPut).not.toHaveBeenCalled();
  });

  it("setting a personal Deny is a draft and is saved in one request for that person", async () => {
    serve(fiveRoles);
    renderPage();
    await screen.findByText("Bills & POS");
    fireEvent.click(screen.getByRole("button", { name: "People" }));
    fireEvent.click((await screen.findAllByText("Staff1 Sample"))[0]);
    const group = await screen.findByRole("group", { name: "Personal setting for See bills" });
    fireEvent.click(within(group).getByRole("button", { name: "Deny" }));
    expect(await screen.findByText(/1 change/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(apiPut).toHaveBeenCalledTimes(1));
    expect(apiPut.mock.calls[0][0]).toMatch(/\/permission-management\/user-overrides\/\d+$/);
    expect(apiPut.mock.calls[0][1].changes).toEqual([{ permissionId: expect.any(Number), grantType: "revoke" }]);
  });

  it("compare shows only the differences between two roles", async () => {
    serve(fiveRoles);
    renderPage();
    await screen.findByText("Bills & POS");
    fireEvent.click(screen.getByRole("button", { name: "Compare" }));
    for (const [label, name] of [["First", "Inventory Manager"], ["Second", "Technician"]]) {
      const input = screen.getByRole("combobox", { name: label });
      fireEvent.focus(input);
      fireEvent.keyDown(input, { key: "ArrowDown" });
      fireEvent.click(await screen.findByRole("option", { name }));
    }
    expect(await screen.findByText(/\d+ differences?/)).toBeInTheDocument();
  });
});
