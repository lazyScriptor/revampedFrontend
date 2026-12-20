import { useState } from "react";
import {
  Box,
  Button,
  ButtonBase,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Typography,
  alpha,
  useTheme,
} from "@mui/material";
import { keyframes } from "@mui/material/styles";
import CheckIcon from "@mui/icons-material/Check";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import LockOpenOutlinedIcon from "@mui/icons-material/LockOpenOutlined";
import AutorenewOutlinedIcon from "@mui/icons-material/AutorenewOutlined";
import { useTranslation } from "react-i18next";
import { useReducedMotion } from "@/features/settlement/hooks/useSettlementHooks";
import { formatDateTime } from "@/lib/dates";
import {
  HELD_DOCUMENT_TYPES,
  heldDocumentLabelKey,
  type ConcreteDocumentType,
  type HeldDocumentType,
} from "./heldDocument";

const MONO = "'JetBrains Mono', monospace";
const EASE = "cubic-bezier(.22,.8,.3,1)";

// One-shot gentle tilt on mount to hint that the card can be tapped to flip — never loops while idle.
const inviteTilt = keyframes`
  0% { transform: rotateY(0deg) rotateX(0deg); }
  45% { transform: rotateY(-7deg) rotateX(2deg); }
  100% { transform: rotateY(0deg) rotateX(0deg); }
`;

