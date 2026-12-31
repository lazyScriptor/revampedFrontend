/**
 * Hardware items typed on a bill. The name is for the shop only: a bill or message for the customer
 * shows "Item 1", "Item 2" and the amount. They are in the bill's total, never in the rental accounts.
 */
export interface HardwareItem {
  name: string;
  amount: number;
}

const round = (n: number) => Math.round(n * 100) / 100;

export const hardwareTotal = (items: { amount: number }[]): number => round(items.reduce((sum, i) => sum + (Number(i.amount) || 0), 0));

/** The hardware on a saved bill, a draft or a print copy. */
export const hardwareOf = (bill: any): HardwareItem[] => {
  const raw = bill?.hardware_items;
  return Array.isArray(raw) ? raw.map((i) => ({ name: String(i?.name ?? ""), amount: Number(i?.amount) || 0 })) : [];
};

/** What a receipt may know: the amounts, without the names. */
export const hardwareAmounts = (bill: any): number[] => hardwareOf(bill).map((i) => i.amount);

/** Rent + transport − discount, and the hardware on top: the discount never takes from the hardware. */
export const rentalBillTotal = (rent: number, fees: { transport?: number; discount?: number }, hardware: number): number =>
  round(Math.max(0, rent + (Number(fees.transport) || 0) - (Number(fees.discount) || 0)) + hardware);
