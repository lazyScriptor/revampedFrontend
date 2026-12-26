/** What to say on this day (YYYY-MM-DD): days left, then Merry Christmas, then Happy New Year. */
export function greeting(today: string): { key: "daysLeft" | "merry" | "newYear"; count: number; year: string } {
  const [year, month, day] = today.split("-").map(Number);
  if (month === 12 && day < 25) return { key: "daysLeft", count: 25 - day, year: "" };
  return month === 12 ? { key: "merry", count: 0, year: "" } : { key: "newYear", count: 0, year: String(year) };
}
