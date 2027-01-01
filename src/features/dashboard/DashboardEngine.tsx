import { useFeature } from "@/features/plan/usePlan";
import React, { Suspense, useEffect, useMemo } from "react";
import {
  Box,
  Skeleton,
  Button,
  ButtonBase,
  IconButton,
  Typography,
  useTheme,
  useMediaQuery,
} from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import { DragIndicator, Settings, Close } from "@mui/icons-material";
import { useTranslation } from "react-i18next";
import { WIDGET_META } from "./components/widgetMeta";
import { useDates } from "./components/useDates";
import { WidthBlocks } from "./components/WidthBlocks";
import { todayLocalStr } from "@/lib/dates";
import {
  ResponsiveGridLayout,
  Layout,
  LayoutItem as RglLayoutItem,
  verticalCompactor,
  useContainerWidth,
} from "react-grid-layout";

import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";

import { useDashboardStore } from "@/stores/useDashboardStore";
import { useDashboardConfig } from "@/features/dashboard/hooks/useDashboardHooks";
import { useAuthStore } from "@/stores/useAuthStore";
import { WIDGET_COMPONENTS } from "@/features/dashboard/widgets/WidgetRegistry";
import MasterFilterBar from "@/features/dashboard/MasterFilterBar";
import EditModePanel from "@/features/dashboard/EditModePanel";
import { SeasonPart } from "@/features/season/SeasonPart";
import { useSeason } from "@/features/season/useSeason";
import type {
  LayoutItem as StoreLayoutItem,
  WidgetDefinition,
} from "@/features/dashboard/types";

/** On a phone the two money cards need the full width. */
const MOBILE_WIDE = ["revenue_kpi", "net_profit_kpi"];

/** Phone heights of the cards whose pictures or rows need more than the usual room. */
const MOBILE_HEIGHT: Record<string, number> = {
  outstanding_debt_kpi: 180, // room for what the number is made of
  active_rentals_kpi: 180,
  revenue_trend_chart: 440,
  expense_trend_chart: 440,
  returns_today: 460,
  open_money: 600,
  open_returns: 520,
};

/** Height of the toolbar a card gets while customising (44px and its line). */
const EDIT_BAR = 45;

/** The page's own style, then the festival's. */
const many = (sx?: SxProps<Theme>) => (Array.isArray(sx) ? sx : sx ? [sx] : []);

const WidgetSkeleton: React.FC = () => (
  <Skeleton variant="rectangular" width="100%" height="100%" sx={{ borderRadius: "16px" }} />
);

