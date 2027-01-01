import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Button, ButtonBase, Drawer, InputBase, Snackbar, Tooltip, Typography, useMediaQuery } from "@mui/material";
import { alpha, useTheme } from "@mui/material/styles";
import AddIcon from "@mui/icons-material/Add";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import CloseIcon from "@mui/icons-material/Close";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import WarningAmberIcon from "@mui/icons-material/WarningAmberOutlined";
import { useTranslation } from "react-i18next";

import { useToast } from "@/components/ui/AppToast";
import { useCancelMove, useLockerTiles, useRecordMove } from "../hooks/useLocker";
import type { Direction, LockerStatus, LockerTile } from "../api/locker.api";
import { isZero, money } from "../lib/locker";
import { useTileName } from "../lib/tileName";
import { DirectionArt, DrawerArt, TileFace } from "./art";
import { MoneyPad } from "./MoneyPad";
import { MovementRow } from "./MovementRow";
import { TileEditor } from "./TileEditor";

const REPEAT_MS = 60 * 1000;
const BACK_TO_OUT_MS = 2200;

/** Who or what → how much → one press. Red while cash leaves the drawer, green while it comes in. */
export function CashScreen({ status, editing, canManage, drawerRef }: { status: LockerStatus; editing: boolean; canManage: boolean; drawerRef: React.RefObject<HTMLElement | null> }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down("lg"));
  const calm = useMediaQuery("(prefers-reduced-motion: reduce)");
  const { showError } = useToast();
  const tileName = useTileName();
  const { data: tiles = [] } = useLockerTiles();
  const record = useRecordMove();
  const cancel = useCancelMove();

  const [dir, setDir] = useState<Direction>("OUT");
  const [picked, setPicked] = useState<number | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [again, setAgain] = useState(false);
  const [done, setDone] = useState<{ move_id: number; text: string } | null>(null);
  const [editor, setEditor] = useState<{ tile: LockerTile | null } | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const backTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(backTimer.current), []);

  const out = dir === "OUT";
  const go = out ? theme.palette.error.main : theme.palette.success.dark;
  const stage = out ? alpha(theme.palette.error.main, 0.16) : alpha(theme.palette.success.main, 0.24);
  const visible = tiles.filter((x) => editing || !x.is_hidden);
  const tile = tiles.find((x) => x.tile_id === picked) ?? null;
  const value = Number(amount) || 0;
  const expected = status.expected_now ?? 0;
  const warning = !out || !value || status.blind ? null : value > expected ? t("locker.cash.only", { amount: money(Math.max(0, expected)) }) : expected - value < status.held_total ? t("locker.cash.advances") : null;

  const clear = useCallback(() => {
    setPicked(null);
    setAmount("");
    setNote("");
    setAgain(false);
  }, []);
  useEffect(() => clear(), [editing, clear]);
  useEffect(() => setAgain(false), [amount, dir]);

  const choose = (x: LockerTile) => {
    if (editing) return setEditor({ tile: x });
    window.clearTimeout(backTimer.current);
    const same = picked === x.tile_id;
    clear();
    if (!same) setPicked(x.tile_id);
  };

  const fly = (tileId: number, direction: Direction, text: string) => {
    const a = grid.current?.querySelector(`[data-tile="${tileId}"]`)?.getBoundingClientRect();
    const b = drawerRef.current?.getBoundingClientRect();
    if (calm || !a || !b || !document.body.animate) return;
    const centre = (r: DOMRect) => [r.left + Math.min(r.width, 190) / 2 - 28, r.top + r.height / 2 - 16];
    const [from, to] = direction === "IN" ? [centre(a), centre(b)] : [centre(b), centre(a)];
    const chip = document.createElement("div");
    chip.textContent = text;
    chip.setAttribute("aria-hidden", "true");
    Object.assign(chip.style, { position: "fixed", zIndex: "1500", left: `${from[0]}px`, top: `${from[1]}px`, background: direction === "IN" ? theme.palette.success.dark : theme.palette.error.main, color: "#fff", fontWeight: "800", borderRadius: "6px", padding: "7px 13px", pointerEvents: "none", fontVariantNumeric: "tabular-nums" });
    document.body.append(chip);
    const move = `translate(${to[0] - from[0]}px, ${to[1] - from[1]}px)`;
    chip.animate([{ transform: "none" }, { transform: move, opacity: 1, offset: 0.85 }, { transform: `${move} scale(.6)`, opacity: 0 }], { duration: 620, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = () => chip.remove();
  };

  const save = () => {
    if (!tile || !value || record.isPending) return;
    const repeated = status.movements.some((m) => !m.cancelled && m.tile_id === tile.tile_id && Math.abs(m.amount) === value && m.amount < 0 === out && Date.now() - new Date(m.at).getTime() < REPEAT_MS);
    if (repeated && !again) return setAgain(true);
    record.mutate(
      { tile_id: tile.tile_id, direction: dir, amount: value, note: note.trim() || undefined },
      {
        onSuccess: (move) => {
          fly(tile.tile_id, dir, money(value));
          setDone({ move_id: move.move_id, text: `${tileName(tile)} ${out ? "−" : "+"}${money(value)}` });
          clear();
          // Back to Out by itself, so nobody records the next one the wrong way round.
          if (!out) backTimer.current = window.setTimeout(() => setDir("OUT"), BACK_TO_OUT_MS);
        },
        onError: (err: any) => showError(err?.message || t("locker.errors.saveFailed")),
      },
    );
  };

  const undo = () => {
    if (!done) return;
    cancel.mutate(done.move_id, { onError: (err: any) => showError(err?.message || t("locker.errors.saveFailed")) });
    setDone(null);
  };

  const direction = (d: Direction) => {
    const on = dir === d;
    return (
      <Tooltip describeChild title={t(d === "OUT" ? "locker.cash.outHint" : "locker.cash.inHint")} enterDelay={600}>
        <ButtonBase
          role="radio"
          aria-checked={on}
          onClick={() => { window.clearTimeout(backTimer.current); setDir(d); if (d === "IN" && tile?.kind === "expense") clear(); }}
          sx={{ height: { xs: 66, md: 72 }, borderRadius: "12px", gap: { xs: 1.25, md: 1.75 }, fontSize: { xs: "1.25rem", md: "1.4rem" }, fontWeight: 800, bgcolor: on ? go : alpha(theme.palette.background.paper, 0.55), color: on ? "#fff" : "text.secondary", transition: "background-color .2s, color .2s" }}
        >
          <DirectionArt dir={d} hole={on ? go : theme.palette.background.paper} />
          {t(d === "OUT" ? "locker.cash.out" : "locker.cash.in")}
        </ButtonBase>
      </Tooltip>
    );
  };

  const pad = (
    <Box
      component="form"
      onSubmit={(e) => { e.preventDefault(); save(); }}
      onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); clear(); } }}
      sx={{ p: 1.75, display: "flex", flexDirection: "column", gap: 1.25 }}
    >
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minHeight: 56 }}>
        {tile ? <TileFace tile={tile} name={tileName(tile)} size={56} /> : <Box sx={{ width: 56, height: 56, borderRadius: "11px", border: "2px solid", borderColor: "divider" }} />}
        {/* The warning sits beside the face, so the save button never moves under a finger. */}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography noWrap sx={{ fontWeight: 700, fontSize: "1.1rem", lineHeight: 1.3 }}>{tileName(tile)}</Typography>
          {warning && (
            <Box role="status" sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, maxWidth: "100%", bgcolor: "warning.light", color: "warning.dark", borderRadius: "8px", px: 1, py: 0.25, fontWeight: 700, fontSize: "0.9rem", lineHeight: 1.3, fontVariantNumeric: "tabular-nums" }}>
              <WarningAmberIcon fontSize="small" />
              {warning}
            </Box>
          )}
        </Box>
        {phone && (
          <ButtonBase onClick={clear} aria-label={t("common.close")} sx={{ width: 46, height: 46, borderRadius: "10px", bgcolor: "surface.muted" }}>
            <CloseIcon />
          </ButtonBase>
        )}
      </Box>
      {tile?.kind === "other" && (
        <InputBase value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("locker.cash.whatFor")} slotProps={{ input: { "aria-label": t("locker.cash.whatFor"), maxLength: 200 } }} sx={{ height: 46, px: 1.5, border: "1px solid", borderColor: "border.strong", borderRadius: "10px", fontSize: "1rem" }} />
      )}
      <MoneyPad key={picked ?? "none"} value={amount} onChange={setAmount} label={t("common.amount")} colour={go} autoFocus={!!tile && tile.kind !== "other"} />
      <ButtonBase
        type="submit"
        disabled={!tile || !value || record.isPending}
        aria-label={tile ? `${tileName(tile)} ${t(out ? "locker.cash.out" : "locker.cash.in")} ${money(value)}` : t("common.save")}
        sx={{ height: 68, borderRadius: "12px", gap: 1.5, fontSize: "1.45rem", fontWeight: 800, fontVariantNumeric: "tabular-nums", bgcolor: go, color: "#fff", transition: "background-color .2s", "&.Mui-disabled": { bgcolor: "surface.sunken", color: "text.disabled" } }}
      >
        {!tile ? (
          <DrawerArt size={42} />
        ) : again ? (
          `${t("locker.cash.again")} ${money(value)}`
        ) : (
          <>
            {out ? <DrawerArt size={42} /> : <TileFace tile={tile} name={tileName(tile)} size={44} />}
            <ArrowForwardIcon />
            {out ? <TileFace tile={tile} name={tileName(tile)} size={44} /> : <DrawerArt size={42} />}
            {value > 0 && <span>{money(value)}</span>}
          </>
        )}
      </ButtonBase>
    </Box>
  );

  const recent = [...status.movements].reverse().filter((m) => m.move_id).slice(0, 5);

  return (
    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "minmax(0, 1fr) 340px" }, gap: 1.5, alignItems: "start" }}>
      <Box sx={{ bgcolor: stage, borderRadius: "16px", p: { xs: 1.25, md: 1.75 }, transition: "background-color .28s" }}>
        <Box role="radiogroup" aria-label={t("locker.title")} sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.25, mb: 1.75 }}>
          {direction("OUT")}
          {direction("IN")}
        </Box>
        <Box ref={grid} sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(3, minmax(0, 1fr))", sm: "repeat(auto-fill, minmax(130px, 1fr))" }, gap: { xs: 1.1, md: 1.5 } }}>
          {visible.map((x) => {
            const name = tileName(x);
            const on = picked === x.tile_id;
            const off = !editing && !out && x.kind === "expense";
            const owes = !editing && x.balance !== undefined && !isZero(x.balance) ? x.balance : 0;
            return (
              <Tooltip describeChild key={x.tile_id} enterDelay={600} title={owes ? t(owes > 0 ? "locker.cash.owes" : "locker.cash.shopOwes", { amount: money(Math.abs(owes)) }) : ""}>
                <span style={{ display: "block", minWidth: 0 }}>
                  <ButtonBase
                    data-tile={x.tile_id}
                    aria-label={name}
                    aria-pressed={on}
                    disabled={off}
                    onClick={() => choose(x)}
                    sx={{ position: "relative", width: "100%", display: "flex", flexDirection: "column", borderRadius: "14px", overflow: "hidden", bgcolor: "background.paper", transition: "transform .12s, opacity .2s", opacity: off ? 0.35 : x.is_hidden ? 0.5 : 1, boxShadow: on ? `0 0 0 4px ${go}` : `0 1px 0 ${alpha(go, 0.3)}`, "&:active": { transform: "scale(.96)" }, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: 2 } }}
                  >
                    <Box sx={{ position: "relative", width: "100%", height: { xs: 92, md: 108 } }}>
                      <TileFace tile={x} name={name} />
                      {owes !== 0 && (
                        <Box component="span" sx={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 24, display: "grid", placeItems: "center", bgcolor: owes < 0 ? "success.dark" : "rgba(15,23,42,.82)", color: "#fff", fontSize: "0.85rem", fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
                          {owes < 0 ? "+" : ""}
                          {money(Math.abs(owes))}
                        </Box>
                      )}
                      {editing && (
                        <Box component="span" sx={{ position: "absolute", top: 8, left: 8, width: 30, height: 30, borderRadius: "8px", bgcolor: "secondary.main", color: "secondary.contrastText", display: "grid", placeItems: "center" }}>
                          <EditOutlinedIcon sx={{ fontSize: 17 }} />
                        </Box>
                      )}
                    </Box>
                    <Typography noWrap component="span" sx={{ width: "100%", px: 0.75, lineHeight: "42px", textAlign: "center", fontWeight: 700, fontSize: { xs: "0.92rem", md: "1.05rem" }, bgcolor: on ? go : "transparent", color: on ? "#fff" : "text.primary" }}>
                      {name}
                    </Typography>
                  </ButtonBase>
                </span>
              </Tooltip>
            );
          })}
          {canManage && (editing || !tiles.some((x) => x.kind === "person" && !x.is_hidden)) && (
            <ButtonBase onClick={() => setEditor({ tile: null })} sx={{ flexDirection: "column", minHeight: 134, borderRadius: "14px", border: "2px solid", borderColor: alpha(go, 0.35), color: "text.secondary", fontWeight: 700, gap: 0.5 }}>
              <AddIcon sx={{ fontSize: 40 }} />
              {t("locker.edit.add")}
            </ButtonBase>
          )}
        </Box>
      </Box>

      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
        {phone ? (
          <Drawer anchor="bottom" open={!!tile} onClose={clear} slotProps={{ paper: { sx: { width: "100%", maxWidth: 480, mx: "auto", borderRadius: "20px 20px 0 0", borderTop: `6px solid ${go}`, maxHeight: "100dvh", pb: "env(safe-area-inset-bottom)" } } }}>
            {pad}
          </Drawer>
        ) : (
          <Box sx={{ bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: "16px" }}>{pad}</Box>
        )}
        {recent.length > 0 && (
          <Box sx={{ bgcolor: "background.paper", border: "1px solid", borderColor: "divider", borderRadius: "16px", overflow: "hidden" }}>
            {recent.map((m) => <MovementRow key={m.id} m={m} tiles={tiles} />)}
          </Box>
        )}
      </Box>

      <Snackbar
        open={!!done}
        autoHideDuration={7000}
        onClose={(_, why) => { if (why !== "clickaway") setDone(null); }}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        message={<Typography component="span" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{done?.text}</Typography>}
        action={<Button variant="contained" disableElevation onClick={undo} sx={{ minHeight: 44, fontWeight: 800 }}>{t("locker.cash.undo")}</Button>}
      />
      <TileEditor open={!!editor} tile={editor?.tile ?? null} onClose={() => setEditor(null)} />
    </Box>
  );
}
