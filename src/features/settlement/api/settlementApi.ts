import { api } from "@/lib/api";
import type {
  CompleteBillsResponse,
  OpenBillsPage,
  OpenBillsQueryParams,
  SavedSettlement,
  SettlementOverview,
  SettlementPreview,
  SettlementPreviewRequest,
} from "../types";
import {
  normalizeOpenBills,
  normalizeOverview,
  normalizePreview,
  normalizeSaved,
  num,
  unwrapBody,
} from "./normalizeSettlement";

export async function fetchSettlementOverview(customerId: number, signal?: AbortSignal): Promise<SettlementOverview> {
  const res = await api.get(`/customers/${customerId}/settlement/overview`, { signal });
  return normalizeOverview(unwrapBody(res));
}

export async function fetchCustomerOpenBills(
  customerId: number,
  params: OpenBillsQueryParams,
  signal?: AbortSignal,
): Promise<OpenBillsPage> {
  const res = await api.get(`/customers/${customerId}/open-bills`, { params, signal });
  return normalizeOpenBills(unwrapBody(res));
}

/** Drop anything that would reach the server as NaN, null or a negative amount. */
export function cleanRequest(body: SettlementPreviewRequest): SettlementPreviewRequest {
  const ok = (n: unknown) => Number.isFinite(Number(n)) && Number(n) > 0;
  const out: SettlementPreviewRequest = { ...body };
  if (out.payments) {
    out.payments = out.payments.filter((p) => ok(p.amount)).map((p) => ({ ...p, amount: Math.round(num(p.amount) * 100) / 100 }));
    if (out.payments.length === 0) delete out.payments;
  }
  if (out.returns) {
    out.returns = out.returns.filter((r) => ok(r.qty));
    if (out.returns.length === 0) delete out.returns;
  }
  if (out.bill_amounts) {
    const entries = Object.entries(out.bill_amounts).filter(([, v]) => Number.isFinite(Number(v)) && Number(v) >= 0);
    if (entries.length === 0) delete out.bill_amounts;
    else out.bill_amounts = Object.fromEntries(entries.map(([k, v]) => [k, Math.round(Number(v) * 100) / 100]));
  }
  if (out.discounts) {
    out.discounts = out.discounts.filter((d) => ok(d.amount) || ok(d.pct));
    if (out.discounts.length === 0) delete out.discounts;
  }
  if (out.use_wallet_amount !== undefined && !ok(out.use_wallet_amount)) delete out.use_wallet_amount;
  return out;
}

export async function previewCustomerSettlement(
  customerId: number,
  body: SettlementPreviewRequest,
  signal?: AbortSignal,
): Promise<SettlementPreview> {
  const res = await api.post(`/customers/${customerId}/settlement/preview`, cleanRequest(body), { signal });
  return normalizePreview(unwrapBody(res));
}

export async function commitCustomerSettlement(
  customerId: number,
  body: SettlementPreviewRequest & { preview_version: string },
  idempotencyKey: string,
): Promise<SavedSettlement> {
  const res = await api.post(
    `/customers/${customerId}/settlement`,
    { ...cleanRequest(body), preview_version: body.preview_version },
    { headers: { "Idempotency-Key": idempotencyKey } },
  );
  return normalizeSaved(unwrapBody(res));
}

export async function completeSettlementBills(
  customerId: number,
  body: { invoice_ids: number[]; release_id_card: boolean },
): Promise<CompleteBillsResponse> {
  const res: any = unwrapBody(await api.post(`/customers/${customerId}/settlement/complete-bills`, body));
  return {
    completed_invoice_ids: Array.isArray(res?.completed_invoice_ids) ? res.completed_invoice_ids.map(Number) : body.invoice_ids,
    count: num(res?.count),
  };
}

export async function fetchSettlementDetail(settlementId: number, signal?: AbortSignal): Promise<SavedSettlement> {
  const res = await api.get(`/settlements/${settlementId}`, { signal });
  return normalizeSaved(unwrapBody(res));
}
