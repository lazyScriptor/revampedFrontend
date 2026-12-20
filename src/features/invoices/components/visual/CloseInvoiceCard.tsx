import { useEffect, useRef, useState } from "react";
import { Box, Button, Checkbox, FormControlLabel, Typography, alpha, useTheme } from "@mui/material";
import { keyframes } from "@mui/material/styles";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import LockOpenOutlinedIcon from "@mui/icons-material/LockOpenOutlined";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import { useTranslation } from "react-i18next";
import { Can } from "@/components/auth/Can";
import { useReducedMotion } from "@/features/settlement/hooks/useSettlementHooks";
import { DocumentIllustration } from "./HeldDocumentCard";
import { heldDocumentLabelKey, type HeldDocumentType } from "./heldDocument";

const EASE = "cubic-bezier(.22,.8,.3,1)";

// Single one-shot shine sweep + gentle pulse when Complete becomes ready (NEVER loops!)
const shineSweep = keyframes`
  0% { transform: translateX(-120%) skewX(-18deg); opacity: 0; }
  20% { opacity: 0.45; }
  100% { transform: translateX(240%) skewX(-18deg); opacity: 0; }
`;

const gentlePulseOnce = keyframes`
  0% { transform: scale(1); }
  45% { transform: scale(1.025); }
  100% { transform: scale(1); }
`;

const tickPop = keyframes`
  0% { transform: scale(0.7); opacity: 0.5; }
  65% { transform: scale(1.16); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
`;

interface CloseInvoiceCardProps {
  isCompleted: boolean;
  canComplete: boolean;
  outCount: number;
  moneyState: "owes" | "refund" | "settled";
  moneyAmount: number;
  idHeld: boolean;
  heldDocType: HeldDocumentType;
  releaseId: boolean;
  onReleaseIdChange: (checked: boolean) => void;
  onRequestComplete: () => void;
  onReopen: () => void;
  reopenPending: boolean;
}

const rs = (n: number) => `Rs. ${Number(n || 0).toLocaleString()}`;

function ChecklistLine({ ok, text, testId }: { ok: boolean; text: string; testId?: string }) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  return (
    <Box
      data-testid={testId}
      data-ok={ok ? "true" : "false"}
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1,
        minHeight: 34,
        px: 1,
        py: 0.5,
        borderRadius: "8px",
        bgcolor: ok ? alpha(theme.palette.success.main, 0.08) : "transparent",
        transition: reduced ? "none" : "background-color 200ms",
      }}
    >
      <Box
        aria-hidden
        sx={{
          display: "inline-flex",
          color: ok ? "success.main" : "text.disabled",
          animation: ok && !reduced ? `${tickPop} 0.3s ${EASE} 1` : "none",
          flexShrink: 0,
        }}
      >
        {ok ? <CheckCircleOutlinedIcon sx={{ fontSize: 20 }} /> : <RadioButtonUncheckedIcon sx={{ fontSize: 20 }} />}
      </Box>
      <Typography
        sx={{
          fontSize: "14px",
          fontWeight: ok ? 700 : 600,
          color: ok ? "text.primary" : "text.secondary",
          lineHeight: 1.4,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {text}
      </Typography>
    </Box>
  );
}

/**
 * "Close the invoice" card with self-ticking condition checklist, document handover checkbox,
 * and a Complete button that shines + pulses ONCE when both conditions become met.
 */
