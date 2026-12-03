import { useEffect, useRef } from "react";
import { Box, ButtonBase, Typography } from "@mui/material";
import CheckIcon from "@mui/icons-material/Check";
import { useTranslation } from "react-i18next";

export type SettlementStep = 1 | 2 | 3 | 4 | 5;

interface SettlementStepBarProps {
  activeStep: SettlementStep;
  onSelectStep: (step: SettlementStep) => void;
  hasCustomer: boolean;
  /** Steps that are finished (or not needed, like Machines back when nothing is out). */
  doneSteps?: SettlementStep[];
  isUpdating?: boolean;
}

export function SettlementStepBar({ activeStep, onSelectStep, hasCustomer, doneSteps = [], isUpdating = false }: SettlementStepBarProps) {
  const { t } = useTranslation();
  const navRef = useRef<HTMLElement | null>(null);
  // On a phone the bar scrolls sideways: keep the current step in view.
  useEffect(() => {
    const el = navRef.current?.querySelector<HTMLElement>('[aria-current="step"]');
    const nav = navRef.current;
    if (el && nav && nav.scrollWidth > nav.clientWidth) {
      nav.scrollTo({ left: Math.max(0, el.offsetLeft - nav.clientWidth / 2 + el.offsetWidth / 2) });
    }
  }, [activeStep]);
  const steps: Array<{ num: SettlementStep; label: string }> = [
    { num: 1, label: t("settlement.steps.customer") },
    { num: 2, label: t("settlement.steps.bills") },
    { num: 3, label: t("settlement.steps.machinesBack") },
    { num: 4, label: t("settlement.steps.payment") },
    { num: 5, label: t("settlement.steps.checkAndSave") },
  ];

  return (
    <Box
      data-testid="settlement-step-bar"
      component="nav"
      ref={navRef}
      aria-label={t("settlement.steps.label")}
      sx={{
        display: "flex",
        alignItems: "stretch",
        flexShrink: 0,
        gap: 0.5,
        borderBottom: 1,
        borderColor: "divider",
        overflowX: "auto",
        scrollbarWidth: "none",
        "&::-webkit-scrollbar": { display: "none" },
      }}
    >
      {steps.map((step) => {
        const active = activeStep === step.num;
        const done = hasCustomer && doneSteps.includes(step.num) && !active;
        const disabled = step.num > 1 && !hasCustomer;
        return (
          <ButtonBase
            key={step.num}
            data-testid={`settlement-step-${step.num}`}
            disabled={disabled}
            onClick={() => onSelectStep(step.num)}
            aria-current={active ? "step" : undefined}
            sx={{
              px: { xs: 1.25, sm: 1.75 },
              py: 1.25,
              gap: 0.75,
              flexShrink: 0,
              fontSize: 14,
              lineHeight: 1.4,
              fontWeight: 600,
              whiteSpace: "nowrap",
              color: active ? "text.primary" : "text.secondary",
              borderBottom: 2,
              borderColor: active ? "primary.main" : "transparent",
              mb: "-1px",
              opacity: disabled ? 0.5 : 1,
              "&.Mui-focusVisible": { outline: 2, outlineColor: "primary.main", outlineOffset: -2 },
            }}
          >
            {done ? (
              <CheckIcon sx={{ fontSize: 16, color: "success.main" }} aria-label={t("settlement.steps.done")} />
            ) : (
              <Box component="span" sx={{ fontVariantNumeric: "tabular-nums", color: active ? "primary.dark" : "text.disabled" }}>
                {step.num}
              </Box>
            )}
            {step.label}
          </ButtonBase>
        );
      })}
      <Box sx={{ flex: 1 }} />
      {isUpdating && (
        <Typography aria-live="polite" sx={{ alignSelf: "center", fontSize: 12.5, color: "text.secondary", pr: 1, whiteSpace: "nowrap" }}>
          {t("settlement.updating")}
        </Typography>
      )}
    </Box>
  );
}
