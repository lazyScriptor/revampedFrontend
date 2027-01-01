// Shops' questions, answered here. Sending an answer charges the reserved credits; declining
// returns them.
import { useState } from "react";
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogContent, DialogTitle, TextField, Typography } from "@mui/material";
import StorefrontOutlinedIcon from "@mui/icons-material/StorefrontOutlined";
import { useTranslation } from "react-i18next";

import { tk } from "@/i18n/marker";
import { kindIcon, kindName } from "@/features/ask/kinds";
import { SCREEN_NAMES } from "@/features/locked/screens";
import { relativeAgo } from "@/lib/relativeTime";
import { useImpersonate } from "../hooks/useSuperAdminHooks";
import { useAnswer, useAskQuestions, useDecline, type AskFilter, type ConsoleQuestion } from "../hooks/useAskConsole";
import { AskPrices } from "./AskPrices";
import { ShopCredits } from "./ShopCredits";
import { consoleCard, consoleDialog, consoleInput, consoleNum, mainButton, quietButton } from "./consoleInput";

const FILTERS: [AskFilter, string][] = [
  ["waiting", tk("superAdmin.ask.waiting")],
  ["answered", tk("superAdmin.ask.answered")],
  ["declined", tk("superAdmin.ask.declined")],
  ["upgrades", tk("superAdmin.ask.upgrades")],
];
const plain = { whiteSpace: "pre-wrap", overflowWrap: "anywhere" } as const;
const pill = { bgcolor: "#1e293b", color: "#cbd5e1", fontWeight: 700, height: 22 } as const;

function Card({ q, onCredits }: { q: ConsoleQuestion; onCredits: () => void }) {
  const { t, i18n } = useTranslation();
  const answer = useAnswer();
  const decline = useDecline();
  const openShop = useImpersonate();
  const [text, setText] = useState("");
  // Declining cannot be undone, so it takes two presses.
  const [sure, setSure] = useState(false);
  const Icon = kindIcon(q.kind);
  const waiting = q.status === "waiting";
  const busy = answer.isPending || decline.isPending;
  const failed = answer.error ?? decline.error ?? openShop.error;

  return (
    <Box data-testid={`console-question-${q.id}`} sx={consoleCard}>
      <Box sx={{ display: "flex", gap: 1, alignItems: "center", flexWrap: "wrap" }}>
        <Typography sx={{ color: "#f1f5f9", fontWeight: 800 }}>{q.shop}</Typography>
        {q.tier && <Chip size="small" label={q.tier} sx={pill} />}
        <Chip size="small" icon={<Icon sx={{ fontSize: 14, color: "#f59e0b !important" }} />} label={kindName(t, i18n.language, q.kind, q.kind_name_en, q.kind_name_si)} sx={pill} />
        <Chip size="small" label={q.cost ? t("ask.cost", { n: q.cost.toLocaleString() }) : t("ask.free")} sx={{ ...pill, ...consoleNum }} />
        {q.by_support && <Chip size="small" label={t("superAdmin.ask.bySupport")} sx={pill} />}
        {!waiting && <Chip size="small" label={t(`ask.status.${q.status}`)} sx={pill} />}
      </Box>
      <Typography sx={{ color: "#94a3b8", fontSize: "0.76rem", mt: 0.5, ...consoleNum }}>
        {q.asked_by} · {relativeAgo(q.asked_at)}
        {q.topic && SCREEN_NAMES[q.topic] ? ` · ${t("ask.about", { screen: t(SCREEN_NAMES[q.topic]) })}` : ""}
        {q.screen ? ` · ${t("superAdmin.ask.from", { screen: q.screen })}` : ""}
      </Typography>
      {q.parent && (
        <Box sx={{ mt: 1, pl: 1.5, borderLeft: "3px solid #334155" }}>
          <Typography sx={{ color: "#64748b", fontSize: "0.72rem", fontWeight: 700 }}>{t("superAdmin.ask.followUpTo")}</Typography>
          <Typography sx={{ color: "#94a3b8", fontSize: "0.8rem", ...plain }}>{q.parent.body}</Typography>
          <Typography sx={{ color: "#94a3b8", fontSize: "0.8rem", mt: 0.5, ...plain }}>{q.parent.answer}</Typography>
        </Box>
      )}
      <Typography sx={{ color: "#e2e8f0", mt: 1, fontSize: "0.92rem", ...plain }}>{q.body || t("superAdmin.ask.wantsUpgrade")}</Typography>
      {q.answer && <Typography sx={{ color: "#93c5fd", mt: 1, fontSize: "0.85rem", ...plain }}>{q.answer}</Typography>}
      {waiting && (
        <TextField fullWidth multiline minRows={2} maxRows={14} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("superAdmin.ask.answerHere")} slotProps={{ htmlInput: { maxLength: 4000, "aria-label": t("superAdmin.ask.answerHere") } }} sx={{ ...consoleInput, mt: 1.25 }} />
      )}
      <Box sx={{ display: "flex", gap: 1, mt: 1.25, flexWrap: "wrap" }}>
        {waiting && (
          <>
            <Button size="small" disabled={!text.trim() || busy} onClick={() => answer.mutate({ id: q.id, answer: text })} sx={mainButton}>{t("superAdmin.ask.send")}</Button>
            <Button size="small" disabled={busy} onClick={() => (sure ? decline.mutate({ id: q.id, reason: text }) : setSure(true))} onBlur={() => setSure(false)} sx={quietButton}>{t(sure ? "superAdmin.ask.declineSure" : q.cost ? "superAdmin.ask.decline" : "superAdmin.ask.declineFree")}</Button>
          </>
        )}
        <Box sx={{ flex: 1 }} />
        <Button size="small" onClick={onCredits} sx={quietButton}>{t("superAdmin.ask.credits")}</Button>
        <Button size="small" startIcon={openShop.isPending ? <CircularProgress size={14} color="inherit" /> : <StorefrontOutlinedIcon />} disabled={openShop.isPending} onClick={() => openShop.mutate({ tenantId: q.tenant_id })} sx={quietButton}>
          {t("superAdmin.openShop.button")}
        </Button>
      </Box>
      {failed && <Alert severity="error" sx={{ mt: 1 }}>{(failed as Error).message}</Alert>}
    </Box>
  );
}

