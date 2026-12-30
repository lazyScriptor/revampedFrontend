import { useContext } from "react";
import { QueryClientContext, useMutation, useQuery } from "@tanstack/react-query";
import { queryClient as appQueryClient } from "@/app/queryClient";
import { api } from "@/lib/api";
import { useAuthStore } from "@/stores/useAuthStore";

// How this shop's bills print: one choice for the whole shop, kept on the server, so every counter
// prints the same bill. Changed in Settings → Bill, never while printing.

export type ReceiptDesign = "classic" | "minimal" | "clear";
export type BillLanguage = "si" | "en";
export type BillPaper = "80mm" | "58mm" | "a4";

export interface BillPrintSettings {
  design: ReceiptDesign;
  language: BillLanguage;
  paper: BillPaper;
  density: "standard" | "compact";
  terms: boolean;
  barcode: boolean;
  idStatus: boolean;
}

export interface BillContact {
  phone: string;
  address: string;
  email: string;
}

export interface BillPrintData {
  bill: BillContact;
  print: BillPrintSettings;
}

export const DEFAULT_BILL_PRINT: BillPrintSettings = {
  design: "classic",
  language: "si",
  paper: "80mm",
  density: "standard",
  terms: true,
  barcode: false,
  idStatus: false,
};

export const BILL_PRINT_KEY = ["config", "bill-print"] as const;

const asObject = (v: unknown): Record<string, any> => {
  if (typeof v === "string") {
    try {
      v = JSON.parse(v);
    } catch {
      return {};
    }
  }
  return v && typeof v === "object" ? (v as Record<string, any>) : {};
};

const oneOf = <T,>(value: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(value as T) ? (value as T) : fallback);

export const normalizeBillPrint = (raw: unknown): BillPrintSettings => {
  const s = asObject(raw);
  const d = DEFAULT_BILL_PRINT;
  return {
    design: oneOf(s.design, ["classic", "minimal", "clear"], d.design),
    language: oneOf(s.language, ["si", "en"], d.language),
    paper: oneOf(s.paper, ["80mm", "58mm", "a4"], d.paper),
    density: oneOf(s.density, ["standard", "compact"], d.density),
    terms: typeof s.terms === "boolean" ? s.terms : d.terms,
    barcode: typeof s.barcode === "boolean" ? s.barcode : d.barcode,
    idStatus: typeof s.idStatus === "boolean" ? s.idStatus : d.idStatus,
  };
};

const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const contactOf = (raw: unknown): BillContact => {
  const c = asObject(raw);
  return { phone: text(c.phone), address: text(c.address), email: text(c.email) };
};

/** What came with the sign-in. Used until the server answers, and when it cannot be reached. */
const fromSignIn = (configData: unknown): BillPrintData => {
  const config = asObject(configData);
  const custom = asObject(config.custom_settings);
  const c = contactOf(custom);
  return {
    bill: { phone: text(config.phone) || c.phone, address: text(config.address) || c.address, email: text(config.email) || c.email },
    print: normalizeBillPrint(custom.bill_print),
  };
};

const readAnswer = (res: any): BillPrintData | null =>
  res?.data?.print ? { bill: contactOf(res.data.bill), print: normalizeBillPrint(res.data.print) } : null;

/** `isFetching` is false once a try has failed: nobody waits for a server that does not answer.
 *  Safe anywhere a bill is drawn, even where no QueryClientProvider is mounted. */
export function useBillPrintData(): BillPrintData & { isFetching: boolean } {
  const configData = useAuthStore((s) => s.user?.configData);
  const signedIn = useAuthStore((s) => s.isAuthenticated);
  const ctx = useContext(QueryClientContext);
  const q = useQuery(
    {
      queryKey: BILL_PRINT_KEY,
      queryFn: async () => readAnswer(await api.get("/config/bill-print")),
      enabled: signedIn,
      staleTime: 60 * 1000,
      gcTime: Infinity,
      retry: 1,
      // Kept between page loads, and dropped when another shop signs in (see lib/queryPersist).
      meta: { persist: true },
    },
    ctx ?? appQueryClient,
  );
  return { ...(q.data ?? fromSignIn(configData)), isFetching: q.isFetching && !q.failureCount };
}

/** Saves the choices. The screen changes at once and goes back if the server refuses. */
export function useSaveBillPrint() {
  const client = useContext(QueryClientContext) ?? appQueryClient;
  return useMutation(
    {
      // One after another, so a quick second tap can never be overwritten by the first.
      scope: { id: "bill-print" },
      mutationFn: async (patch: Partial<BillPrintSettings>) => readAnswer(await api.put("/config/bill-print", patch)),
      onMutate: async (patch) => {
        await client.cancelQueries({ queryKey: BILL_PRINT_KEY });
        const before = client.getQueryData<BillPrintData | null>(BILL_PRINT_KEY);
        const now = before ?? fromSignIn(useAuthStore.getState().user?.configData);
        client.setQueryData<BillPrintData>(BILL_PRINT_KEY, { ...now, print: { ...now.print, ...patch } });
        return { undo: Object.fromEntries(Object.keys(patch).map((k) => [k, (now.print as any)[k]])) as Partial<BillPrintSettings> };
      },
      onError: (_err, _patch, ctx) => {
        // Only what this tap changed goes back; other taps keep theirs.
        client.setQueryData<BillPrintData | null>(BILL_PRINT_KEY, (d) => (d && ctx ? { ...d, print: { ...d.print, ...ctx.undo } } : d ?? null));
      },
    },
    client,
  );
}
