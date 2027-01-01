import { PlanPart } from "@/features/plan/usePlan";
import { useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useInvoiceSignatures } from "../hooks/useSignatures";
import { SignatureCaptureDialog } from "./SignatureCaptureDialog";

interface Props {
  invoiceId: number;
  /** Draws the button: whether both people have signed, its words, and what a press does. */
  children: (button: { signed: boolean; label: string; onClick: () => void }) => ReactNode;
}

/** Gets the customer's and the shop's signature on the phone; both then print on the bill. */
export function BillSignatureButton(props: Props) {
  return <PlanPart feature="invoices.signature"><SignatureButton {...props} /></PlanPart>;
}

function SignatureButton({ invoiceId, children }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { data } = useInvoiceSignatures(invoiceId);
  const has = (role: string) => (data?.signatures || []).some((s) => s.role === role);
  const signed = has("CUSTOMER") && has("OPERATOR");
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["signatures", "byInvoice", invoiceId] });

  return (
    <>
      {children({ signed, label: signed ? t("invoices.billPrint.signed") : t("invoices.billPrint.sign"), onClick: () => setOpen(true) })}
      <SignatureCaptureDialog
        open={open}
        onClose={() => {
          setOpen(false);
          void refresh();
        }}
        invoiceId={invoiceId}
        checkpoint="EQUIPMENT_DISPATCHED"
        required_roles={["CUSTOMER", "OPERATOR"]}
        onCompleted={() => void refresh()}
      />
    </>
  );
}
