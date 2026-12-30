// The made-up bill shown in Settings → Bill, so every choice can be seen before a real bill prints.

const day = (daysAgo: number) => {
  const d = new Date(Date.now() - daysAgo * 86_400_000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const at = (daysAgo: number, time: string) => new Date(`${day(daysAgo)}T${time}:00+05:30`).toISOString();

export const sampleBill = () => ({
  doc_number: "INV-1042",
  status: "Active",
  bill_kind: "rental",
  issued_date: at(2, "09:30"),
  id_card_status: 1,
  held_document_type: "nic",
  Customer: { first_name: "Kasun", last_name: "Silva", phone_number: "0712345678", nic_number: "199012345678", address_line1: "12 Lake Rd" },
  InvoiceLines: [
    {
      line_id: 1,
      borrow_date: day(2),
      expected_return_date: day(-1),
      locked_base_price: 1500,
      locked_minimum_days: 1,
      locked_extra_daily_rate: 1500,
      borrow_quantity: 2,
      line_total_amount: 9000,
      line_status: "Active",
      Equipment: { equipment_name: "Concrete Mixer", serial_number: "CM-03" },
    },
    {
      line_id: 2,
      borrow_date: day(2),
      expected_return_date: day(0),
      actual_return_date: day(1),
      good_returned_qty: 1,
      locked_base_price: 2500,
      locked_minimum_days: 2,
      locked_extra_daily_rate: 2000,
      borrow_quantity: 1,
      line_total_amount: 2500,
      line_status: "Returned",
      Equipment: { equipment_name: "Breaker", serial_number: "BR-1" },
    },
  ],
  Payments: [
    { payment_amount: 3000, method: "Cash", payment_date: at(2, "09:30") },
    { payment_amount: 1000, method: "Bank Transfer", payment_date: at(1, "17:15") },
  ],
  sub_total: 11500,
  transport_fee: 500,
  discount_amount: 200,
  total_amount: 11800,
});
