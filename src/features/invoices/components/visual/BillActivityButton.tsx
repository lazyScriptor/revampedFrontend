import { useState } from "react";
import {
  Badge,
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Tooltip,
  Typography,
  alpha,
  useTheme,
} from "@mui/material";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import CloseIcon from "@mui/icons-material/Close";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import { useTranslation } from "react-i18next";
import { eventSentence } from "@/features/activity/lib/eventSentence";
import { useToggleCheckActivity } from "@/features/activity/hooks/useActivityHooks";
import { useAuthStore } from "@/stores/useAuthStore";
import { formatDateTime } from "@/lib/dates";

interface BillActivityDialogBodyProps {
  events: any[];
  onLocalToggle?: (eventId: number, checked: boolean) => void;
}

/** Mounted ONLY when the popup is open so QueryClient isn't required while idle in unit tests. */
function BillActivityDialogBody({ events, onLocalToggle }: BillActivityDialogBodyProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const toggleCheck = useToggleCheckActivity("staff");
  const canCheck = useAuthStore((s) => s.hasPermission("activity:check"));
  const dayWords = { today: t("time.today"), yesterday: t("time.yesterday") };

  if (events.length === 0) {
    return (
      <Typography sx={{ fontSize: "14px", color: "text.secondary", py: 2, textAlign: "center" }}>
        {t("invoices.VisualPanel.activityEmpty")}
      </Typography>
    );
  }

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
      {events.map((ev: any) => {
        const isChecked = Boolean(ev.checked_at);
        return (
          <Box
            key={ev.event_id}
            data-testid={`activity-popup-item-${ev.event_id}`}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 1.25,
              p: 1.25,
              borderRadius: "10px",
              border: `1px solid ${theme.palette.divider}`,
              bgcolor: isChecked
                ? alpha(theme.palette.success.main, 0.06)
                : alpha(theme.palette.warning.main, 0.06),
            }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: "14px", fontWeight: 600, color: "text.primary", lineHeight: 1.4 }}>
                {eventSentence(ev)}
              </Typography>
              <Typography sx={{ fontSize: "12.5px", color: "text.secondary", fontVariantNumeric: "tabular-nums", mt: 0.25 }}>
                {ev.occurred_at ? formatDateTime(ev.occurred_at, dayWords) : ""}
                {isChecked && ev.checked_by_name ? ` · ✓ ${ev.checked_by_name}` : ""}
              </Typography>
            </Box>

            {canCheck ? (
              <Button
                size="small"
                variant={isChecked ? "outlined" : "contained"}
                color={isChecked ? "success" : "primary"}
                disableElevation
                disabled={toggleCheck.isPending}
                startIcon={
                  isChecked ? (
                    <CheckCircleOutlinedIcon sx={{ fontSize: 16 }} />
                  ) : (
                    <RadioButtonUncheckedIcon sx={{ fontSize: 16 }} />
                  )
                }
                onClick={() => {
                  toggleCheck.mutate(
                    { eventId: ev.event_id, checked: isChecked },
                    { onSuccess: () => onLocalToggle?.(ev.event_id, !isChecked) },
                  );
                }}
                sx={{
                  minHeight: 40,
                  textTransform: "none",
                  fontWeight: 700,
                  fontSize: "13px",
                  flexShrink: 0,
                  whiteSpace: "nowrap",
                }}
              >
                {isChecked ? t("activity.checked") : t("activity.check", "Check")}
              </Button>
            ) : (
              <Box
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.5,
                  color: isChecked ? "success.dark" : "text.secondary",
                  flexShrink: 0,
                }}
              >
                {isChecked ? (
                  <CheckCircleOutlinedIcon sx={{ fontSize: 16 }} />
                ) : (
                  <RadioButtonUncheckedIcon sx={{ fontSize: 16 }} />
                )}
                <Typography component="span" sx={{ fontSize: "12.5px", fontWeight: 700 }}>
                  {isChecked ? t("activity.checked") : t("activity.notChecked")}
                </Typography>
              </Box>
            )}
          </Box>
        );
      })}
    </Box>
  );
}

interface BillActivityButtonProps {
  events: any[];
  invoiceNumber?: string;
}

/**
 * Icon button with unread/unchecked count badge placed right beside the WhatsApp button.
 * Opens a clean popup dialog showing the bill's activity events with Check actions.
 */
export function BillActivityButton({ events, invoiceNumber }: BillActivityButtonProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [optimisticChecked, setOptimisticChecked] = useState<Record<number, boolean>>({});
  const border = (theme.palette as any).border?.subtle || theme.palette.divider;

  const mergedEvents = events.map((ev) => {
    if (ev.event_id in optimisticChecked) {
      return {
        ...ev,
        checked_at: optimisticChecked[ev.event_id] ? new Date().toISOString() : null,
      };
    }
    return ev;
  });

  const uncheckedCount = mergedEvents.filter((ev) => !ev.checked_at || ev.is_read === false).length;

  return (
    <>
      <Tooltip title={t("activity.billActivityTitle")}>
        <IconButton
          onClick={() => setOpen(true)}
          aria-label={t("activity.billActivityTitle")}
          data-testid="bill-activity-btn"
          sx={{
            minWidth: 44,
            minHeight: 44,
            border: `1px solid ${border}`,
            borderRadius: "10px",
            bgcolor: "background.paper",
            color: uncheckedCount > 0 ? "warning.dark" : "text.primary",
          }}
        >
          <Badge badgeContent={uncheckedCount} color="warning" max={99}>
            <NotificationsNoneOutlinedIcon />
          </Badge>
        </IconButton>
      </Tooltip>

      {open && (
        <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontWeight: 700, fontSize: "17px" }}>
            <span>
              {t("activity.billActivityTitle")}
              {invoiceNumber ? ` · ${invoiceNumber}` : ""}
            </span>
            <IconButton onClick={() => setOpen(false)} aria-label={t("common.close")} sx={{ minWidth: 44, minHeight: 44 }}>
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <DialogContent dividers>
            <BillActivityDialogBody
              events={mergedEvents}
              onLocalToggle={(id, checked) =>
                setOptimisticChecked((prev) => ({ ...prev, [id]: checked }))
              }
            />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
