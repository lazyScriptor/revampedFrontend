import type { ReactElement, ReactNode } from "react";
import { Tooltip } from "@mui/material";

/** The same small bubble for hover, tap and keyboard focus. */
export function Tip({ title, children }: { title: ReactNode; children: ReactElement }) {
  return (
    <Tooltip title={title} enterTouchDelay={0} leaveTouchDelay={2500} disableInteractive>
      {children}
    </Tooltip>
  );
}
