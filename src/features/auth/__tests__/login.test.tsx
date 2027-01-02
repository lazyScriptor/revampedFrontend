import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import i18n from "@/i18n";
import LoginRoute from "@/routes/login";
import { useAuthStore } from "@/stores/useAuthStore";
import { useGeeStore } from "@/features/gee/useGee";

const { loginUser, navigate } = vi.hoisted(() => ({ loginUser: vi.fn(), navigate: vi.fn() }));
vi.mock("@/features/auth/api/auth.api", () => ({ loginUser, requestPasswordCode: vi.fn(), resetPasswordWithCode: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate, Link: ({ to, children }: any) => <a href={to}>{children}</a> }));

const open = () => render(<QueryClientProvider client={new QueryClient()}><LoginRoute /></QueryClientProvider>);
const fill = (who: string, password: string) => {
  fireEvent.change(screen.getByLabelText("Email or username"), { target: { value: who } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: password } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
};

beforeEach(async () => {
  loginUser.mockReset();
  navigate.mockReset();
  useGeeStore.setState({ shown: true });
  await i18n.changeLanguage("en");
});
afterEach(() => vi.useRealTimers());

it("signs in and opens the person's first page", async () => {
  loginUser.mockResolvedValue({ user: { user_id: 1, username: "kamal", start_page: "invoices" }, token: "t" });
  open();
  fill("kamal", "secret-1");
  await waitFor(() => expect(navigate).toHaveBeenCalledWith({ to: expect.stringMatching(/^\//) }));
  expect(loginUser.mock.calls[0][0]).toEqual({ email: "kamal", password: "secret-1" });
  expect(useAuthStore.getState().isAuthenticated).toBe(true);
});

it("says what is wrong, and stops saying it once you type again", async () => {
  loginUser.mockRejectedValue(new Error("Incorrect email, username or password."));
  open();
  fill("kamal", "wrong-pass");
  expect((await screen.findByRole("alert")).textContent).toBe("Incorrect email, username or password.");
  expect(navigate).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "x" } });
  await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
});

it("does not send an empty form, and keeps no old message after changing the language", async () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
  await waitFor(() => expect(screen.getByLabelText("Email or username").getAttribute("aria-invalid")).toBe("true"));
  expect(loginUser).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "සිංහල" }));
  await waitFor(() => expect(document.querySelector(".door-wrong")).toBeNull());
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(i18n.t("login.signIn", { lng: "si" }));
});

it("shows and hides the password", () => {
  open();
  const box = screen.getByLabelText("Password") as HTMLInputElement;
  expect(box.type).toBe("password");
  fireEvent.click(screen.getByRole("button", { name: "Show password" }));
  expect(box.type).toBe("text");
  fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
  expect(box.type).toBe("password");
});

it.each([[8, "morning", "Good morning."], [13, "afternoon", "Good afternoon."], [18, "evening", "Good evening."], [1, "evening", "Good evening."]])("at %i o'clock it is %s", (hour, time, words) => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2027, 0, 5, hour) });
  const { container } = open();
  expect(container.querySelector(".door")?.getAttribute("data-time")).toBe(time);
  expect(screen.getByText(words)).toBeTruthy();
});

it("Gee shuts his eyes for the password, and opens them when it was wrong", async () => {
  const { Gee } = await import("@/features/gee/mascot.js");
  const made: InstanceType<typeof Gee>[] = [];
  const start = vi.spyOn(Gee.prototype, "start").mockImplementation(function (this: InstanceType<typeof Gee>) { made.push(this); return this; });
  loginUser.mockRejectedValue(new Error("Incorrect"));
  open();
  await waitFor(() => expect(made.length).toBeGreaterThan(0));
  fireEvent.focus(screen.getByLabelText("Password"));
  await waitFor(() => expect(made[0].shut).toBe(true));
  fill("kamal", "wrong-pass");
  await screen.findByRole("alert");
  expect(made[0].shut).toBe(false);
  start.mockRestore();
});

it("leads to the console and to a new password", () => {
  open();
  expect(screen.getByRole("link", { name: "Super admin console" }).getAttribute("href")).toBe("/super-admin/login");
  fireEvent.click(screen.getByRole("button", { name: "Forgot password?" }));
  expect(screen.getByRole("dialog")).toBeTruthy();
});

it("works without Gee", () => {
  useGeeStore.setState({ shown: false });
  open();
  expect(screen.queryByTestId("gee-login")).toBeNull();
  expect(screen.getByRole("button", { name: "Sign in" })).toBeTruthy();
});
