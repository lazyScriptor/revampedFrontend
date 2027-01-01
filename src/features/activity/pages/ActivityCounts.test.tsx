import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@/i18n";
import { useAuthStore } from "@/stores/useAuthStore";

const get = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api", () => ({ api: { get }, default: { get } }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }));

import { ActivityOrCounts } from "./ActivityCounts";

const show = (features: Record<string, boolean>, topAdmin = true) => {
  useAuthStore.setState({ isAuthenticated: true, user: { username: "a", topAdmin, plan: { tier: "Basic", features, limits: {} } } as any, hasPermission: () => true } as any);
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ActivityOrCounts full={() => <p>whole page</p>} />
    </QueryClientProvider>,
  );
};

describe("ActivityOrCounts", () => {
  beforeEach(() => {
    get.mockReset().mockResolvedValue({ status: "success", data: { bills: 7, payments: 11 } });
  });

  it("shows only the two numbers, with the rest locked, and asks for nothing else", async () => {
    show({ activity: false, "activity.counts": true, "locked.activity": true });
    expect(await screen.findByText("7")).toBeTruthy();
    expect(screen.getByText("11")).toBeTruthy();
    expect(screen.getByTestId("activity-locked-rest")).toBeTruthy();
    expect(get.mock.calls.map((c) => c[0])).toEqual(["/activity/counts"]);
  });

  it("shows the locked part to the top admin only, and only while the console shows it", async () => {
    show({ activity: false, "activity.counts": true, "locked.activity": true }, false);
    expect(await screen.findByText("7")).toBeTruthy();
    expect(screen.queryByTestId("activity-locked-rest")).toBeNull();
  });

  it("is the whole page when Activity is on", () => {
    show({ activity: true, "activity.counts": true });
    expect(screen.getByText("whole page")).toBeTruthy();
    expect(get).not.toHaveBeenCalled();
  });
});
