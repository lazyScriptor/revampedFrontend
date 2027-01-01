import { useFeature } from "@/features/plan/usePlan";
import React from "react";
import { Box, Typography, Switch, IconButton, Drawer, Button, Tooltip } from "@mui/material";
import { Close, Check } from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import { addedSize, useDashboardStore } from "@/stores/useDashboardStore";
import { useAuthStore } from "@/stores/useAuthStore";
import { WIDGET_META } from "./components/widgetMeta";
import { WidthBlocks } from "./components/WidthBlocks";

const EditModePanel: React.FC = () => {
  const { t } = useTranslation();
  const isPanelOpen = useDashboardStore((s) => s.isPanelOpen);
  const closePanel = useDashboardStore((s) => s.closePanel);
  const layout = useDashboardStore((s) => s.layout);
  const toggleWidget = useDashboardStore((s) => s.toggleWidget);
  const widgetCatalog = useDashboardStore((s) => s.widgetCatalog);
  const maintenanceOn = useFeature("maintenance");
  const levelsOn = useFeature("customers.levels");
  const hasAnyPermission = useAuthStore((s) => s.hasAnyPermission);

  return (
    <Drawer
      anchor="right"
      variant="temporary"
      open={isPanelOpen}
      onClose={closePanel}
      hideBackdrop
      disableScrollLock
      slotProps={{
        root: {
          style: { pointerEvents: "none" },
        },
        paper: {
          sx: {
            pointerEvents: "auto",
            width: { xs: "90vw", sm: 340, md: 320 },
            maxWidth: 380,
            display: "flex",
            flexDirection: "column",
            height: "100%",
            borderLeft: "1px solid",
            borderColor: "border.subtle",
            bgcolor: "background.paper",
            p: { xs: 2, sm: 2.5 },
            boxShadow: "-4px 0 12px rgba(15,23,42,0.08)",
          },
        },
      }}
    >
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", pb: "8px", borderBottom: "1px solid", borderColor: "divider" }}>
        <Typography component="h2" sx={{ fontWeight: 800, fontSize: 17 }}>
          {t("dashboard.customize")}
        </Typography>
        <Tooltip title={t("common.close", "Close")}>
          <IconButton onClick={closePanel} aria-label={t("dashboard.EditModePanel.closeCustomizer")} sx={{ width: 44, height: 44 }}>
            <Close fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>

      <Box sx={{ display: "flex", flexDirection: "column", gap: "8px", py: "12px", flexGrow: 1, minHeight: 0, overflowY: "auto" }}>
        {widgetCatalog
          .filter(
            (widget) =>
              (widget.widget_key !== "maintenance_queue" || maintenanceOn) &&
              (widget.widget_key !== "revenue_by_tier" || levelsOn) &&
              (!widget.required_permission || hasAnyPermission(...[widget.required_permission].flat())),
          )
          .map((widget) => {
            const placed = layout.find((item) => item.i === widget.widget_key);
            const meta = WIDGET_META[widget.widget_key];
            const name = meta ? t(meta.title) : t(widget.display_name);
            return (
              <Box
                key={widget.widget_key}
                data-testid={`panel-${widget.widget_key}`}
                onClick={() => toggleWidget(widget)}
                sx={{ display: "flex", alignItems: "center", gap: "10px", minHeight: 56, flexShrink: 0, px: "12px", borderRadius: "12px", border: "2px solid", borderColor: placed ? "primary.main" : "divider", cursor: "pointer", "&:hover": { bgcolor: "action.hover" } }}
              >
                <Box component="span" aria-hidden="true" sx={{ display: "flex", "& svg": { fontSize: 22 } }}>{meta?.icon}</Box>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography noWrap sx={{ fontWeight: 700, fontSize: 14 }}>{name}</Typography>
                  <Box sx={{ color: "text.secondary", display: "flex" }}>
                    <WidthBlocks w={Math.min(4, placed?.w ?? addedSize(widget).w)} />
                  </Box>
                </Box>
                <Switch
                  checked={Boolean(placed)}
                  onClick={(e) => e.stopPropagation()}
                  onChange={() => toggleWidget(widget)}
                  slotProps={{ input: { "aria-label": name } }}
                />
              </Box>
            );
          })}
      </Box>

      {/* Sticky Bottom Done / Close Button */}
      <Box
        sx={{
          mt: "auto",
          pt: 2,
          pb: 0.5,
          borderTop: "1px solid",
          borderColor: "border.subtle",
          bgcolor: "background.paper",
          flexShrink: 0,
        }}
      >
        <Button
          fullWidth
          variant="contained"
          color="primary"
          startIcon={<Check />}
          onClick={closePanel}
          disableElevation
          sx={{ fontWeight: 800, borderRadius: "12px", minHeight: 48, textTransform: "none" }}
        >
          {t("dashboard.doneEditing", "Done Customizing")}
        </Button>
      </Box>
    </Drawer>
  );
};

export default EditModePanel;
