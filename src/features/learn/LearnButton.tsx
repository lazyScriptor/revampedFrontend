// The book in the top bar. It opens the guide for the screen that is showing.
import { Suspense, lazy } from "react";
import { IconButton, Tooltip } from "@mui/material";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import { useTranslation } from "react-i18next";

import { useLearn } from "./useLearn";

const LearnWindow = lazy(() => import("./LearnWindow"));

export function LearnButton() {
  const { i18n } = useTranslation();
  const open = useLearn((s) => s.open);
  const setOpen = useLearn((s) => s.setOpen);
  const label = i18n.language === "si" ? "ඉගෙන ගන්න" : "Learn";
  return (
    <>
      <Tooltip title={label}>
        <IconButton
          data-testid="learn-button"
          aria-label={label}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          sx={{ width: 40, height: 40, flexShrink: 0, borderRadius: "20px", border: "1px solid", borderColor: "primary.main", color: "text.primary" }}
        >
          <MenuBookOutlinedIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      {open && (
        <Suspense fallback={null}>
          <LearnWindow />
        </Suspense>
      )}
    </>
  );
}
