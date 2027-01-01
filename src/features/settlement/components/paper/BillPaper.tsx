/**
 * A bill as a sheet of paper on a desk. Money is liquid that fills it from the bottom:
 * pale for what was paid before, stronger for today's money, green when nothing is owed.
 * One component for the Bills, Payment and Review steps.
 */
import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from "react";
import { Box, ButtonBase, InputBase, Typography, alpha, useTheme } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import CheckIcon from "@mui/icons-material/Check";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import { useTranslation } from "react-i18next";
import { MONO, NUM, billNo, fmtAmount, groupTyping, parseAmount, shortDate } from "../../lib/format";
import { useReducedMotion } from "../../hooks/useSettlementHooks";

export interface PaperItem {
  key: string | number;
  name: string;
  /** Units on the bill line now (before today). */
  qty: number;
  /** All units are already back from earlier. */
  returned?: boolean;
  /** Units out before → after today (review mode). */
  from?: number;
  to?: number;
}

export interface PaperModel {
  invoice_id: number;
  date: string | null;
  age_days?: number | null;
  on_behalf?: string | null;
  id_card_held?: boolean;
  items: PaperItem[];
  total: number;
  paid_before: number;
  discount: number;
  late: number;
  /** Rental for extra days on lines with no due date. */
  extra_days?: number;
  /** Taken off for unused days. */
  early?: number;
  /** Paid more than the bill costs: to hand back. */
  give_back?: number;
  /** Owed before today's money. */
  owed: number;
  discount_reason?: string | null;
}

export interface PaperWas {
  total?: number;
  owed?: number;
  discount?: number;
  late?: number;
  extra_days?: number;
}

export type PaperMode = "bills" | "payment" | "review";

interface BillPaperProps {
  model: PaperModel;
  mode: PaperMode;
  /** Today's money on this bill (payment/review). */
  today?: number;
  ticked?: boolean;
  selectable?: boolean;
  onToggle?: () => void;
  onView?: () => void;
  onTodayChange?: (amount: number | null) => void;
  menu?: ReactNode;
  orderNo?: number | null;
  /** Review: the figures before today, struck through where they changed. */
  was?: PaperWas;
  /** Review after a 409: the server's figures moved for this bill. */
  moved?: boolean;
  onDiscountClick?: (anchor: HTMLElement) => void;
  draggable?: boolean;
  onDragStart?: (e: DragEvent) => void;
  onDragOver?: (e: DragEvent) => void;
  onDrop?: (e: DragEvent) => void;
  testId?: string;
}

const MAX_ITEMS = 5;
/** Opacity of the green "paid in full" fill over white paper. */
export const PAID_FILL_ALPHA = 0.18;
const EASE = "cubic-bezier(.22,.8,.3,1)";

const drift = keyframes`to { transform: translateX(-50%); }`;
const stampIn = keyframes`
  from { opacity: 0; transform: rotate(-9deg) scale(1.5); }
  to { opacity: .92; transform: rotate(-9deg) scale(1); }
`;

const share = (part: number, total: number) => (total > 0 ? Math.max(0, Math.min(1, part / total)) : 0);
const near0 = (n: number) => Math.abs(n) < 0.005;

