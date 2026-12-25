import { Box, IconButton, MenuItem, Select, Tooltip, Typography } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { useTranslation } from "react-i18next";

import { formatDateTime } from "@/lib/dates";
import { useToast } from "@/components/ui/AppToast";
import { METHOD_LABELS, PAYMENT_METHODS } from "@/features/invoices/lib/paymentMethods";
import { useCancelMove, useChangePaymentMethod } from "../hooks/useLocker";
import type { LockerTile, Movement } from "../api/locker.api";
import { money } from "../lib/locker";
import { useTileName } from "../lib/tileName";
import { PictureFace, TileFace } from "./art";

/** One line of the drawer's story: picture, who, when, how much. */
export function MovementRow({ m, tiles }: { m: Movement; tiles: LockerTile[] }) {
  const { t } = useTranslation();
  const { showSuccess, showError } = useToast();
  const tileName = useTileName();
  const change = useChangePaymentMethod();
  const cancel = useCancelMove();
  const failed = (err: any) => showError(err?.message || t("locker.errors.saveFailed"));

  const tile = tiles.find((x) => x.tile_id === m.tile_id);
  const known = (PAYMENT_METHODS as readonly string[]).includes(m.method);
  const title = tile ? tileName(tile) : m.payment_id ? m.customer_name || `INV-${m.invoice_id}` : m.description || t("locker.move.expense");
  const detail = [
    formatDateTime(m.at, { today: t("time.today"), yesterday: t("time.yesterday") }),
    m.payment_id ? `INV-${m.invoice_id}` : m.note,
    m.payment_id && m.type !== "payment" ? t(`locker.move.${m.type}`) : null,
    m.by,
  ].filter(Boolean).join(" · ");
  const struck = m.cancelled ? { textDecoration: "line-through", color: "text.disabled" } : {};

  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, px: 1.5, py: 1, borderTop: "1px solid", borderColor: "divider", "&:first-of-type": { borderTop: 0 }, opacity: m.in_drawer || m.cancelled ? 1 : 0.6 }}>
      {tile ? <TileFace tile={tile} name={title} size={40} /> : <PictureFace picture="bill" size={40} />}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: 700, fontSize: "0.95rem", ...struck }}>{title}</Typography>
        <Typography noWrap variant="caption" color="text.secondary" sx={{ display: "block", fontVariantNumeric: "tabular-nums", ...struck }}>{detail}</Typography>
      </Box>
      {m.payment_id && (
        <Select
          size="small"
          variant="standard"
          disableUnderline
          value={known ? m.method : ""}
          displayEmpty
          renderValue={(v) => (v ? t(METHOD_LABELS[v as keyof typeof METHOD_LABELS]) : m.method)}
          disabled={change.isPending}
          onChange={(e) => change.mutate({ payment_id: m.payment_id as number, method: e.target.value }, { onSuccess: () => showSuccess(t("locker.methodChanged")), onError: failed })}
          slotProps={{ input: { "aria-label": t("locker.methodFor", { id: m.invoice_id }) } }}
          sx={{ flexShrink: 0, maxWidth: 108, borderRadius: "8px", bgcolor: "surface.muted", fontSize: "0.8rem", fontWeight: 700, "& .MuiSelect-select": { py: 1, pl: 1.25 } }}
        >
          {PAYMENT_METHODS.map((pm) => (
            <MenuItem key={pm} value={pm}>{t(METHOD_LABELS[pm])}</MenuItem>
          ))}
        </Select>
      )}
      <Typography sx={{ flexShrink: 0, fontWeight: 800, fontVariantNumeric: "tabular-nums", color: m.amount < 0 ? "error.main" : "success.dark", ...struck }}>
        {m.amount < 0 ? "−" : "+"}
        {money(Math.abs(m.amount))}
      </Typography>
      {m.can_cancel && (
        <Tooltip title={t("locker.cash.cancelHint")}>
          <IconButton aria-label={`${t("locker.cash.cancelHint")}: ${title} ${money(Math.abs(m.amount))}`} disabled={cancel.isPending} onClick={() => cancel.mutate(m.move_id as number, { onError: failed })} sx={{ width: 44, height: 44, mr: -1 }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </Box>
  );
}
