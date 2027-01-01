// The header button every signed-in person has, on plans that include Ask GearGrid.
import { Badge, Button } from "@mui/material";
import SupportAgentOutlinedIcon from "@mui/icons-material/SupportAgentOutlined";
import { useTranslation } from "react-i18next";

import { useMenuPlanChecker } from "@/features/plan/usePlan";
import { useAsk, useAskLive } from "./api";
import { AskPanel } from "./AskPanel";
import { useAskStore } from "./useAskStore";

export function AskButton() {
  const { t } = useTranslation();
  const on = useMenuPlanChecker()("ask_geargrid");
  const open = useAskStore((s) => s.open);
  const openAsk = useAskStore((s) => s.openAsk);
  const { data } = useAsk(on);
  useAskLive();
  const unread = data?.unread ?? 0;

  return (
    <>
      {on && (
        <Badge badgeContent={unread} color="error" overlap="rectangular">
          <Button
            data-testid="ask-button"
            aria-label={unread ? t("ask.buttonNew", { count: unread }) : t("ask.title")}
            onClick={() => openAsk()}
            variant="outlined"
            color="inherit"
            sx={{ minWidth: 40, height: 40, px: { xs: 0, md: 1.5 }, gap: 0.75, borderRadius: "20px", borderColor: "primary.main", color: "text.primary", textTransform: "none", fontWeight: 800, whiteSpace: "nowrap" }}
          >
            <SupportAgentOutlinedIcon sx={{ color: "primary.main" }} fontSize="small" />
            <span className="hidden md:inline">{t("ask.title")}</span>
          </Button>
        </Badge>
      )}
      {/* The box can be opened without the header button: an upgrade answer still needs reading. */}
      {open && <AskPanel />}
    </>
  );
}