/** Distinct inline SVG illustration per document type (no real government artwork or emblems). */
export function DocumentIllustration({
  type,
  size = "md",
  muted = false,
}: {
  type: HeldDocumentType;
  size?: "sm" | "md" | "lg";
  muted?: boolean;
}) {
  const theme = useTheme();
  const dark = theme.palette.mode === "dark";
  const dims =
    size === "sm"
      ? { width: 34, height: 24 }
      : size === "lg"
        ? { width: 72, height: 48 }
        : { width: 52, height: 36 };

  const opacity = muted ? 0.5 : 1;

  if (type === "nic") {
    const body = dark ? alpha(theme.palette.info.main, 0.24) : alpha(theme.palette.info.main, 0.14);
    const stroke = theme.palette.info.dark;
    const accent = theme.palette.info.main;
    return (
      <svg width={dims.width} height={dims.height} viewBox="0 0 64 42" fill="none" aria-hidden style={{ opacity, flexShrink: 0 }}>
        <rect x="2" y="2" width="60" height="38" rx="5" fill={body} stroke={stroke} strokeWidth="2" />
        <rect x="2" y="8" width="60" height="6" fill={alpha(accent, 0.35)} />
        {/* Portrait silhouette */}
        <rect x="8" y="18" width="14" height="16" rx="2.5" fill={alpha(stroke, 0.18)} stroke={stroke} strokeWidth="1.2" />
        <circle cx="15" cy="23.5" r="2.8" fill={stroke} />
        <path d="M10.5 32c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4" fill={stroke} />
        {/* Text lines + chip mark */}
        <rect x="27" y="19" width="22" height="2.8" rx="1.4" fill={stroke} />
        <rect x="27" y="24.5" width="16" height="2.2" rx="1.1" fill={alpha(stroke, 0.65)} />
        <rect x="27" y="29.5" width="12" height="2.2" rx="1.1" fill={alpha(stroke, 0.5)} />
        <rect x="49" y="27" width="8" height="6" rx="1.2" fill={theme.palette.primary.main} />
      </svg>
    );
  }

  if (type === "driving_licence") {
    const body = dark ? alpha(theme.palette.warning.main, 0.24) : alpha(theme.palette.warning.main, 0.14);
    const stroke = theme.palette.warning.dark;
    return (
      <svg width={dims.width} height={dims.height} viewBox="0 0 64 42" fill="none" aria-hidden style={{ opacity, flexShrink: 0 }}>
        <rect x="2" y="2" width="60" height="38" rx="5" fill={body} stroke={stroke} strokeWidth="2" />
        <rect x="2" y="2" width="10" height="38" rx="4" fill={alpha(stroke, 0.24)} />
        {/* Portrait dot */}
        <circle cx="21" cy="14" r="3.4" fill={stroke} />
        <path d="M15.5 22c0-2.4 2.4-3.8 5.5-3.8s5.5 1.4 5.5 3.8" fill={stroke} />
        {/* Licence details */}
        <rect x="31" y="10" width="24" height="2.8" rx="1.4" fill={stroke} />
        <rect x="31" y="15.5" width="18" height="2.2" rx="1.1" fill={alpha(stroke, 0.6)} />
        {/* Car silhouette mark */}
        <path
          d="M32 32v-3.5l2.5-4h12l2.5 4V32h-2.5a2 2 0 1 1-4 0h-4a2 2 0 1 1-4 0H32Z"
          fill={stroke}
        />
        <circle cx="35.5" cy="32" r="2" fill={theme.palette.background.paper} stroke={stroke} strokeWidth="1.2" />
        <circle cx="45.5" cy="32" r="2" fill={theme.palette.background.paper} stroke={stroke} strokeWidth="1.2" />
      </svg>
    );
  }

  if (type === "passport") {
    const body = dark ? alpha(theme.palette.error.main, 0.28) : alpha(theme.palette.error.dark, 0.14);
    const stroke = theme.palette.error.dark;
    return (
      <svg width={dims.width} height={dims.height} viewBox="0 0 64 42" fill="none" aria-hidden style={{ opacity, flexShrink: 0 }}>
        {/* Booklet shape (taller notebook proportion centred in viewBox) */}
        <rect x="17" y="2" width="30" height="38" rx="3.5" fill={body} stroke={stroke} strokeWidth="2" />
        <line x1="22" y1="2" x2="22" y2="40" stroke={stroke} strokeWidth="1.8" />
        {/* Simple neutral globe icon (no real government emblem) */}
        <circle cx="34.5" cy="18" r="6.5" stroke={stroke} strokeWidth="1.6" />
        <ellipse cx="34.5" cy="18" rx="3" ry="6.5" stroke={stroke} strokeWidth="1.2" />
        <line x1="28" y1="18" x2="41" y2="18" stroke={stroke} strokeWidth="1.2" />
        <rect x="27" y="29" width="15" height="2.4" rx="1.2" fill={stroke} />
        <rect x="29.5" y="33.5" width="10" height="2" rx="1" fill={alpha(stroke, 0.6)} />
      </svg>
    );
  }

  // Nothing kept: dashed card outline
  const stroke = theme.palette.text.disabled;
  return (
    <svg width={dims.width} height={dims.height} viewBox="0 0 64 42" fill="none" aria-hidden style={{ opacity: 0.75, flexShrink: 0 }}>
      <rect x="2" y="2" width="60" height="38" rx="5" stroke={stroke} strokeWidth="2" strokeDasharray="5 4" />
      <line x1="22" y1="21" x2="42" y2="21" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

interface HeldDocumentPickerProps {
  value: HeldDocumentType;
  onChange: (next: HeldDocumentType) => void;
  disabled?: boolean;
}

/**
 * Three big picture tiles (NIC, Driving licence, Passport) + plain "Nothing kept" choice.
 * Used on the New rental (PosCheckoutPanel) screen before dispatch.
 */
export function HeldDocumentPicker({ value, onChange, disabled = false }: HeldDocumentPickerProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const border = (theme.palette as any).border?.subtle || theme.palette.divider;

  return (
    <Box role="radiogroup" aria-label={t("invoices.VisualPanel.doc.sectionTitle")} sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: 1,
        }}
      >
        {HELD_DOCUMENT_TYPES.map((docType: ConcreteDocumentType) => {
          const selected = value === docType;
          return (
            <ButtonBase
              key={docType}
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              data-testid={`doc-tile-${docType}`}
              onClick={() => onChange(docType)}
              sx={{
                position: "relative",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: 0.75,
                p: 1,
                minHeight: 84,
                borderRadius: "10px",
                border: "2px solid",
                borderColor: selected ? "primary.main" : border,
                bgcolor: selected ? alpha(theme.palette.primary.main, 0.1) : "background.paper",
                color: "text.primary",
                textAlign: "center",
                transition: "border-color 150ms, background-color 150ms",
                "&:hover": {
                  borderColor: selected ? "primary.main" : theme.palette.text.secondary,
                  bgcolor: selected ? alpha(theme.palette.primary.main, 0.14) : alpha(theme.palette.text.primary, 0.03),
                },
              }}
            >
              {selected && (
                <Box
                  aria-hidden
                  sx={{
                    position: "absolute",
                    top: 4,
                    right: 4,
                    width: 18,
                    height: 18,
                    borderRadius: "50%",
                    bgcolor: "primary.main",
                    color: "primary.contrastText",
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <CheckIcon sx={{ fontSize: 13 }} />
                </Box>
              )}
              <DocumentIllustration type={docType} size="md" />
              <Typography
                component="span"
                sx={{
                  fontSize: "12.5px",
                  fontWeight: selected ? 700 : 600,
                  lineHeight: 1.35,
                  color: "text.primary",
                  wordBreak: "break-word",
                }}
              >
                {t(heldDocumentLabelKey(docType))}
              </Typography>
            </ButtonBase>
          );
        })}
      </Box>

      {/* Plain fourth choice: Nothing kept */}
      <ButtonBase
        role="radio"
        aria-checked={value === null}
        disabled={disabled}
        data-testid="doc-tile-none"
        onClick={() => onChange(null)}
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 1,
          minHeight: 44,
          px: 1.5,
          py: 0.75,
          borderRadius: "10px",
          border: "1.5px dashed",
          borderColor: value === null ? "primary.main" : border,
          bgcolor: value === null ? alpha(theme.palette.primary.main, 0.08) : "transparent",
          color: value === null ? "text.primary" : "text.secondary",
          transition: "border-color 150ms, background-color 150ms",
          "&:hover": {
            borderColor: value === null ? "primary.main" : theme.palette.text.secondary,
          },
        }}
      >
        <DocumentIllustration type={null} size="sm" />
        <Typography component="span" sx={{ fontSize: "13.5px", fontWeight: value === null ? 700 : 600, lineHeight: 1.4 }}>
          {t("invoices.VisualPanel.doc.none")}
        </Typography>
        {value === null && <CheckIcon sx={{ fontSize: 16, color: "primary.main", ml: "auto" }} />}
      </ButtonBase>
    </Box>
  );
}