export function BillPaper({
  model,
  mode,
  today = 0,
  ticked = false,
  selectable = false,
  onToggle,
  onView,
  onTodayChange,
  menu,
  orderNo,
  was,
  moved = false,
  onDiscountClick,
  draggable = false,
  onDragStart,
  onDragOver,
  onDrop,
  testId,
}: BillPaperProps) {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const reduced = useReducedMotion();
  const dark = theme.palette.mode === "dark";

  const showMoney = mode !== "bills";
  const todayAmt = showMoney ? Math.max(0, today) : 0;
  const owedAfter = Math.max(0, model.owed - todayAmt);
  const full = showMoney && model.total > 0 && near0(owedAfter);
  const before = share(model.paid_before, model.total);
  const after = share(model.paid_before + todayAmt, model.total);

  // The wave shows only while the level moves, then the surface goes flat.
  const [moving, setMoving] = useState(false);
  const lastLevel = useRef(after);
  useEffect(() => {
    if (lastLevel.current === after) return;
    lastLevel.current = after;
    if (reduced) return;
    setMoving(true);
    const id = setTimeout(() => setMoving(false), 1100);
    return () => clearTimeout(id);
  }, [after, reduced]);

  const still = alpha(theme.palette.primary.main, dark ? 0.22 : 0.15);
  const water = alpha(theme.palette.primary.main, dark ? 0.38 : 0.3);
  // Light enough that success.dark text keeps 4.5:1 on it (see settlement-data-layer test).
  const green = alpha(theme.palette.success.main, dark ? 0.34 : PAID_FILL_ALPHA);
  const okInk = dark ? theme.palette.success.light : theme.palette.success.dark;
  const ink = theme.palette.text.primary;
  const ink2 = theme.palette.text.secondary;
  const transition = reduced ? "none" : `transform .75s ${EASE}, background-color .35s .35s linear`;

  const shown = model.items.slice(0, MAX_ITEMS);
  const more = model.items.length - shown.length;
  const canTap = Boolean(onToggle) && selectable;

  const handleKey = (e: KeyboardEvent) => {
    if (!canTap || e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onToggle?.();
    }
  };

  const stateLabel = full
    ? t("settlement.paper.paidInFull")
    : t("settlement.paper.owesAria", { amount: fmtAmount(showMoney ? owedAfter : model.owed) });

  return (
    <Box
      data-testid={testId ?? `bill-paper-${model.invoice_id}`}
      data-full={full ? "true" : "false"}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      sx={{
        position: "relative",
        filter: dark
          ? "drop-shadow(0 1px 1px rgba(0,0,0,.4)) drop-shadow(0 8px 14px rgba(0,0,0,.35))"
          : "drop-shadow(0 1px 1px rgba(15,23,42,.10)) drop-shadow(0 8px 14px rgba(15,23,42,.08))",
        transition: reduced ? "none" : `transform .18s ${EASE}`,
        ...(canTap && !reduced ? { "&:hover": { transform: "translateY(-3px)" } } : {}),
        minWidth: 0,
      }}
    >
      {(ticked || orderNo) && (
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            top: -9,
            left: -9,
            zIndex: 2,
            minWidth: 24,
            height: 24,
            px: 0.5,
            borderRadius: 12,
            display: "grid",
            placeItems: "center",
            bgcolor: ticked ? "primary.main" : "text.primary",
            color: ticked ? "primary.contrastText" : "background.paper",
            font: `700 12px/24px ${MONO}`,
          }}
        >
          {ticked ? <CheckIcon sx={{ fontSize: 16 }} /> : orderNo}
        </Box>
      )}

      <Box
        role={canTap ? "checkbox" : "group"}
        aria-checked={canTap ? ticked : undefined}
        aria-label={`${billNo(model.invoice_id)} · ${stateLabel}`}
        tabIndex={canTap ? 0 : undefined}
        onClick={(e) => {
          if (!canTap) return;
          if ((e.target as HTMLElement).closest("input,button,a,[data-no-toggle]")) return;
          onToggle?.();
        }}
        onKeyDown={handleKey}
        sx={{
          position: "relative",
          isolation: "isolate",
          overflow: "hidden",
          bgcolor: "background.paper",
          color: ink,
          minHeight: { xs: 0, sm: 392 },
          display: "flex",
          flexDirection: "column",
          p: { xs: "14px 14px 20px", sm: "16px 16px 22px" },
          borderRadius: "3px 3px 0 0",
          cursor: canTap ? "pointer" : "default",
          lineHeight: 1.45,
          boxShadow: ticked
            ? `inset 0 0 0 2px ${theme.palette.primary.main}`
            : moved
              ? `inset 0 0 0 2px ${theme.palette.warning.main}`
              : "none",
          // Torn bottom edge.
          WebkitMask:
            "conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 14px 100%",
          mask: "conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 14px 100%",
          "&:focus-visible": { outline: "none", boxShadow: `inset 0 0 0 2px ${theme.palette.primary.main}` },
        }}
      >
        {/* Fill: paid earlier (still), today's money (moving), green when nothing is owed. */}
        {showMoney && (
          <>
            <Box
              aria-hidden
              sx={{
                position: "absolute",
                inset: 0,
                zIndex: -1,
                bgcolor: still,
                opacity: full ? 0 : 1,
                transform: `translateY(${(1 - before) * 100}%)`,
              }}
            />
            <Box
              aria-hidden
              data-testid={`bill-fill-${model.invoice_id}`}
              data-level={Math.round(after * 1000) / 1000}
              sx={{
                position: "absolute",
                inset: 0,
                zIndex: -1,
                bgcolor: full ? green : water,
                transform: `translateY(${(todayAmt > 0 ? 1 - after : 1) * 100}%)`,
                transition,
              }}
            >
              <Box
                component="svg"
                viewBox="0 0 400 9"
                preserveAspectRatio="none"
                aria-hidden
                sx={{
                  position: "absolute",
                  left: 0,
                  bottom: "calc(100% - 1px)",
                  width: "200%",
                  height: 9,
                  color: full ? green : water,
                  opacity: moving && !reduced ? 1 : 0,
                  transition: "opacity .3s",
                  animation: moving && !reduced ? `${drift} 1.1s linear infinite` : "none",
                }}
              >
                <path fill="currentColor" d="M0 9V5Q25 0 50 5T100 5T150 5T200 5T250 5T300 5T350 5T400 5V9Z" />
              </Box>
            </Box>
          </>
        )}

        {/* Head */}
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 1 }}>
          <Typography component="span" sx={{ font: `700 17px/1.2 ${MONO}`, letterSpacing: "-.02em", ...NUM }}>
            {billNo(model.invoice_id)}
          </Typography>
          <Typography component="span" sx={{ fontSize: 12.5, color: ink2, whiteSpace: "nowrap", ...NUM }}>
            {shortDate(model.date, i18n.language)}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: "2px", mb: "10px", minHeight: 20 }}>
          <Typography component="span" sx={{ fontSize: 12.5, color: ink2, flex: 1, minWidth: 0, ...NUM }}>
            {model.age_days !== null && model.age_days !== undefined && t("settlement.paper.age", { count: model.age_days })}
            {model.on_behalf ? ` · ${t("settlement.paper.onBehalf", { name: model.on_behalf })}` : ""}
          </Typography>
          {model.id_card_held && (
            <BadgeOutlinedIcon
              titleAccess={t("settlement.paper.idCardHeld")}
              sx={{ fontSize: 17, color: ink2 }}
            />
          )}
          {menu && <Box data-no-toggle sx={{ mr: -1, my: -1 }}>{menu}</Box>}
        </Box>
        <Box component="hr" sx={{ border: 0, borderTop: `1px solid ${ink}`, m: 0 }} />

        {/* Items */}
        <Box component="ul" sx={{ listStyle: "none", m: "9px 0 0", p: 0, display: "grid", gap: "5px", flex: 1, alignContent: "start" }}>
          {shown.map((it) => {
            const comingBack = mode !== "bills" && it.from !== undefined && it.to !== undefined && it.from !== it.to;
            const back = it.returned || (comingBack && it.to === 0);
            return (
              <Box
                component="li"
                key={it.key}
                sx={{ display: "flex", gap: 1, alignItems: "baseline", fontSize: 14, color: back ? ink2 : ink }}
              >
                <Box
                  component="span"
                  sx={{ overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", minWidth: 0 }}
                >
                  {it.name}
                </Box>
                <Box
                  component="b"
                  sx={{
                    ml: "auto",
                    font: `500 13px ${MONO}`,
                    whiteSpace: "nowrap",
                    color: back ? okInk : "inherit",
                    ...NUM,
                  }}
                >
                  {comingBack ? (
                    <Highlight>{t("settlement.paper.fromTo", { from: it.from, to: it.to })}</Highlight>
                  ) : it.returned ? (
                    `✓ ${t("settlement.paper.returned")}`
                  ) : (
                    `× ${it.qty}`
                  )}
                </Box>
              </Box>
            );
          })}
          {more > 0 && (
            <Box component="li" sx={{ fontSize: 13, color: ink2 }}>
              {t("settlement.paper.more", { count: more })}
            </Box>
          )}
          {model.items.length === 0 && (
            <Box component="li" sx={{ fontSize: 13, color: ink2 }}>
              {t("settlement.paper.noItems")}
            </Box>
          )}
        </Box>

        {/* Stamp space */}
        <Box sx={{ height: { xs: 40, sm: 46 }, display: "flex", justifyContent: "flex-end", alignItems: "center", pr: "4px" }}>
          {showMoney && (
            <Box
              aria-hidden={!full}
              data-testid={full ? `paid-stamp-${model.invoice_id}` : undefined}
              sx={{
                border: `2.5px double ${okInk}`,
                color: okInk,
                fontWeight: 700,
                fontSize: 17,
                px: 1.5,
                py: "4px",
                borderRadius: "4px",
                bgcolor: alpha(theme.palette.background.paper, 0.5),
                transform: "rotate(-9deg)",
                opacity: full ? (reduced ? 0.92 : 0) : 0,
                animation: full && !reduced ? `${stampIn} .28s .55s ${EASE} forwards` : "none",
                whiteSpace: "nowrap",
              }}
            >
              {t("settlement.paper.paidInFull")}
            </Box>
          )}
        </Box>
        <Box component="hr" sx={{ border: 0, borderTop: `1px dashed ${alpha(ink, 0.4)}`, m: 0 }} />

        {/* Figures */}
        <Box sx={{ display: "grid", gap: "3px", mt: "9px", fontSize: 13, color: ink2 }}>
          {/* Late charge and discount are already inside Total, so they come before it. */}
          {(model.late > 0 || (was?.late ?? 0) > 0) && (
            <FigureRow label={t("settlement.paper.late")} value={model.late} was={was?.late} />
          )}
          {((model.extra_days ?? 0) > 0 || (was?.extra_days ?? 0) > 0) && (
            <FigureRow label={t("settlement.paper.extraDays")} value={model.extra_days ?? 0} was={was?.extra_days} />
          )}
          {(model.early ?? 0) > 0 && <FigureRow label={t("settlement.paper.unusedDays")} value={-(model.early ?? 0)} />}
          {(model.discount > 0 || (was?.discount ?? 0) > 0) && (
            <FigureRow
              label={t("settlement.paper.discount")}
              value={model.discount}
              was={was?.discount}
              note={model.discount_reason}
              onClick={onDiscountClick}
            />
          )}
          <FigureRow label={t("settlement.paper.total")} value={model.total} was={was?.total} />
          <FigureRow label={t("settlement.paper.paidBefore")} value={model.paid_before} />
          {(model.give_back ?? 0) > 0 && <FigureRow label={t("settlement.paper.giveBack")} value={model.give_back ?? 0} mark />}
          {mode === "review" && todayAmt > 0 && (
            <FigureRow label={t("settlement.paper.paidToday")} value={todayAmt} was={0} mark />
          )}
        </Box>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mt: 1, gap: 1 }}>
          <Typography component="span" sx={{ fontSize: 14, color: ink2 }}>
            {t("settlement.paper.owed")}
          </Typography>
          <Typography
            component="b"
            data-testid={`paper-owed-${model.invoice_id}`}
            sx={{
              font: `700 ${25}px/1.1 ${MONO}`,
              fontSize: { xs: 20, sm: 25 },
              letterSpacing: "-.02em",
              color: full ? okInk : ink,
              ...NUM,
            }}
          >
            {mode === "review" && was?.owed !== undefined && !near0(was.owed - owedAfter) ? (
              <>
                <Was>{fmtAmount(was.owed)}</Was>
                <Highlight>{fmtAmount(owedAfter)}</Highlight>
              </>
            ) : (
              fmtAmount(showMoney ? owedAfter : model.owed)
            )}
          </Typography>
        </Box>

        {mode === "payment" && (
          <TodayField invoiceId={model.invoice_id} value={todayAmt} max={model.owed} onChange={onTodayChange} />
        )}
        {onView && (
          <ButtonBase
            data-no-toggle
            onClick={onView}
            sx={{
              alignSelf: "flex-end",
              mt: 1,
              fontSize: 13,
              color: "text.secondary",
              textDecoration: "underline",
              textUnderlineOffset: 3,
              textDecorationColor: alpha(ink, 0.25),
              borderRadius: 1,
              px: 0.5,
            }}
          >
            {t("settlement.paper.viewBill")}
          </ButtonBase>
        )}
      </Box>
    </Box>
  );
}

