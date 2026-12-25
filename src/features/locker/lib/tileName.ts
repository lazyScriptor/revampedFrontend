import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type { LockerTile } from "../api/locker.api";

/** The button's own name, or its built-in name in the current language. */
export const useTileName = () => {
  const { t } = useTranslation();
  return useCallback(
    (tile?: Pick<LockerTile, "name" | "system_key"> | null) => tile?.name || (tile?.system_key ? t(`locker.tile.${tile.system_key}`) : ""),
    [t],
  );
};