interface HeldDocumentCardProps {
  type: HeldDocumentType;
  held: boolean;
  legacyFallback?: boolean;
  customerName?: string;
  documentNumber?: string | null;
  keptAt?: string | null;
  returnedAt?: string | null;
  /** When provided (Manage panel), shows Give back / Keep button with confirmation for Give back. */
  onToggleHeld?: () => void;
  togglePending?: boolean;
  readOnly?: boolean;
}

/**
 * Visual 3D-flippable kept document card.
 * Front: illustration, document type, customer name & NIC/number, state badge (padlock).
 * Back: "Kept by the shop" / "Given back" with date and time.
 */
export function HeldDocumentCard({
  type,
  held,
  legacyFallback = false,
  customerName,
  documentNumber,
  keptAt,
  returnedAt,
  onToggleHeld,
  togglePending = false,
  readOnly = false,
}: HeldDocumentCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [flipped, setFlipped] = useState(false);
  const [confirmReturnOpen, setConfirmReturnOpen] = useState(false);

  const dayWords = { today: t("time.today"), yesterday: t("time.yesterday") };
  const hasDocument = type !== null;
  const docLabel = t(heldDocumentLabelKey(type));
  const state: "kept" | "returned" | "none" = held ? "kept" : hasDocument ? "returned" : "none";

  const borderColor =
    state === "kept"
      ? alpha(theme.palette.warning.main, 0.55)
      : state === "returned"
        ? alpha(theme.palette.success.main, 0.55)
        : theme.palette.divider;

  const surfaceTint =
    state === "kept"
      ? alpha(theme.palette.warning.main, theme.palette.mode === "dark" ? 0.14 : 0.08)
      : state === "returned"
        ? alpha(theme.palette.success.main, theme.palette.mode === "dark" ? 0.14 : 0.08)
        : alpha(theme.palette.text.primary, 0.02);

  const badgeBg =
    state === "kept"
      ? alpha(theme.palette.warning.main, 0.16)
      : state === "returned"
        ? alpha(theme.palette.success.main, 0.16)
        : alpha(theme.palette.text.primary, 0.06);

  const badgeColor =
    state === "kept"
      ? theme.palette.warning.dark
      : state === "returned"
        ? theme.palette.success.dark
        : theme.palette.text.secondary;

  const handleConfirmGiveBack = () => {
    setConfirmReturnOpen(false);
    onToggleHeld?.();
    setFlipped(true);
  };

  const formattedWhen =
    state === "returned"
      ? returnedAt
        ? formatDateTime(returnedAt, dayWords)
        : t("invoices.VisualPanel.doc.justNow")
      : keptAt
        ? formatDateTime(keptAt, dayWords)
        : t("time.today");

  const flipAria = flipped
    ? t("invoices.VisualPanel.doc.showFront")
    : t("invoices.VisualPanel.doc.tapToFlip");

  return (
    <Box data-testid="held-document-card" data-state={state} data-flipped={flipped ? "true" : "false"}>
      {/* 3D Flip Stage */}
      <Box sx={{ perspective: reduced ? "none" : "920px" }}>
        <ButtonBase
          type="button"
          aria-pressed={flipped}
          aria-label={`${docLabel} — ${flipAria}`}
          data-testid="held-document-flip-trigger"
          onClick={() => setFlipped((f) => !f)}
          sx={{
            width: "100%",
            display: "block",
            textAlign: "left",
            borderRadius: "12px",
            position: "relative",
            ...(!reduced
              ? {
                  "&:hover .doc-card-inner": {
                    transform: flipped ? "rotateY(180deg)" : "rotateY(-5deg) rotateX(1.5deg)",
                  },
                }
              : {}),
          }}
        >
          <Box
            className="doc-card-inner"
            sx={{
              position: "relative",
              width: "100%",
              minHeight: 128,
              borderRadius: "12px",
              ...(reduced
                ? {}
                : {
                    transformStyle: "preserve-3d",
                    transition: `transform 0.6s ${EASE}`,
                    transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
                    animation: !flipped && state !== "none" ? `${inviteTilt} 1.1s ${EASE} 1` : "none",
                  }),
            }}
          >
            {/* FRONT FACE */}
            <Box
              data-testid="held-document-front"
              aria-hidden={flipped}
              sx={{
                position: reduced && flipped ? "absolute" : "relative",
                inset: reduced && flipped ? 0 : undefined,
                width: "100%",
                minHeight: 128,
                p: 1.5,
                borderRadius: "12px",
                border: state === "none" ? "2px dashed" : "1.5px solid",
                borderColor,
                bgcolor: surfaceTint,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 1,
                opacity: reduced ? (flipped ? 0 : state === "none" ? 0.78 : 1) : state === "none" ? 0.78 : 1,
                transition: reduced ? "opacity 0.2s ease" : undefined,
                pointerEvents: flipped ? "none" : "auto",
                ...(reduced ? {} : { backfaceVisibility: "hidden" }),
              }}
            >
              {/* Top row: status padlock badge + flip hint */}
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
                <Box
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 0.5,
                    px: 1,
                    py: 0.25,
                    borderRadius: "6px",
                    bgcolor: badgeBg,
                    color: badgeColor,
                  }}
                >
                  {state === "kept" && <LockOutlinedIcon sx={{ fontSize: 15 }} />}
                  {state === "returned" && (
                    <>
                      <LockOpenOutlinedIcon sx={{ fontSize: 15 }} />
                      <CheckIcon sx={{ fontSize: 14, ml: -0.25 }} />
                    </>
                  )}
                  <Typography component="span" sx={{ fontSize: "12.5px", fontWeight: 700, lineHeight: 1.35 }}>
                    {state === "kept"
                      ? t("invoices.VisualPanel.doc.keptBadge")
                      : state === "returned"
                        ? t("invoices.VisualPanel.doc.returnedBadge")
                        : t("invoices.VisualPanel.doc.none")}
                  </Typography>
                </Box>

                <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.5, color: "text.secondary" }}>
                  <AutorenewOutlinedIcon sx={{ fontSize: 15 }} />
                  <Typography component="span" sx={{ fontSize: "12.5px", fontWeight: 600 }}>
                    {t("invoices.VisualPanel.doc.flipHint")}
                  </Typography>
                </Box>
              </Box>

              {/* Main row: SVG card illustration + details */}
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <DocumentIllustration type={type} size="lg" muted={state === "none"} />
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography sx={{ fontSize: "14px", fontWeight: 700, color: "text.primary", lineHeight: 1.35 }}>
                    {docLabel}
                  </Typography>
                  {customerName && (
                    <Typography sx={{ fontSize: "13.5px", fontWeight: 600, color: "text.primary", lineHeight: 1.4, wordBreak: "break-word" }}>
                      {customerName}
                    </Typography>
                  )}
                  {documentNumber && state !== "none" && (
                    <Typography sx={{ fontSize: "12.5px", color: "text.secondary", fontFamily: MONO, fontVariantNumeric: "tabular-nums" }}>
                      {documentNumber}
                    </Typography>
                  )}
                  {legacyFallback && (
                    <Typography sx={{ fontSize: "12.5px", color: "text.secondary", lineHeight: 1.35, mt: 0.25 }}>
                      {t("invoices.VisualPanel.doc.typeNotRecorded")}
                    </Typography>
                  )}
                </Box>
              </Box>
            </Box>

            {/* BACK FACE */}
            <Box
              data-testid="held-document-back"
              aria-hidden={!flipped}
              sx={{
                position: reduced && !flipped ? "absolute" : reduced ? "relative" : "absolute",
                inset: reduced && flipped ? undefined : 0,
                width: "100%",
                minHeight: 128,
                p: 1.5,
                borderRadius: "12px",
                border: state === "none" ? "2px dashed" : "1.5px solid",
                borderColor,
                bgcolor: surfaceTint,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 0.75,
                opacity: reduced ? (flipped ? 1 : 0) : 1,
                transition: reduced ? "opacity 0.2s ease" : undefined,
                pointerEvents: flipped ? "auto" : "none",
                ...(reduced ? {} : { backfaceVisibility: "hidden", transform: "rotateY(180deg)" }),
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, color: badgeColor }}>
                  {state === "kept" ? (
                    <LockOutlinedIcon sx={{ fontSize: 18 }} />
                  ) : state === "returned" ? (
                    <LockOpenOutlinedIcon sx={{ fontSize: 18 }} />
                  ) : null}
                  <Typography sx={{ fontSize: "14px", fontWeight: 700, color: badgeColor }}>
                    {state === "kept"
                      ? t("invoices.VisualPanel.doc.keptByShop")
                      : state === "returned"
                        ? t("invoices.VisualPanel.doc.givenBack")
                        : t("invoices.VisualPanel.doc.none")}
                  </Typography>
                </Box>
                <AutorenewOutlinedIcon sx={{ fontSize: 16, color: "text.secondary" }} />
              </Box>

              <Box>
                {state !== "none" && (
                  <Typography sx={{ fontSize: "13.5px", fontWeight: 600, color: "text.primary", fontFamily: MONO, fontVariantNumeric: "tabular-nums" }}>
                    {formattedWhen}
                  </Typography>
                )}
                <Typography sx={{ fontSize: "13px", color: "text.secondary", lineHeight: 1.4, mt: 0.25 }}>
                  {docLabel}
                  {customerName ? ` · ${customerName}` : ""}
                </Typography>
              </Box>
            </Box>
          </Box>
        </ButtonBase>
      </Box>

      {/* Action button (Manage panel) */}
      {onToggleHeld && !readOnly && (
        <Box sx={{ mt: 1 }}>
          {held ? (
            <Button
              fullWidth
              variant="outlined"
              color="warning"
              disabled={togglePending}
              startIcon={<LockOpenOutlinedIcon />}
              onClick={() => setConfirmReturnOpen(true)}
              data-testid="doc-give-back-btn"
              sx={{
                minHeight: 44,
                borderRadius: "10px",
                fontWeight: 700,
                fontSize: "14px",
                textTransform: "none",
              }}
            >
              {t("invoices.VisualPanel.doc.giveBackBtn")}
            </Button>
          ) : (
            <Button
              fullWidth
              variant="outlined"
              color="primary"
              disabled={togglePending}
              startIcon={<LockOutlinedIcon />}
              onClick={() => {
                onToggleHeld();
                setFlipped(false);
              }}
              data-testid="doc-keep-btn"
              sx={{
                minHeight: 44,
                borderRadius: "10px",
                fontWeight: 600,
                fontSize: "14px",
                textTransform: "none",
              }}
            >
              {t("invoices.VisualPanel.doc.keepAgainBtn")}
            </Button>
          )}
        </Box>
      )}

      {/* Single confirmation dialog for "Give back" */}
      <Dialog
        open={confirmReturnOpen}
        onClose={() => setConfirmReturnOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700, fontSize: "17px" }}>
          {t("invoices.VisualPanel.doc.giveBackConfirmTitle", {
            doc: docLabel,
            customer: customerName || t("invoices.VisualPanel.doc.defaultCustomer"),
          })}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, pt: 0.5 }}>
            <DocumentIllustration type={type} size="md" />
            <Typography sx={{ fontSize: "14px", color: "text.secondary", lineHeight: 1.45 }}>
              {t("invoices.VisualPanel.doc.giveBackConfirmBody")}
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, gap: 1 }}>
          <Button
            onClick={() => setConfirmReturnOpen(false)}
            color="inherit"
            sx={{ minHeight: 44, textTransform: "none", fontWeight: 600 }}
          >
            {t("common.cancel")}
          </Button>
          <Button
            onClick={handleConfirmGiveBack}
            variant="contained"
            color="success"
            disableElevation
            sx={{ minHeight: 44, textTransform: "none", fontWeight: 700 }}
          >
            {t("invoices.VisualPanel.doc.giveBackConfirmAction")}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