export function AskConsole() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<AskFilter>("waiting");
  const [page, setPage] = useState(1);
  const [prices, setPrices] = useState(false);
  const [credits, setCredits] = useState<ConsoleQuestion | null>(null);
  const { data, isError, error } = useAskQuestions(filter, page);

  return (
    <Box sx={{ maxWidth: 820, mx: "auto", display: "flex", flexDirection: "column", gap: 1.5 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Typography variant="h6" sx={{ color: "#f1f5f9", fontWeight: 700, flex: 1 }}>{t("superAdmin.ask.nav")}</Typography>
        <Button size="small" onClick={() => setPrices(true)} sx={quietButton}>{t("superAdmin.ask.prices")}</Button>
      </Box>
      <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
        {FILTERS.map(([key, label]) => (
          <Chip key={key} label={t(label)} aria-pressed={filter === key} onClick={() => { setFilter(key); setPage(1); }} sx={{ fontWeight: 800, bgcolor: filter === key ? "#f59e0b" : "#1e293b", color: filter === key ? "#0f172a" : "#cbd5e1", "&:hover": { bgcolor: filter === key ? "#fbbf24" : "#334155" } }} />
        ))}
      </Box>
      {isError && <Alert severity="error">{(error as Error)?.message}</Alert>}
      {data?.questions.length === 0 && <Typography sx={{ color: "#64748b", py: 4, textAlign: "center" }}>{t("superAdmin.ask.nothing")}</Typography>}
      {data?.questions.map((q) => <Card key={q.id} q={q} onCredits={() => setCredits(q)} />)}
      {data && data.pages > 1 && (
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 2 }}>
          <Button disabled={page <= 1} onClick={() => setPage(page - 1)} sx={quietButton}>{t("superAdmin.ask.previous")}</Button>
          <Typography sx={{ color: "#94a3b8", ...consoleNum }}>{page} / {data.pages}</Typography>
          <Button disabled={page >= data.pages} onClick={() => setPage(page + 1)} sx={quietButton}>{t("superAdmin.ask.next")}</Button>
        </Box>
      )}
      <AskPrices open={prices} onClose={() => setPrices(false)} />
      <Dialog open={!!credits} onClose={() => setCredits(null)} maxWidth="sm" fullWidth slotProps={{ paper: { sx: consoleDialog } }}>
        <DialogTitle sx={{ fontWeight: 800 }}>{credits?.shop}</DialogTitle>
        <DialogContent>{credits && <ShopCredits tenantId={credits.tenant_id} />}</DialogContent>
      </Dialog>
    </Box>
  );
}
