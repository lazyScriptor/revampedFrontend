import { tk } from "@/i18n/marker";

/** What the server says when a payment cannot be cancelled or brought back, in simple words. */
const WORDS: Record<string, string> = {
  admin_password_required: tk("invoices.payErr.passwordRequired"),
  admin_password_wrong: tk("invoices.payErr.passwordWrong"),
  admin_password_locked: tk("invoices.payErr.passwordLocked"),
  payment_already_cancelled: tk("invoices.payErr.alreadyCancelled"),
  payment_not_cancelled: tk("invoices.payErr.notCancelled"),
  refund_depends_on_payment: tk("invoices.payErr.refundDepends"),
  refund_exceeds_paid: tk("invoices.payErr.refundExceeds"),
  wallet_too_low: tk("invoices.payErr.walletLow"),
  invoice_completed: tk("invoices.payErr.completed"),
  payment_in_settlement: tk("invoices.payErr.inSettlement"),
};

export const paymentErrorText = (error: any, t: (key: string) => string): string => {
  const code = String(error?.code || error?.data?.code || error?.data?.errorCode || "");
  return WORDS[code] ? t(WORDS[code]) : error?.message || t("errors.unexpected");
};
