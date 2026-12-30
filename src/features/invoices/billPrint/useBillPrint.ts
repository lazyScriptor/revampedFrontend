import { create } from "zustand";
import { useTranslation } from "react-i18next";
import { isNativePhoneApp } from "@/features/phone-assistant/lib/nativeBridge";
import type { IconName } from "@/components/ui/pictures";
import type { BillToPrint } from "./printOptions";

export type PrintJob = BillToPrint & { key: number; of: string };

const ofBill = (b: BillToPrint) => (b.draftData ? "estimate" : String(b.invoice?.invoice_id ?? ""));

interface PrintState {
  /** Bills on their way to the printer; the first one is being printed. */
  queue: PrintJob[];
  /** The bill that has just come out, for a moment. */
  printed: string | null;
  /** Prints now, no questions. A second press for the same bill does nothing until it is out. */
  print: (bill: BillToPrint) => boolean;
  finish: (key: number, ok: boolean) => void;
}

let nextKey = 1;
const SHOW_DONE_MS = 2500;

/** One bill at a time, for the whole app. BillPrintHost does the work. */
export const useBillPrintStore = create<PrintState>((set, get) => ({
  queue: [],
  printed: null,
  print: (bill) => {
    const of = ofBill(bill);
    const { queue, printed } = get();
    if (printed === of || queue.some((j) => j.of === of)) return false;
    set({ queue: [...queue, { ...bill, key: nextKey++, of }] });
    return true;
  },
  finish: (key, ok) => {
    const job = get().queue.find((j) => j.key === key);
    if (!job) return;
    set((s) => ({ queue: s.queue.filter((j) => j.key !== key), printed: ok ? job.of : s.printed }));
    if (ok) setTimeout(() => get().printed === job.of && set({ printed: null }), SHOW_DONE_MS);
  },
}));

/** What a print button shows for one bill: Print bill → Printing… → Printed ✓. */
export function useBillPrint(which: number | string | null | undefined) {
  const { t } = useTranslation();
  const of = String(which ?? "");
  const waiting = useBillPrintStore((s) => !!of && s.queue.some((j) => j.of === of));
  const done = useBillPrintStore((s) => !!of && s.printed === of);
  const print = useBillPrintStore((s) => s.print);
  const phone = isNativePhoneApp();
  const label = waiting
    ? t("invoices.billPrint.printing")
    : done
      ? phone
        ? t("invoices.billPrint.ready")
        : t("invoices.billPrint.printed")
      : phone
        ? t("invoices.billPrint.sharePdf")
        : t("invoices.billWindow.printBill");
  const icon: IconName = done && !waiting ? "ok" : "print";
  return { print, busy: waiting || done, label, icon };
}