export function CloseInvoiceCard({
  isCompleted,
  canComplete,
  outCount,
  moneyState,
  moneyAmount,
  idHeld,
  heldDocType,
  releaseId,
  onReleaseIdChange,
  onRequestComplete,
  onReopen,
  reopenPending,
}: CloseInvoiceCardProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const reduced = useReducedMotion();
  const border = (theme.palette as any).border?.subtle || theme.palette.divider;

  // Track when canComplete transitions to true so the celebration plays once.
  const [celebrateKey, setCelebrateKey] = useState(0);
  const prevReady = useRef(false);
  useEffect(() => {
    if (canComplete && !prevReady.current) {
      setCelebrateKey((k) => k + 1);
    }
    prevReady.current = canComplete;
  }, [canComplete]);

  const docLabel = t(heldDocumentLabelKey(heldDocType ?? "nic"));

  return (
    <Box
      data-testid="close-invoice-card"
      sx={{
        border: "1.5px solid",
        borderColor: isCompleted || canComplete ? "success.main" : border,
        borderRadius: "12px",
        bgcolor: "background.paper",
        p: 1.75,
        transition: reduced ? "none" : "border-color 220ms",
      }}
    >
      {isCompleted ? (
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
          <TaskAltIcon sx={{ color: "success.main", fontSize: 22 }} />
          <Typography sx={{ fontWeight: 700, fontSize: "15px", flex: 1, color: "text.primary" }}>
            {t("invoices.FinancialPanel.invoiceClosed")}
          </Typography>
          <Can perform="invoice:edit">
            <Button
              size="small"
              variant="outlined"
              startIcon={<LockOpenOutlinedIcon />}
              onClick={onReopen}
              disabled={reopenPending}
              sx={{ minHeight: 44, textTransform: "none", fontWeight: 700, borderRadius: "10px" }}
            >
              {t("invoices.FinancialPanel.reopen")}
            </Button>
          </Can>
        </Box>
      ) : (
        <>
          <Typography sx={{ fontWeight: 700, fontSize: "15px", color: "text.primary", mb: 1 }}>
            {t("invoices.FinancialPanel.closeTitle")}
          </Typography>

          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.75, mb: 1.5 }}>
            <ChecklistLine
              ok={outCount === 0}
              testId="close-check-machines"
              text={
                outCount === 0
                  ? t("invoices.FinancialPanel.allReturned")
                  : t("invoices.FinancialPanel.itemsOut", { count: outCount })
              }
            />
            <ChecklistLine
              ok={moneyState === "settled"}
              testId="close-check-money"
              text={
                moneyState === "settled"
                  ? t("invoices.FinancialPanel.moneySettled")
                  : moneyState === "owes"
                    ? t("invoices.FinancialPanel.collectFirst", { amount: rs(moneyAmount) })
                    : t("invoices.FinancialPanel.refundFirst", { amount: rs(moneyAmount) })
              }
            />

            {/* Third line: Document handover (when a document is kept) */}
            {idHeld && (
              <Box
                data-testid="close-check-doc"
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  px: 1,
                  py: 0.75,
                  borderRadius: "8px",
                  bgcolor: alpha(theme.palette.warning.main, 0.08),
                  border: `1px solid ${alpha(theme.palette.warning.main, 0.3)}`,
                }}
              >
                <DocumentIllustration type={heldDocType ?? "nic"} size="sm" />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontSize: "13.5px", fontWeight: 600, color: "text.primary", lineHeight: 1.35 }}>
                    {t("invoices.VisualPanel.closeGiveBackDoc", { doc: docLabel })}
                  </Typography>
                  <FormControlLabel
                    sx={{ m: 0, mt: 0.25 }}
                    control={
                      <Checkbox
                        size="small"
                        checked={releaseId}
                        onChange={(e) => onReleaseIdChange(e.target.checked)}
                        sx={{ p: 0.5, mr: 0.5 }}
                      />
                    }
                    label={
                      <Typography component="span" sx={{ fontSize: "13px", fontWeight: 600, color: "text.secondary" }}>
                        {t("invoices.VisualPanel.handedOver")}
                      </Typography>
                    }
                  />
                </Box>
              </Box>
            )}
          </Box>

          <Can perform="invoice:action:process_return">
            <Button
              key={celebrateKey}
              fullWidth
              variant="contained"
              color="success"
              disableElevation
              startIcon={<TaskAltIcon />}
              disabled={!canComplete}
              onClick={onRequestComplete}
              sx={{
                position: "relative",
                overflow: "hidden",
                minHeight: 48,
                borderRadius: "10px",
                fontSize: "15px",
                fontWeight: 700,
                textTransform: "none",
                animation: canComplete && celebrateKey > 0 && !reduced ? `${gentlePulseOnce} 0.55s ${EASE} 1` : "none",
              }}
            >
              {canComplete && celebrateKey > 0 && !reduced && (
                <Box
                  aria-hidden
                  sx={{
                    position: "absolute",
                    inset: 0,
                    width: "45%",
                    bgcolor: alpha("#ffffff", 0.32),
                    pointerEvents: "none",
                    animation: `${shineSweep} 0.75s ${EASE} 1 forwards`,
                  }}
                />
              )}
              {t("invoices.FinancialPanel.complete")}
            </Button>
          </Can>
        </>
      )}
    </Box>
  );
}
