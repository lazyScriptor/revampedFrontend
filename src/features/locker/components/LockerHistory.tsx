import { useState } from "react";
import { Box, Button, ButtonBase, Chip, CircularProgress, Dialog, IconButton, InputBase, Tooltip, Typography } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import LockOpenOutlinedIcon from "@mui/icons-material/LockOpenOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import { useTranslation } from "react-i18next";

import { formatDateTime } from "@/lib/dates";
import { useToast } from "@/components/ui/AppToast";
import { useCancelMove, useLockerHistory, useLockerTiles, useReviewCount, useSetFloat, useTileMoves } from "../hooks/useLocker";
import type { LockerCount, LockerTile } from "../api/locker.api";
import { isZero, money, personName, toNum } from "../lib/locker";
import { useTileName } from "../lib/tileName";
import { PictureFace, TileFace } from "./art";
import { cleanAmount } from "./MoneyPad";

const card = { bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: "16px", overflow: "hidden" } as const;
const nums = { fontVariantNumeric: "tabular-nums" } as const;
const KIND_ICON = { START: PlayArrowIcon, OPENING: LockOpenOutlinedIcon, CLOSING: LockOutlinedIcon } as const;
const useDayWords = () => {
  const { t } = useTranslation();
  return { today: t("time.today"), yesterday: t("time.yesterday") };
};

/** Everything one person took and brought back. */
function PersonDialog({ tile, onClose }: { tile: LockerTile | null; onClose: () => void }) {
  const { t } = useTranslation();
  const { showError } = useToast();
  const tileName = useTileName();
  const words = useDayWords();
  const { data: moves, isLoading } = useTileMoves(tile?.tile_id ?? null);
  const cancel = useCancelMove();
  const name = tileName(tile);
  return (
    <Dialog open={!!tile} onClose={onClose} maxWidth="xs" fullWidth slotProps={{ paper: { "aria-label": name, sx: { borderRadius: "16px" } } }}>
      {tile && (
        <>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, p: 1.75 }}>
            <TileFace tile={tile} name={name} size={64} />
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography noWrap component="h2" sx={{ fontWeight: 800, fontSize: "1.15rem" }}>{name}</Typography>
              <Balance value={tile.balance ?? 0} />
            </Box>
            <IconButton onClick={onClose} aria-label={t("common.close")} sx={{ width: 44, height: 44, borderRadius: "10px", bgcolor: "surface.muted" }}><CloseIcon /></IconButton>
          </Box>
          <Box sx={{ overflowY: "auto" }}>
            {isLoading ? (
              <Box sx={{ display: "flex", justifyContent: "center", p: 3 }}><CircularProgress size={26} /></Box>
            ) : !moves?.length ? (
              <Typography color="text.secondary" sx={{ p: 2 }}>{t("locker.people.none")}</Typography>
            ) : (
              moves.map((m) => {
                const struck = m.cancelled_at ? { textDecoration: "line-through", color: "text.disabled" } : {};
                return (
                  <Box key={m.move_id} sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 52, px: 1.75, borderTop: "1px solid", borderColor: "divider" }}>
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography sx={{ fontWeight: 600, ...nums, ...struck }}>{formatDateTime(m.createdAt, words)}</Typography>
                      <Typography variant="caption" color="text.secondary">{personName(m.RecordedBy)}</Typography>
                    </Box>
                    <Typography sx={{ fontWeight: 800, ...nums, color: m.direction === "OUT" ? "error.main" : "success.dark", ...struck }}>{m.direction === "OUT" ? "−" : "+"}{money(m.amount)}</Typography>
                    {!m.cancelled_at && (
                      <Tooltip title={t("locker.cash.cancelHint")}>
                        <IconButton aria-label={`${t("locker.cash.cancelHint")}: ${money(m.amount)}`} disabled={cancel.isPending} onClick={() => cancel.mutate(m.move_id, { onError: (err: any) => showError(err?.message || t("locker.errors.saveFailed")) })} sx={{ width: 44, height: 44, mr: -1 }}>
                          <CloseIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                );
              })
            )}
          </Box>
        </>
      )}
    </Dialog>
  );
}

function Balance({ value }: { value: number }) {
  const { t } = useTranslation();
  return (
    <Typography component="span" sx={{ display: "block", fontWeight: 800, ...nums, color: isZero(value) ? "text.secondary" : value > 0 ? "error.main" : "success.dark" }}>
      {isZero(value) ? t("locker.people.clear") : t(value > 0 ? "locker.cash.owes" : "locker.cash.shopOwes", { amount: money(Math.abs(value)) })}
    </Typography>
  );
}

