import { describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const voidPayment = vi.hoisted(() => vi.fn(async () => ({})));
vi.mock("../api/activityApi", async (original) => ({ ...(await original<any>()), voidInvoicePayment: voidPayment }));

import { useVoidPayment } from "../hooks/useActivityHooks";

describe("cancelling a payment", () => {
  it("asks again for the bill, the lists, the customer and the dashboard", async () => {
    const client = new QueryClient();
    const spy = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useVoidPayment(), { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
    const onSuccess = vi.fn();
    act(() => result.current.mutate({ invoiceId: 9, paymentId: 1, reason: { key: "other", note: "x" } }, { onSuccess }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(spy.mock.calls.map((c) => c[0]?.queryKey)).toEqual([["invoice", 9], ["invoices"], ["invoice-search"], ["customers"], ["customer-invoices"], ["dashboard", "open-invoices"]]);
  });
});
