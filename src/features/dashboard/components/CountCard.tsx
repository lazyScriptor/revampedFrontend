import type { ReactNode } from "react";
import { Box, ButtonBase, Tooltip } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/ui/pictures";
import { DashCard } from "./DashCard";
import { WIDGET_META } from "./widgetMeta";
import { nums } from "./look";

export interface CountCardProps {
  widgetKey: "outstanding_debt_kpi" | "active_rentals_kpi";
  /** Already formatted; undefined until loaded. */
  value: string | undefined;
  colour?: string;
  /** What the number is made of; the parts add up to it. */
  parts?: { word: string; value: string; hint?: string }[];
  wholeShop?: boolean;
  picture: ReactNode;
  onSeeList: () => void;
  query: { isLoading: boolean; isError: boolean; isFetching: boolean; refetch: () => unknown };
}

/** One number as of now; pressing it opens the list it counts. */
export function CountCard({ widgetKey, value, colour, parts, wholeShop, picture, onSeeList, query }: CountCardProps) {
  const { t } = useTranslation();
  const meta = WIDGET_META[widgetKey];
  const press = (size: number) => (
    <ButtonBase
      onClick={onSeeList}
      aria-label={`${t(meta.title)}: ${value}. ${(parts ?? []).map((p) => `${t(p.word)} ${p.value}. `).join("")}${t("dashboard.simple.seeList")}`}
      sx={{ width: "100%", height: "100%", minHeight: 44, display: "flex", flexDirection: "column", gap: parts ? "3px" : "6px", borderRadius: "12px", "&:hover": { bgcolor: "action.hover" }, "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" } }}
    >
      <Box component="span" sx={{ display: "flex", alignItems: "center", gap: "10px", color: colour ?? "text.primary" }}>
        <Box component="span" aria-hidden="true" sx={{ display: "flex", "& svg": { fontSize: size }, "@container (max-width: 210px)": { display: "none" } }}>{picture}</Box>
        <Box component="span" sx={{ fontSize: size, "@container (max-width: 210px)": { fontSize: "min(24px, 14cqw)" }, fontWeight: 800, lineHeight: 1.1, whiteSpace: "nowrap", ...nums }}>{value}</Box>
      </Box>
      {parts && (
        <Box component="span" data-testid="parts" sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: "12px", fontSize: size > 30 ? 16 : 12, lineHeight: 1.3, color: "text.secondary", ...nums }}>
          {parts.map((p) => (
            <Tooltip key={p.word} title={p.hint ? t(p.hint) : ""}>
              <Box component="span" sx={{ whiteSpace: "nowrap" }}>
                {t(p.word)} <Box component="b" sx={{ color: "text.primary" }}>{p.value}</Box>
              </Box>
            </Tooltip>
          ))}
        </Box>
      )}
      <Box component="span" sx={{ display: "flex", alignItems: "center", gap: "4px", fontSize: 13, fontWeight: 700, color: "text.secondary" }}>
        {t("dashboard.simple.seeList")}
        <Icon name="go" size={14} />
      </Box>
    </ButtonBase>
  );
  return (
    <DashCard
      icon={meta.icon}
      title={t(meta.title)}
      covers="now"
      wholeShop={wholeShop}
      loading={query.isLoading}
      error={query.isError && value === undefined}
      onRetry={() => query.refetch()}
      busy={query.isFetching}
      big={<Box sx={{ height: 260 }}>{press(44)}</Box>}
    >
      {press(28)}
    </DashCard>
  );
}