const DashboardEngine: React.FC = () => {
  const { t } = useTranslation();
  const season = useSeason()?.dashboard;
  const { format } = useDates();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("md"));
  const { isLoading: configLoading } = useDashboardConfig();

  const layout = useDashboardStore((s) => s.layout);
  const setLayout = useDashboardStore((s) => s.setLayout);
  const setWidgetWidth = useDashboardStore((s) => s.setWidgetWidth);
  const widgetCatalog = useDashboardStore((s) => s.widgetCatalog);
  const isEditMode = useDashboardStore((s) => s.isEditMode);
  const isPanelOpen = useDashboardStore((s) => s.isPanelOpen);
  const isConfigLoaded = useDashboardStore((s) => s.isConfigLoaded);
  const toggleEditMode = useDashboardStore((s) => s.toggleEditMode);
  const toggleWidget = useDashboardStore((s) => s.toggleWidget);
  const maintenanceOn = useFeature("maintenance");
  const levelsOn = useFeature("customers.levels");
  const hasAnyPermission = useAuthStore((s) => s.hasAnyPermission);
  const userDisplayName = useAuthStore(
    (s) => (s.user?.first_name as string | undefined) || s.user?.username || "",
  );

  const catalogMap = useMemo(
    () =>
      Object.fromEntries(
        widgetCatalog.map((d: WidgetDefinition) => [d.widget_key, d]),
      ),
    [widgetCatalog],
  );

  const { width: gridWidth, containerRef } = useContainerWidth();

  // A shop's screen stays open for days: when the day changes, "this month" and "30 days" move along.
  const keepDatesCurrent = useDashboardStore((s) => s.keepDatesCurrent);
  useEffect(() => {
    keepDatesCurrent();
    const timer = window.setInterval(keepDatesCurrent, 60_000);
    document.addEventListener("visibilitychange", keepDatesCurrent);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", keepDatesCurrent);
    };
  }, [keepDatesCurrent]);

  const handleRemoveWidget = (widgetKey: string) => {
    const def = catalogMap[widgetKey];
    if (def) toggleWidget(def);
  };

  const onLayoutChange = (currentLayout: Layout) => {
    if (!isEditMode || isMobile) return;
    const merged: StoreLayoutItem[] = currentLayout.map(
      (item: RglLayoutItem) => ({
        i: item.i,
        x: item.x,
        y: item.y,
        w: item.w,
        h: item.h,
      }),
    );
    setLayout(merged);
  };

  const visibleLayout = useMemo(() => {
    return layout.filter((item) => {
      const def = catalogMap[item.i];
      return (
        def &&
        (!def.required_permission || hasAnyPermission(...[def.required_permission].flat())) &&
        (item.i !== "maintenance_queue" || maintenanceOn) &&
        (item.i !== "revenue_by_tier" || levelsOn)
      );
    });
  }, [layout, catalogMap, hasAnyPermission, maintenanceOn, levelsOn]);

  // Desktop RGL Layout
  const desktopLayouts = useMemo(() => {
    const mapItem = (item: StoreLayoutItem) => {
      const def = catalogMap[item.i];
      const minW = Math.min(4, Math.max(1, item.minW ?? def?.min_w ?? 1));
      const minH = Math.max(1, item.minH ?? def?.min_h ?? 1);
      return {
        i: item.i,
        x: item.x,
        y: item.y,
        w: item.w,
        h: Math.max(minH, item.h),
        minW,
        minH,
      };
    };
    return {
      lg: visibleLayout.map(mapItem),
      md: visibleLayout.map(mapItem),
      sm: visibleLayout.map(mapItem),
      xs: visibleLayout.map(mapItem),
    };
  }, [visibleLayout, catalogMap]);

  const sortedVisibleLayout = useMemo(() => {
    return [...visibleLayout].sort((a, b) => {
      if (a.y !== b.y) return a.y - b.y;
      return a.x - b.x;
    });
  }, [visibleLayout]);

  if (configLoading || !isConfigLoaded) {
    return (
      <Box
        sx={{
          p: { xs: 2, md: 3 },
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" },
          gap: 2,
        }}
      >
        {([1, 1, 1, 1, 2, 2] as const).map((span, i) => (
          <Skeleton
            key={i}
            variant="rectangular"
            height={span === 1 ? 130 : 310}
            sx={{
              borderRadius: "16px",
              gridColumn: `span ${span}`,
            }}
          />
        ))}
      </Box>
    );
  }

  const renderCardContent = (item: StoreLayoutItem) => {
    const WidgetComponent = WIDGET_COMPONENTS[item.i];
    if (!WidgetComponent) return null;

    const meta = WIDGET_META[item.i];
    return (
      <Box
        key={item.i}
        data-testid={`card-${item.i}`}
        sx={{
          position: "relative",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          width: "100%",
          overflow: "hidden",
          borderRadius: "16px",
          bgcolor: "background.paper",
          border: "1px solid",
          borderColor: isEditMode ? "text.primary" : "divider",
          borderStyle: isEditMode ? "dashed" : "solid",
        }}
      >
        {isEditMode && (
          <Box sx={{ display: "flex", alignItems: "center", minHeight: 44, borderBottom: "1px dashed", borderColor: "divider", bgcolor: "surface.muted", flexShrink: 0, px: "4px", gap: "2px", overflowX: "auto", scrollbarWidth: "none" }}>
            {!isMobile && (
              <Box className="drag-handle" title={t("dashboard.simple.move")} aria-label={t("dashboard.simple.move")} sx={{ display: "flex", alignItems: "center", justifyContent: "center", width: 36, height: 44, cursor: "grab", flexShrink: 0, "&:active": { cursor: "grabbing" } }}>
                <DragIndicator sx={{ fontSize: 20 }} />
              </Box>
            )}
            <Box sx={{ flex: 1 }} />
            {(!isMobile ? [1, 2, 3, 4] : [1, 2]).map((size) => {
              const active = item.w === size;
              return (
                <ButtonBase
                  key={size}
                  onClick={(e) => {
                    e.stopPropagation();
                    setWidgetWidth(item.i, size);
                  }}
                  aria-label={t("dashboard.simple.width", { count: size })}
                  aria-pressed={active}
                  title={t("dashboard.simple.width", { count: size })}
                  sx={{ width: 38, minWidth: 26, height: 40, flexShrink: 1, borderRadius: "8px", bgcolor: active ? "secondary.main" : "transparent", color: active ? "secondary.contrastText" : "text.secondary", "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" } }}
                >
                  <WidthBlocks w={size} />
                </ButtonBase>
              );
            })}
            <IconButton
              onClick={(e) => {
                e.stopPropagation();
                handleRemoveWidget(item.i);
              }}
              aria-label={`${t("dashboard.DashboardEngine.removeWidget")}: ${meta ? t(meta.title) : item.i}`}
              title={t("dashboard.DashboardEngine.removeWidget")}
              sx={{ width: 44, height: 44, flexShrink: 0, color: "var(--gg-bad, #B91C1C)" }}
            >
              <Close sx={{ fontSize: 20 }} />
            </IconButton>
          </Box>
        )}

        {/* Widget Content */}
        <Box sx={{ flexGrow: 1, overflow: "hidden", minHeight: 0 }}>
          <Suspense fallback={<WidgetSkeleton />}>
            <WidgetComponent />
          </Suspense>
        </Box>
      </Box>
    );
  };

  return (
    <Box
      sx={[
        {
          position: "relative",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          width: "100%",
          maxWidth: "100%",
          overflowX: "hidden",
          bgcolor: "background.default",
        },
        ...many(season?.pageSx),
      ]}
    >
      <SeasonPart of={season?.Backdrop} />
      {/* Name and date, then the filters in one row */}
      <Box
        sx={[{
          display: "grid",
          // On a phone the button sits by the name, so the filters get the whole next row.
          gridTemplateColumns: { xs: "minmax(0, 1fr) auto", lg: "minmax(0, 1fr) auto auto" },
          gridTemplateAreas: { xs: '"name button" "filters filters"', lg: '"name filters button"' },
          alignItems: "center",
          gap: "8px",
          px: { xs: "12px", md: "24px" },
          py: "8px",
          bgcolor: "background.paper",
          borderBottom: "1px solid",
          borderColor: "divider",
          flexShrink: 0,
          minWidth: 0,
        }, ...many(season?.headerSx)]}
      >
        <SeasonPart of={season?.HeaderScene} />
        <Box data-part="name" sx={{ minWidth: 0, gridArea: "name", display: "flex", alignItems: "center", gap: "12px" }}>
          <Box sx={{ minWidth: 0 }}>
          <Typography noWrap component="h1" sx={{ fontSize: 16, fontWeight: 800, lineHeight: 1.3 }}>
            {userDisplayName ? t("dashboard.welcomeBackName", { name: userDisplayName }) : t("dashboard.title")}
          </Typography>
          <Typography sx={{ fontSize: 13, color: "text.secondary" }}>
            {format(todayLocalStr(), { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </Typography>
          </Box>
          <SeasonPart of={season?.HeaderNote} />
        </Box>

        <Box data-part="filters" sx={{ gridArea: "filters", display: "flex", justifyContent: "flex-end", minWidth: 0 }}>
          <MasterFilterBar />
        </Box>
          <Button
            variant={isEditMode ? "contained" : "outlined"}
            color={isEditMode ? "primary" : "secondary"}
            startIcon={<Settings />}
            onClick={toggleEditMode}
            disableElevation
            sx={{ minHeight: 44, flexShrink: 0, borderRadius: "10px", textTransform: "none", fontWeight: 700, whiteSpace: "nowrap", gridArea: "button", "& .MuiButton-startIcon": { mr: { xs: 0, sm: "8px" } } }}
            aria-label={isEditMode ? t("dashboard.doneEditing") : t("dashboard.customize")}
          >
            <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
              {isEditMode ? t("dashboard.doneEditing") : t("dashboard.customize")}
            </Box>
          </Button>
      </Box>

      {/* Main Content Area */}
      <Box
        sx={{
          position: "relative",
          flexGrow: 1,
          overflowY: "auto",
          overflowX: "hidden",
          pl: { xs: 1.5, sm: 2, md: 3 },
          pt: { xs: 1.5, md: 2.5 },
          pb: 4,
          pr: {
            xs: 1.5,
            sm: 2,
            md: isPanelOpen ? "320px" : 3,
          },
          transition: "padding-right 220ms cubic-bezier(0.4, 0, 0.2, 1)",
          WebkitOverflowScrolling: "touch",
          maxWidth: "100%",
          width: "100%",
          boxSizing: "border-box",
        }}
      >
        {/* Inner container for width measurement without padding inflation */}
        <Box ref={containerRef} sx={{ width: "100%", maxWidth: "100%", boxSizing: "border-box" }}>
          {!isEditMode ? (
            /* Fluid Native CSS Grid: Fills 100% of the screen width with zero dead space */
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: {
                  xs: "repeat(2, 1fr)",
                  sm: "repeat(2, 1fr)",
                  md: "repeat(4, 1fr)",
                },
                gap: { xs: 1.5, sm: 2 },
                width: "100%",
                maxWidth: "100%",
                boxSizing: "border-box",
              }}
            >
              {sortedVisibleLayout.map((item, index) => {
                const isKpi = item.h <= 1 && item.w <= 1;
                const desktopSpan = Math.min(4, Math.max(1, item.w));
                const wide = item.w > 1 || MOBILE_WIDE.includes(item.i);
                const mobileSpan = isKpi ? (wide ? 2 : 1) : 2;
                const desktopHeight = item.h * 140 + Math.max(0, item.h - 1) * 16;
                const mobileHeight = MOBILE_HEIGHT[item.i] ?? (isKpi ? 160 : Math.max(290, Math.min(560, item.h * 100)));

                return (
                  <Box
                    key={item.i}
                    sx={{
                      gridColumn: {
                        xs: `span ${mobileSpan}`,
                        sm: `span ${mobileSpan}`,
                        md: `span ${desktopSpan}`,
                      },
                      height: { xs: mobileHeight, md: desktopHeight },
                      width: "100%",
                      minWidth: 0,
                      position: "relative",
                    }}
                  >
                    {renderCardContent(item)}
                    <SeasonPart of={season?.CardTrim} index={index} />
                  </Box>
                );
              })}
            </Box>
          ) : isMobile ? (
            /* Mobile / Tablet Fluid Native CSS Grid in Edit Mode */
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(2, 1fr)" },
                gap: { xs: 1.5, sm: 2 },
                width: "100%",
                maxWidth: "100%",
                boxSizing: "border-box",
              }}
            >
              {visibleLayout.map((item) => {
                const isKpi = item.h <= 1 && item.w <= 1;
                const colSpan = isKpi ? (item.w > 1 || MOBILE_WIDE.includes(item.i) ? 2 : 1) : 2;
                // The toolbar is added on top, so nothing under it is cut.
                const cardHeight = EDIT_BAR + (MOBILE_HEIGHT[item.i] ?? (isKpi ? 160 : item.h >= 3 ? 440 : 340));

                return (
                  <Box
                    key={item.i}
                    sx={{
                      gridColumn: `span ${colSpan}`,
                      height: cardHeight,
                      width: "100%",
                      minWidth: 0,
                    }}
                  >
                    {renderCardContent(item)}
                  </Box>
                );
              })}
            </Box>
          ) : (
            /* Desktop Responsive Grid Layout (Drag-and-Drop active during Edit Mode) */
            <ResponsiveGridLayout
              key={visibleLayout
                .map((i) => i.i)
                .sort()
                .join(",")}
              width={gridWidth || containerRef.current?.offsetWidth || 1200}
              layouts={desktopLayouts}
              breakpoints={{ lg: 1200, md: 900, sm: 600, xs: 0 }}
              cols={{ lg: 4, md: 4, sm: 4, xs: 4 }}
              // Every row grows by the toolbar, so each card keeps its usual room under it.
              rowHeight={140 + EDIT_BAR}
              margin={[16, 16]}
              containerPadding={[0, 0]}
              dragConfig={{ enabled: isEditMode, handle: ".drag-handle" }}
              resizeConfig={{ enabled: isEditMode }}
              compactor={verticalCompactor}
              onLayoutChange={onLayoutChange}
            >
              {visibleLayout.map((item) => renderCardContent(item))}
            </ResponsiveGridLayout>
          )}
          {!isEditMode && <SeasonPart of={season?.FooterScene} />}
        </Box>
      </Box>

      {/* Customize Modules Drawer */}
      <EditModePanel />
    </Box>
  );
};

export default DashboardEngine;
