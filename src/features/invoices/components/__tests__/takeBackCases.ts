/** The bill and the choices used to check that the take-back window still sends the same thing. */
export const NOW = new Date("2026-12-25T06:30:00Z");

export const takeBackBill = (retained = true) => ({
  invoice_id: 88,
  status: "Active",
  issued_date: "2026-12-10T04:00:00Z",
  sub_total: "9000",
  total_amount: "9500",
  billed_total_amount: "8000",
  id_card_status: retained ? 1 : 0,
  Customer: { customer_id: 4, first_name: "Nimal", last_name: "Perera", is_id_retained_currently: retained },
  Payments: [{ payment_amount: "500" }],
  InvoiceLines: [
    {
      line_id: 1,
      line_status: "Active",
      borrow_quantity: 4,
      good_returned_qty: 0,
      defective_returned_qty: 0,
      locked_extra_daily_rate: 100,
      locked_minimum_days: 1,
      borrow_date: "2026-12-10",
      expected_return_date: "2026-12-20",
      track_overdue: true,
      accrued_charge: 2000,
      Equipment: { equipment_name: "Angle Grinder", equipment_name_si: "ග්‍රයින්ඩරය" },
    },
    {
      line_id: 2,
      line_status: "Active",
      borrow_quantity: 2,
      good_returned_qty: 0,
      defective_returned_qty: 0,
      locked_extra_daily_rate: 250,
      locked_minimum_days: 1,
      borrow_date: "2026-12-23",
      expected_return_date: "2026-12-23",
      track_overdue: false,
      accrued_charge: 500,
      Equipment: { equipment_name: "Mixer" },
    },
  ],
});

/** What the cashier chooses; each window has its own way of clicking it. */
export interface Choice {
  name: string;
  /** Per line, only what differs from "all back, good". */
  lines?: { good: number; broken: number }[];
  pay?: string;
  payAll?: boolean;
  method?: "Card" | "Transfer" | "Cheque";
  noId?: boolean;
  waive?: boolean;
  date?: string;
}

export const CHOICES: Choice[] = [
  { name: "everything back, nothing paid" },
  { name: "part back with broken ones", lines: [{ good: 2, broken: 1 }, { good: 0, broken: 0 }] },
  { name: "all broken", lines: [{ good: 0, broken: 4 }, { good: 0, broken: 2 }] },
  { name: "typed amount by bank, ID stays", pay: "1250.50", method: "Transfer" },
  { name: "whole balance in cash", payAll: true },
  { name: "money only", lines: [{ good: 0, broken: 0 }, { good: 0, broken: 0 }], pay: "500", method: "Card" },
  { name: "late fee waived", waive: true, payAll: true, method: "Cheque" },
  { name: "past date with a reason", date: "2026-12-22", payAll: true },
  { name: "no ID kept", noId: true },
];
