import { Box, IconButton, Tooltip, Typography } from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import { useTranslation } from "react-i18next";
import type { MatrixGroup, MatrixPermission } from "../types";

/** Pick the English or Sinhala text for the current UI language. */
export const useLoc = () => {
  const { i18n } = useTranslation();
  const si = (i18n.resolvedLanguage || i18n.language || "en").startsWith("si");
  return {
    perm: (p: MatrixPermission) => (si ? p.label_si || p.label_en : p.label_en),
    desc: (p: MatrixPermission) => (si ? p.description_si || p.description_en : p.description_en),
    group: (g: MatrixGroup) => (si ? g.label_si || g.label_en : g.label_en),
    pick: (en: string, sinhala: string) => (si ? sinhala || en : en),
  };
};

/** Label, a small (i) with the description, and a mark for risky codes. Long Sinhala wraps. */
export function PermissionLabel({ p }: { p: MatrixPermission }) {
  const { t } = useTranslation();
  const loc = useLoc();
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, minWidth: 0, py: 0.5 }}>
      <Typography sx={{ fontSize: 14, fontWeight: 400, lineHeight: 1.35, overflowWrap: "anywhere", minWidth: 0 }}>
        {loc.perm(p)}
      </Typography>
      {p.risk && (
        <Tooltip title={t("permissionsPage.riskHint")} enterTouchDelay={0}>
          <WarningAmberOutlinedIcon aria-label={t("permissionsPage.riskLabel")} role="img" sx={{ fontSize: 16, color: "warning.main", flexShrink: 0 }} />
        </Tooltip>
      )}
      <Tooltip
        enterTouchDelay={0}
        title={
          <Box>
            <Box>{loc.desc(p)}</Box>
            {!p.enforced && <Box sx={{ mt: 0.5, fontStyle: "italic" }}>{t("permissionsPage.notChecked")}</Box>}
            <Box sx={{ mt: 0.5, opacity: 0.8, fontSize: 12, fontVariantNumeric: "tabular-nums" }}>{p.permission_code}</Box>
          </Box>
        }
      >
        <IconButton size="small" aria-label={t("permissionsPage.about", { name: loc.perm(p) })} sx={{ p: 0.25, flexShrink: 0, color: "text.secondary" }}>
          <InfoOutlinedIcon sx={{ fontSize: 16 }} />
        </IconButton>
      </Tooltip>
    </Box>
  );
}