function Was({ children }: { children: ReactNode }) {
  return (
    <Box component="span" sx={{ textDecoration: "line-through", color: "text.secondary", fontWeight: 400, mr: 0.75 }}>
      {children}
    </Box>
  );
}

/** A highlighter-pen stroke behind new figures. */
export function Highlight({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const pen = alpha(theme.palette.warning.light, theme.palette.mode === "dark" ? 0.45 : 0.75);
  return (
    <Box
      component="mark"
      sx={{
        background: `linear-gradient(100deg, transparent 1%, ${pen} 3% 96%, transparent 99%)`,
        color: "inherit",
        px: "4px",
        mx: "-4px",
      }}
    >
      {children}
    </Box>
  );
}

function FigureRow({
  label,
  value,
  was,
  note,
  mark = false,
  onClick,
}: {
  label: string;
  value: number;
  was?: number;
  note?: string | null;
  mark?: boolean;
  onClick?: (anchor: HTMLElement) => void;
}) {
  const changed = was !== undefined && !near0(was - value);
  const content = (
    <>
      <Box component="span" sx={{ minWidth: 0, textAlign: "left" }}>
        {label}
        {note ? (
          <Box component="span" sx={{ display: "block", fontSize: 12.5 }}>
            {changed ? <Highlight>{note}</Highlight> : note}
          </Box>
        ) : null}
      </Box>
      <Box component="b" sx={{ ml: "auto", font: `500 13px ${MONO}`, whiteSpace: "nowrap", color: "text.primary", ...NUM }}>
        {changed && !mark && !near0(was!) ? <Was>{fmtAmount(was!)}</Was> : null}
        {changed || mark ? <Highlight>{fmtAmount(value)}</Highlight> : fmtAmount(value)}
      </Box>
    </>
  );
  const sx = { display: "flex", gap: 1, alignItems: "baseline", width: "100%", font: "inherit", color: "inherit" } as const;
  return onClick ? (
    <ButtonBase data-no-toggle onClick={(e) => onClick(e.currentTarget)} sx={{ ...sx, borderRadius: 1, justifyContent: "flex-start" }}>
      {content}
    </ButtonBase>
  ) : (
    <Box sx={sx}>{content}</Box>
  );
}

function TodayField({
  invoiceId,
  value,
  max,
  onChange,
}: {
  invoiceId: number;
  value: number;
  max: number;
  onChange?: (n: number | null) => void;
}) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [draft, setDraft] = useState<string | null>(null);
  const id = `paper-today-${invoiceId}`;
  return (
    <Box data-no-toggle sx={{ display: "flex", alignItems: "center", gap: 0.75, mt: 1.25, minHeight: 36 }}>
      <Typography component="label" htmlFor={id} sx={{ fontSize: 13, color: "text.secondary", flex: 1 }}>
        {t("settlement.paper.today")}
      </Typography>
      <InputBase
        id={id}
        value={draft ?? (value > 0 ? fmtAmount(value) : "")}
        placeholder="0"
        onFocus={(e) => {
          setDraft(value > 0 ? fmtAmount(value) : "");
          requestAnimationFrame(() => e.target.select());
        }}
        onBlur={() => setDraft(null)}
        onChange={(e) => {
          const el = e.target as HTMLInputElement;
          const g = groupTyping(el.value, el.selectionStart ?? el.value.length);
          setDraft(g.text);
          requestAnimationFrame(() => el.setSelectionRange?.(g.caret, g.caret));
          const n = parseAmount(e.target.value);
          onChange?.(n === null ? null : Math.min(n, max));
        }}
        slotProps={{
          input: {
            inputMode: "decimal",
            autoComplete: "off",
            "aria-label": t("settlement.paper.todayFor", { bill: billNo(invoiceId) }),
          },
        }}
        sx={{
          width: 104,
          border: `1px solid ${theme.palette.divider}`,
          borderRadius: "6px",
          bgcolor: alpha(theme.palette.background.paper, 0.78),
          px: 1,
          py: "2px",
          "& input": { textAlign: "right", font: `600 14px ${MONO}`, ...NUM, p: "4px 0" },
          "&.Mui-focused": { borderColor: "primary.main" },
        }}
      />
    </Box>
  );
}
