import React, { useState } from "react";
import { Box, ButtonBase, Menu, MenuItem } from "@mui/material";
import PhoneIcon from "@mui/icons-material/Phone";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import CheckIcon from "@mui/icons-material/Check";
import { useTranslation } from "react-i18next";
import type { CallFilterKey } from "../types";

export type CallFilterCounts = Partial<Record<CallFilterKey, number>>;

interface CallFilterChipsProps {
  value: CallFilterKey | null;
  onChange: (next: CallFilterKey | null) => void;
  counts?: CallFilterCounts;
}

const CALL_FILTER_OPTIONS: Array<{ key: CallFilterKey; i18nKey: string; fallback: string }> = [
  { key: "not_called_today", i18nKey: "collections.filters.notCalledToday", fallback: "Not called today" },
  { key: "no_answer", i18nKey: "collections.filters.noAnswer", fallback: "No answer" },
  { key: "promised", i18nKey: "collections.filters.promised", fallback: "Promised" },
  { key: "promise_missed", i18nKey: "collections.filters.promiseMissed", fallback: "Promise missed" },
  { key: "call_again_today", i18nKey: "collections.filters.callAgainToday", fallback: "Call again today" },
  { key: "calls_to_note", i18nKey: "collections.filters.callsToNote", fallback: "Calls to note" },
];

/** One button with the call filter in use; pressing it lists every choice with its count. */
export const CallFilterChips: React.FC<CallFilterChipsProps> = ({ value, onChange, counts }) => {
  const { t } = useTranslation();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const text = (key: CallFilterKey | null) => {
    const option = CALL_FILTER_OPTIONS.find((o) => o.key === key);
    if (!option) return t("dashboard.simple.allCalls");
    const count = counts?.[option.key];
    const label = t(option.i18nKey, option.fallback);
    return typeof count === "number" ? `${label} (${count})` : label;
  };

  const pick = (key: CallFilterKey | null) => {
    setAnchor(null);
    onChange(key === value ? null : key);
  };

  return (
    <Box sx={{ flexShrink: 0, minWidth: 0 }}>
      <ButtonBase
        onClick={(e) => setAnchor(e.currentTarget)}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        data-testid="call-filter"
        sx={{
          minHeight: 44,
          maxWidth: "100%",
          gap: "6px",
          px: "10px",
          borderRadius: "10px",
          border: "1px solid",
          borderColor: value ? "text.primary" : "divider",
          fontSize: 13,
          fontWeight: 700,
          fontVariantNumeric: "tabular-nums",
          "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary" },
        }}
      >
        <PhoneIcon sx={{ fontSize: 16 }} />
        <Box component="span" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{text(value)}</Box>
        <ArrowDropDownIcon sx={{ fontSize: 18 }} />
      </ButtonBase>
      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        {[null, ...CALL_FILTER_OPTIONS.map((o) => o.key)].map((key) => (
          <MenuItem
            key={key ?? "all"}
            role="menuitemradio"
            aria-checked={value === key}
            selected={value === key}
            onClick={() => (key === null ? (setAnchor(null), onChange(null)) : pick(key))}
            sx={{ minHeight: 44, gap: "10px", fontSize: 14, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}
          >
            <CheckIcon sx={{ fontSize: 16, visibility: value === key ? "visible" : "hidden" }} />
            {text(key)}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
};
