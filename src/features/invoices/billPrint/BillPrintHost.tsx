import { useEffect, useRef, useState } from "react";
import { Alert, Snackbar } from "@mui/material";
import { useTranslation } from "react-i18next";
import { isNativePhoneApp } from "@/features/phone-assistant/lib/nativeBridge";
import { shareElementAsPdf } from "@/features/phone-assistant/lib/sharePdf";
import { useInvoiceSignatures } from "@/features/signatures/hooks/useSignatures";
import { useReceiptSettings } from "@/features/retail/receipts/useReceiptSettings";
import { InvoiceReceipt } from "../components/InvoiceReceipt";
import { handlePrintInvoice } from "../hooks/useInvoiceHooks";
import { printOptionsFor } from "./printOptions";
import { useBillPrintData } from "./settings";
import { useBillPrintStore, type PrintJob } from "./useBillPrint";

interface Message {
  key: number;
  tone: "success" | "warning" | "error";
  text: string;
}

/** Never keep the customer waiting for a slow line: after this the bill prints with what is known. */
const WAIT_MS = 1500;

function Printing({ job, shortSaleReceipt, onDone }: { job: PrintJob; shortSaleReceipt: boolean; onDone: (ok: boolean, message: Omit<Message, "key"> | null) => void }) {
  const { t } = useTranslation();
  const { print, isFetching } = useBillPrintData();
  const signatures = useInvoiceSignatures(!job.draftData && Number(job.invoice?.invoice_id) ? Number(job.invoice.invoice_id) : null);
  const [late, setLate] = useState(false);
  const started = useRef(false);
  const domId = `bill-print-${job.key}`;
  const ready = late || (!isFetching && (!signatures.isFetching || !!signatures.failureCount));

  useEffect(() => {
    const timer = setTimeout(() => setLate(true), WAIT_MS);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    const number = job.invoice?.invoice_id;
    const title = job.draftData
      ? t("invoices.billPrint.estimateTitle", { lng: print.language })
      : t("invoices.billPrint.billTitle", { lng: print.language, id: number ?? "" });

    void (async () => {
      try {
        if (isNativePhoneApp()) {
          // The phone has no bill printer: hand over a PDF.
          const ok = await shareElementAsPdf(domId, `${job.draftData ? "quote" : "invoice"}-${number || "bill"}.pdf`);
          onDone(ok, { tone: ok ? "success" : "error", text: ok ? t("invoices.billPrint.pdfReady") : t("invoices.billPrint.pdfFailed") });
          return;
        }
        const result = await handlePrintInvoice(domId, printOptionsFor(job, print, title, shortSaleReceipt));
        if (result?.method === "direct") {
          onDone(true, { tone: "success", text: job.draftData ? t("invoices.billPrint.estimatePrinted") : t("invoices.billPrint.billPrinted", { id: number }) });
        } else if (result?.method === "dialog") {
          // A4 always goes through the browser's own window. Anything else means the bill printer did not answer.
          onDone(false, result.reason === "A4" ? null : { tone: "warning", text: t("invoices.billPrint.printerSilent") });
        } else {
          onDone(false, { tone: "error", text: t("invoices.billPrint.failed") });
        }
      } catch (err) {
        console.error("Bill could not be printed:", err);
        onDone(false, { tone: "error", text: t("invoices.billPrint.failed") });
      }
    })();
  }, [ready, job, print, shortSaleReceipt, domId, onDone, t]);

  return <InvoiceReceipt id={domId} invoice={job.invoice} isDraft={!!job.draftData} draftData={job.draftData} customNotes={job.note} />;
}

/** Prints the bills the app asks for, out of sight, and says in one line how it went. */
export function BillPrintHost() {
  const job = useBillPrintStore((s) => s.queue[0]);
  const finish = useBillPrintStore((s) => s.finish);
  const [message, setMessage] = useState<Message | null>(null);
  const [open, setOpen] = useState(false);
  // Fetched as soon as the app opens, so the first bill of the day does not wait for them.
  useBillPrintData();
  const { shortSaleReceipt } = useReceiptSettings();

  useEffect(() => {
    if (job) setOpen(false);
  }, [job]);

  return (
    <>
      {job && (
        <Printing
          key={job.key}
          job={job}
          shortSaleReceipt={shortSaleReceipt}
          onDone={(ok, said) => {
            finish(job.key, ok);
            if (!said) return;
            setMessage({ key: job.key, ...said });
            setOpen(true);
          }}
        />
      )}
      <Snackbar
        key={message?.key}
        open={open}
        autoHideDuration={message?.tone === "success" ? 2500 : 9000}
        onClose={(_, why) => why !== "clickaway" && setOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          severity={message?.tone ?? "success"}
          variant="filled"
          onClose={message?.tone === "success" ? undefined : () => setOpen(false)}
          sx={{ fontWeight: 700, fontSize: 15, alignItems: "center", borderRadius: "12px", fontVariantNumeric: "tabular-nums" }}
        >
          {message?.text}
        </Alert>
      </Snackbar>
    </>
  );
}
