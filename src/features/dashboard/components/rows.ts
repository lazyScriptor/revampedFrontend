/** A list row: stacked on a narrow card, the actions at the side on a wide one. */
export const ROW = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "flex-start",
  gap: "10px",
  p: "8px",
  mb: "6px",
  border: "1px solid",
  borderColor: "divider",
  borderRadius: "12px",
} as const;

export const ROW_ACTIONS = {
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-end",
  flexWrap: "wrap",
  gap: "4px",
  width: "100%",
  "@container (min-width: 480px)": { width: "auto", alignSelf: "center" },
  "& button, & a": { minWidth: 44, minHeight: 44 },
} as const;
