// One shop's help credits: what is left this month, every movement, and giving extra.
import { useState } from "react";
import { Alert, Box, Button, CircularProgress, TextField, Typography } from "@mui/material";
import { useTranslation } from "react-i18next";

import { tk } from "@/i18n/marker";
import { useGiveCredits, useShopCredits, type CreditEntry } from "../hooks/useAskConsole";
import { consoleCard, consoleInput, consoleNum, mainButton } from "./consoleInput";

const TYPES: Record<CreditEntry["type"], string> = {
  allowance: tk("superAdmin.ask.entry.allowance"),
  grant: tk("superAdmin.ask.entry.grant"),
  reserve: tk("superAdmin.ask.entry.reserve"),
  charge: tk("superAdmin.ask.entry.charge"),
  release: tk("superAdmin.ask.entry.release"),
};

export function ShopCredits({ tenantId }: { tenantId: string }) {
  const { t } = useTranslation();
  const { data, isError, error } = useShopCredits(tenantId);
  const give = useGiveCredits(tenantId);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const valid = /^[1-9]\d{0,4}$/.test(amount) && reason.trim().length > 0;

  if (isError) return <Alert severity="error">{(error as Error)?.message}</Alert>;
  if (!data) return <Box sx={{ display: "flex", justifyContent: "center", p: 4 }}><CircularProgress size={24} /></Box>;
  const b = data.balance;
  const figures: [string, number][] = [
    [t("superAdmin.ask.left"), b.left], [t("superAdmin.ask.used"), b.used], [t("superAdmin.ask.held"), b.held],
    [t("superAdmin.ask.allowance"), b.allowance], [t("superAdmin.ask.extra"), b.extra],
  ];

  return (
    <Box data-testid="shop-credits" sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <Typography sx={{ color: "#94a3b8", fontSize: "0.8rem", ...consoleNum }}>{t("superAdmin.ask.month", { month: b.month })}</Typography>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(96px, 1fr))", gap: 1 }}>
        {figures.map(([label, value]) => (
          <Box key={label} sx={{ ...consoleCard, p: 1.25 }}>
            <Typography sx={{ color: "#94a3b8", fontSize: "0.72rem", fontWeight: 700 }}>{label}</Typography>
            <Typography sx={{ color: "#f1f5f9", fontWeight: 900, fontSize: "1.2rem", ...consoleNum }}>{value.toLocaleString()}</Typography>
          </Box>
        ))}
      </Box>

      <Box sx={{ ...consoleCard, display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
        <TextField size="small" value={amount} onChange={(e) => setAmount(e.target.value.trim())} placeholder={t("superAdmin.ask.amount")} slotProps={{ htmlInput: { inputMode: "numeric", "aria-label": t("superAdmin.ask.amount") } }} sx={{ ...consoleInput, width: 120 }} />
        <TextField size="small" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("superAdmin.ask.reason")} slotProps={{ htmlInput: { maxLength: 200, "aria-label": t("superAdmin.ask.reason") } }} sx={{ ...consoleInput, flex: 1, minWidth: 180 }} />
        <Button disabled={!valid || give.isPending} onClick={() => give.mutate({ amount: Number(amount), reason: reason.trim() }, { onSuccess: () => { setAmount(""); setReason(""); } })} sx={mainButton}>
          {t("superAdmin.ask.give")}
        </Button>
        {give.isError && <Alert severity="error" sx={{ width: "100%" }}>{(give.error as Error)?.message}</Alert>}
      </Box>

      <Box sx={{ ...consoleCard, p: 0 }}>
        <Typography sx={{ color: "#f1f5f9", fontWeight: 800, fontSize: "0.85rem", px: 2, py: 1.25 }}>{t("superAdmin.ask.history")}</Typography>
        {data.history.map((h) => (
          <Box key={h.id} sx={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 1, px: 2, py: 0.9, borderTop: "1px solid #1e293b" }}>
            <Box sx={{ minWidth: 0 }}>
              <Typography sx={{ color: "#e2e8f0", fontSize: "0.82rem" }}>
                {t(TYPES[h.type])}{h.question_id ? ` · #${h.question_id}` : ""}{h.by ? ` · ${h.by}` : ""}
              </Typography>
              <Typography sx={{ color: "#64748b", fontSize: "0.72rem", overflowWrap: "anywhere", ...consoleNum }}>
                {new Date(h.at).toLocaleString()}{h.reason ? ` · ${h.reason}` : ""}
              </Typography>
            </Box>
            <Typography sx={{ color: h.amount > 0 ? "#34d399" : h.amount < 0 ? "#fbbf24" : "#64748b", fontWeight: 800, fontSize: "0.85rem", ...consoleNum }}>
              {h.amount > 0 ? "+" : ""}{h.type === "charge" ? (h.cost ?? 0).toLocaleString() : h.amount.toLocaleString()}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
