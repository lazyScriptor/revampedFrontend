import type { TFunction } from "i18next";
import type { TierSettings } from "../api/customerTiers.api";

export const rupees = (n: number) => `Rs ${Math.round(Number(n || 0)).toLocaleString("en-LK")}`;

/** The figure a level is decided on: points, or money when the shop counts money only. */
export const metricText = (t: TFunction, metric: TierSettings["metric"] | undefined, value: number | null | undefined) =>
  metric === "points"
    ? String(t("customers.badge.pointsShort", { count: Math.round(Number(value || 0)) }))
    : `LKR ${Math.round(Number(value || 0)).toLocaleString()}`;
