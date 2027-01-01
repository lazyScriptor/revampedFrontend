import { Box, Button, Tooltip } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/ui/pictures";
import { useAuthStore } from "@/stores/useAuthStore";

/** In the top bar while GearGrid's own admin is inside a shop: a reminder, and the way back to the console. */
export function SupportBar() {
  const { t } = useTranslation();
  const support = useAuthStore((s) => s.user?.support);
  const logout = useAuthStore((s) => s.logout);
  if (!support) return null;
  return (
    <Tooltip title={t("superAdmin.openShop.inside", { shop: support.shop })}>
      <Box data-testid="support-bar" sx={{ display: "flex", alignItems: "center", gap: "8px", pl: { xs: "2px", sm: "12px" }, pr: "2px", height: 44, borderRadius: "22px", bgcolor: "primary.main", color: "primary.contrastText", fontSize: 14, fontWeight: 800, whiteSpace: "nowrap" }}>
        <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>{t("superAdmin.openShop.badge")}</Box>
        <Button onClick={logout} size="small" startIcon={<Icon name="undo" size={18} />} sx={{ minHeight: 40, px: "12px", borderRadius: "20px", bgcolor: "background.paper", color: "text.primary", fontWeight: 800, textTransform: "none", "&:hover": { bgcolor: "background.default" } }}>
          {t("superAdmin.openShop.leave")}
        </Button>
      </Box>
    </Tooltip>
  );
}
