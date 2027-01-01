import { Box, Chip, Typography } from "@mui/material";
import LockOpenOutlinedIcon from "@mui/icons-material/LockOpenOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { useTranslation } from "react-i18next";

import { formatDateTime, formatDisplayDate } from "@/lib/dates";
import { useLockerTiles } from "../hooks/useLocker";
import type { LockerStatus } from "../api/locker.api";
import { isZero, money, personName, toNum } from "../lib/locker";
import { DrawerArt, PictureFace } from "./art";
import { PictureAmount } from "./CountParts";
import { MovementRow } from "./MovementRow";

const card = { bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: "16px", overflow: "hidden" } as const;
const nums = { fontVariantNumeric: "tabular-nums" } as const;

function CardTitle({ title, amount }: { title: string; amount: string }) {
  return (
    <Box sx={{ px: 1.5, py: 1.25, display: "flex", justifyContent: "space-between", gap: 1, bgcolor: "surface.muted", fontWeight: 800, ...nums }}>
      <span>{title}</span>
      <span>{amount}</span>
    </Box>
  );
}

/** Today in lines: what stays and goes home, every entry since the last count, advances being held. */
export function LockerToday({ status }: { status: LockerStatus }) {
  const { t } = useTranslation();
  const { data: tiles = [] } = useLockerTiles();
  const sendHome = status.send_home ?? 0;
  const words = { today: t("time.today"), yesterday: t("time.yesterday") };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Box sx={{ display: "flex", gap: 1, "& > *": { border: "1px solid", borderColor: "divider" } }}>
        <PictureAmount
          picture={<DrawerArt size={38} />}
          label={t("locker.keepInDrawer")}
          amount={status.keep}
          hint={<Typography variant="caption" color="text.secondary" sx={{ ...nums, display: { xs: "none", sm: "block" } }}>{t("locker.keepBreakdown", { float: money(status.float), advances: money(status.held_total), count: status.held.length })}</Typography>}
        />
        {!status.blind && <PictureAmount picture={<PictureFace picture="home" />} label={t(sendHome < 0 ? "locker.topUpLabel" : "locker.sendHome")} amount={Math.abs(sendHome)} tone={sendHome < 0 ? "warning.dark" : "success.dark"} />}
      </Box>

      {status.todays_counts.length > 0 && (
        <Box sx={card}>
          {status.todays_counts.map((c) => {
            const closing = c.kind === "CLOSING";
            const diff = toNum(c.difference);
            return (
              <Box key={c.count_id} sx={{ display: "flex", alignItems: "center", gap: 1.25, px: 1.5, py: 1, borderTop: "1px solid", borderColor: "divider", "&:first-of-type": { borderTop: 0 } }}>
                {closing ? <LockOutlinedIcon color="action" /> : <LockOpenOutlinedIcon color="action" />}
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 700 }}>{t(`locker.kind.${c.kind}`)}</Typography>
                  <Typography variant="caption" color="text.secondary" sx={nums}>{[formatDateTime(c.counted_at, words), personName(c.CountedBy)].filter(Boolean).join(" · ")}</Typography>
                </Box>
                {!isZero(diff) && <Chip size="small" color={diff < 0 ? "error" : "warning"} label={t(diff < 0 ? "locker.diff.short" : "locker.diff.over", { amount: money(Math.abs(diff)) })} sx={{ fontWeight: 700, ...nums }} />}
                <Typography sx={{ fontWeight: 800, ...nums }}>{money(c.counted_amount)}</Typography>
              </Box>
            );
          })}
        </Box>
      )}

      <Box sx={card}>
        <CardTitle title={t("locker.entriesTitle")} amount={status.drawer_change === null ? "" : `${status.drawer_change < 0 ? "−" : "+"}${money(Math.abs(status.drawer_change))}`} />
        {status.movements.length === 0 ? (
          <Typography color="text.secondary" sx={{ p: 2 }}>{t("locker.noEntries")}</Typography>
        ) : (
          <Box>{[...status.movements].reverse().map((m) => <MovementRow key={m.id} m={m} tiles={tiles} />)}</Box>
        )}
      </Box>

      <Box sx={card}>
        <CardTitle title={t("locker.heldTitle")} amount={money(status.held_total)} />
        {status.held.length === 0 ? (
          <Typography color="text.secondary" sx={{ p: 2 }}>{t("locker.noHeld")}</Typography>
        ) : (
          status.held.map((h) => (
            <Box key={h.invoice_id} sx={{ display: "flex", alignItems: "center", gap: 1.25, px: 1.5, py: 1, borderTop: "1px solid", borderColor: "divider" }}>
              <PictureFace picture="bill" size={40} />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography noWrap sx={{ fontWeight: 700 }}>{h.customer_name || `INV-${h.invoice_id}`}</Typography>
                <Typography variant="caption" color="text.secondary" sx={nums}>
                  {[formatDisplayDate(h.issued_date), `INV-${h.invoice_id}`, h.refunded > 0 ? t("locker.refundedPart", { amount: money(h.refunded) }) : null].filter(Boolean).join(" · ")}
                </Typography>
                {h.all_back && <Box><Chip size="small" color="warning" label={t("locker.allBack")} sx={{ fontWeight: 700, maxWidth: "100%" }} /></Box>}
              </Box>
              <Typography sx={{ fontWeight: 800, ...nums }}>{money(h.held)}</Typography>
            </Box>
          ))
        )}
      </Box>
    </Box>
  );
}
