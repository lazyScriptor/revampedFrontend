import { useAuthStore } from "@/stores/useAuthStore";

/** The shop's time zone; the date helpers fall back to Colombo. */
export const useShopTimeZone = () => useAuthStore((s) => (s.user?.configData as { timezone?: string } | undefined)?.timezone);
