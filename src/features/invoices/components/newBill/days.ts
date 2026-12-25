/** "27 Dec" from "YYYY-MM-DD", read as a local day. */
export const dayMonth = (value: string, lang: string): string => {
  const [y, m, d] = String(value || "").slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "—";
  return new Date(y, m - 1, d).toLocaleDateString(lang?.startsWith("si") ? "si-LK" : "en-GB", { day: "numeric", month: "short" });
};