function CountRow({ c }: { c: LockerCount }) {
  const { t } = useTranslation();
  const { showSuccess } = useToast();
  const review = useReviewCount();
  const words = useDayWords();
  const diff = toNum(c.difference);
  const mismatch = !isZero(diff);
  const Icon = KIND_ICON[c.kind];

  return (
    <Box sx={{ px: 1.5, py: 1.25, borderTop: "1px solid", borderColor: "divider", "&:first-of-type": { borderTop: 0 }, bgcolor: mismatch && !c.reviewed_at ? "warning.light" : "transparent" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
        <Icon color="action" titleAccess={t(`locker.kind.${c.kind}`)} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ fontWeight: 700, ...nums }}>{formatDateTime(c.counted_at, words)}</Typography>
          <Typography variant="caption" color="text.secondary">{personName(c.CountedBy)}</Typography>
        </Box>
        {toNum(c.sent_home) > 0 && (
          <Tooltip describeChild title={t("locker.history.sentHome", { amount: money(c.sent_home) })}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, fontWeight: 800, color: "success.dark", ...nums }}>
              <PictureFace picture="home" size={26} />
              {money(c.sent_home)}
            </Box>
          </Tooltip>
        )}
        <Tooltip describeChild title={`${t("locker.history.counted", { amount: money(c.counted_amount) })}${c.expected_amount === null ? "" : ` · ${t("locker.history.expected", { amount: money(c.expected_amount) })}`}`}>
          <Typography sx={{ fontWeight: 800, minWidth: 64, textAlign: "right", ...nums }}>{money(c.counted_amount)}</Typography>
        </Tooltip>
      </Box>
      {mismatch && (
        <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1, mt: 1, pl: 4.5 }}>
          <Chip size="small" color={diff < 0 ? "error" : "warning"} label={t(diff < 0 ? "locker.diff.short" : "locker.diff.over", { amount: money(Math.abs(diff)) })} sx={{ fontWeight: 800, ...nums }} />
          {c.reason && <Typography variant="body2" sx={{ flex: 1, minWidth: 120 }}>{c.reason}</Typography>}
          {c.reviewed_at ? (
            <Tooltip title={t("locker.history.acceptedBy", { name: personName(c.ReviewedBy) || "—", time: formatDateTime(c.reviewed_at, words) })}>
              <CheckIcon color="success" />
            </Tooltip>
          ) : (
            <Button variant="contained" disableElevation startIcon={<CheckIcon />} disabled={review.isPending} onClick={() => review.mutate({ count_id: c.count_id }, { onSuccess: () => showSuccess(t("locker.history.accepted")) })} sx={{ minHeight: 44, ml: "auto", fontWeight: 800 }}>
              {t("locker.history.accept")}
            </Button>
          )}
        </Box>
      )}
    </Box>
  );
}

/** Owner: who owes what, every count, and the float. */
export function LockerHistory({ float }: { float: number }) {
  const { t } = useTranslation();
  const { showSuccess } = useToast();
  const tileName = useTileName();
  const { data, isLoading } = useLockerHistory(true);
  const { data: tiles = [] } = useLockerTiles();
  const setFloat = useSetFloat();
  const [draft, setDraft] = useState<string | null>(null);
  const [person, setPerson] = useState<number | null>(null);
  const people = tiles.filter((x) => x.kind === "person" && (!x.is_hidden || !isZero(x.balance)));

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
      {people.length > 0 && (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", lg: "repeat(3, minmax(0, 1fr))" }, gap: 1 }}>
          {people.map((p) => (
            <ButtonBase key={p.tile_id} onClick={() => setPerson(p.tile_id)} sx={{ ...card, p: 1.25, gap: 1.5, justifyContent: "flex-start", textAlign: "left" }}>
              <TileFace tile={p} name={tileName(p)} size={56} />
              <Box sx={{ minWidth: 0 }}>
                <Typography noWrap sx={{ fontWeight: 700, fontSize: "1.05rem" }}>{tileName(p)}</Typography>
                <Balance value={p.balance ?? 0} />
              </Box>
            </ButtonBase>
          ))}
        </Box>
      )}

      <Box sx={card}>
        {isLoading ? (
          <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}><CircularProgress size={28} /></Box>
        ) : !data?.rows.length ? (
          <Typography color="text.secondary" sx={{ p: 2 }}>{t("locker.history.empty")}</Typography>
        ) : (
          data.rows.map((c) => <CountRow key={c.count_id} c={c} />)
        )}
      </Box>

      <Box sx={{ ...card, p: 1.5, display: "flex", alignItems: "center", gap: 1.5 }}>
        <Tooltip describeChild title={t("locker.floatHint")}>
          <Typography sx={{ flex: 1, fontWeight: 800 }}>{t("locker.float")}</Typography>
        </Tooltip>
        <InputBase value={draft ?? String(float)} onChange={(e) => setDraft(cleanAmount(e.target.value))} slotProps={{ input: { "aria-label": t("locker.float"), inputMode: "decimal" } }} sx={{ width: 120, height: 46, px: 1.5, border: "1px solid", borderColor: "border.strong", borderRadius: "10px", fontWeight: 800, "& input": { textAlign: "right", ...nums } }} />
        {draft !== null && draft !== "" && Number(draft) !== float && (
          <Button variant="contained" disableElevation disabled={setFloat.isPending} onClick={() => setFloat.mutate(Number(draft), { onSuccess: () => { setDraft(null); showSuccess(t("locker.floatSaved")); } })} sx={{ height: 46 }}>
            {t("common.save")}
          </Button>
        )}
      </Box>

      <PersonDialog tile={tiles.find((x) => x.tile_id === person) ?? null} onClose={() => setPerson(null)} />
    </Box>
  );
}
