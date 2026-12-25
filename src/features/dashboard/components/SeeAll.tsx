import { Box, Button, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/ui/pictures";
import { nums } from "./look";

/** "Showing 50 of 80" on the left, the way to the full list on the right. */
export function SeeAll({ shown, total, onClick }: { shown?: number; total?: number; onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px", flexShrink: 0 }}>
      <Typography sx={{ fontSize: 13, color: "text.secondary", ...nums }}>
        {total !== undefined && shown !== undefined && total > shown
          ? t("dashboard.openInvoices.showingOf", { shown, total, defaultValue: `Showing ${shown} of ${total}` })
          : ""}
      </Typography>
      <Button color="secondary" endIcon={<Icon name="go" size={14} />} onClick={onClick} sx={{ minHeight: 44, textTransform: "none", fontWeight: 800 }}>
        {t("dashboard.openInvoices.seeAll", "See all")}
      </Button>
    </Box>
  );
}
