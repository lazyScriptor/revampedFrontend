import { useEffect, useRef, useState } from "react";
import { Alert, Box, Button, Chip, Drawer, FormControlLabel, IconButton, LinearProgress, Skeleton, Switch, TextField, Typography } from "@mui/material";
import { alpha } from "@mui/material/styles";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import { useTranslation } from "react-i18next";
import { useLocation } from "@tanstack/react-router";

import { relativeAgo } from "@/lib/relativeTime";
import { SCREEN_NAMES } from "@/features/locked/screens";
import { newKey, useAsk, useCancelQuestion, useMarkSeen, useSendFollowUp, useSendQuestion, useStaffCanAsk, type AskData, type AskQuestion } from "./api";
import { kindIcon, kindName } from "./kinds";
import { useAskStore } from "./useAskStore";

const MAX = 1000;
const num = { fontVariantNumeric: "tabular-nums" } as const;

const errorText = (t: (k: string) => string, err: any) =>
  err?.code === "not_enough_credits" ? t("ask.notEnough") : err?.code === "price_changed" ? t("ask.priceChanged") : err?.message || t("ask.sendFailed");

function Credits({ data }: { data: AskData }) {
  const { t } = useTranslation();
  const { left, allowance, extra, held } = data.balance;
  const total = allowance + extra;
  return (
    <Box sx={{ p: 2, borderRadius: 3, bgcolor: (th) => alpha(th.palette.primary.main, 0.12) }}>
      <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
        <Typography data-testid="ask-left" sx={{ fontSize: 32, fontWeight: 900, lineHeight: 1, ...num }}>{left.toLocaleString()}</Typography>
        <Typography sx={{ fontWeight: 700 }}>{t("ask.creditsLeft")}</Typography>
      </Box>
      <LinearProgress variant="determinate" value={total ? Math.min(100, (left / total) * 100) : 0} aria-label={t("ask.creditsLeft")} sx={{ mt: 1.25, height: 8, borderRadius: 4 }} />
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75, ...num }}>
        {t("ask.newMonth", { total: allowance.toLocaleString() })}
        {held > 0 ? ` · ${t("ask.held", { held: held.toLocaleString() })}` : ""}
      </Typography>
    </Box>
  );
}

function Composer({ data }: { data: AskData }) {
  const { t, i18n } = useTranslation();
  const topic = useAskStore((s) => s.topic);
  const path = useLocation({ select: (l) => l.pathname });
  const send = useSendQuestion();
  const [kindId, setKindId] = useState<string | null>(topic ? "how_to" : null);
  const [body, setBody] = useState("");
  const [sent, setSent] = useState(false);
  const key = useRef(newKey());
  // A double press arrives before the button can grey out.
  const busy = useRef(false);
  const kind = data.kinds.find((k) => k.id === kindId) ?? null;
  const cost = kind ? (data.support ? 0 : kind.cost) : 0;
  const short = cost > data.balance.left;

  const submit = () => {
    if (!kind || body.trim().length < 3 || busy.current) return;
    busy.current = true;
    send.mutate(
      { key: key.current, kind: kind.id, body: body.trim(), expected_cost: kind.cost, topic, screen: path },
      {
        onSuccess: () => {
          key.current = newKey();
          setBody("");
          setKindId(null);
          setSent(true);
        },
        onSettled: () => {
          busy.current = false;
        },
      },
    );
  };

  return (
    <Box>
      {topic && SCREEN_NAMES[topic] && <Chip size="small" color="primary" variant="outlined" label={t("ask.about", { screen: t(SCREEN_NAMES[topic]) })} sx={{ mb: 1 }} />}
      <Typography sx={{ fontWeight: 800, mb: 1 }}>{t("ask.choose")}</Typography>
      <Box role="radiogroup" aria-label={t("ask.choose")} sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
        {data.kinds.map((k) => {
          const Icon = kindIcon(k.id);
          const on = k.id === kindId;
          return (
            <Button
              key={k.id}
              role="radio"
              aria-checked={on}
              data-testid={`ask-kind-${k.id}`}
              onClick={() => {
                setKindId(k.id);
                setSent(false);
                send.reset();
              }}
              variant="outlined"
              color="inherit"
              sx={{ minHeight: 92, flexDirection: "column", gap: 0.5, px: 1, borderRadius: 3, textTransform: "none", borderWidth: 2, borderColor: on ? "primary.main" : "divider", bgcolor: on ? (th) => alpha(th.palette.primary.main, 0.14) : "transparent", "&:hover": { borderWidth: 2, borderColor: "primary.main" } }}
            >
              <Icon sx={{ color: on ? "primary.main" : "text.secondary" }} />
              <Box component="span" sx={{ fontWeight: 700, fontSize: 13, lineHeight: 1.25 }}>{kindName(t, i18n.language, k.id, k.name_en, k.name_si)}</Box>
              <Box component="span" sx={{ fontSize: 12, color: "text.secondary", ...num }}>{k.cost ? t("ask.cost", { n: k.cost.toLocaleString() }) : t("ask.free")}</Box>
            </Button>
          );
        })}
      </Box>

      {kind && (
        <Box sx={{ mt: 1.5 }}>
          <TextField
            fullWidth
            multiline
            minRows={3}
            maxRows={10}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={t("ask.placeholder")}
            slotProps={{ htmlInput: { maxLength: MAX, "aria-label": t("ask.placeholder") } }}
          />
          <Typography data-testid="ask-price" sx={{ mt: 1, fontWeight: 700, color: short ? "error.main" : "text.primary", ...num }}>
            {cost ? t("ask.costsYouHave", { cost: cost.toLocaleString(), left: data.balance.left.toLocaleString() }) : t("ask.freeNoCredits")}
          </Typography>
          {short && <Alert severity="warning" sx={{ mt: 1 }}>{t("ask.notEnough")}</Alert>}
          {send.isError && <Alert severity="error" sx={{ mt: 1 }}>{errorText(t, send.error)}</Alert>}
          <Button fullWidth size="large" variant="contained" disableElevation startIcon={<SendIcon />} disabled={short || body.trim().length < 3 || send.isPending} onClick={submit} sx={{ mt: 1.5, minHeight: 52, borderRadius: 3, fontWeight: 800, textTransform: "none" }}>
            {t("ask.send")}
          </Button>
        </Box>
      )}
      {sent && !kind && <Alert severity="success" sx={{ mt: 1.5 }}>{t("ask.sent")}</Alert>}
    </Box>
  );
}

const STATUS_COLOR = { waiting: "warning", answered: "success", declined: "default", cancelled: "default" } as const;

function Question({ q, isNew, showWho, canAsk, jumpTo }: { q: AskQuestion; isNew: boolean; showWho: boolean; canAsk: boolean; jumpTo: boolean }) {
  const { t, i18n } = useTranslation();
  const cancel = useCancelQuestion();
  const followUp = useSendFollowUp();
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  const key = useRef(newKey());
  // The box opens at the top, and a new answer may be far below it.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (jumpTo) box.current?.scrollIntoView?.({ block: "nearest" });
  }, [jumpTo]);
  const Icon = kindIcon(q.kind);
  const plain = { whiteSpace: "pre-wrap", overflowWrap: "anywhere" } as const;

  return (
    <Box ref={box} data-testid={`ask-question-${q.id}`} sx={{ border: "1px solid", borderColor: isNew ? "primary.main" : "divider", borderRadius: 3, p: 1.5 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
        <Icon fontSize="small" sx={{ color: "text.secondary" }} />
        <Typography variant="body2" sx={{ fontWeight: 800, flex: 1, minWidth: 0 }}>
          {q.follow_up_of ? t("ask.followUp") : kindName(t, i18n.language, q.kind, q.kind_name_en, q.kind_name_si)}
        </Typography>
        {isNew && <Chip size="small" color="primary" label={t("ask.new")} />}
        <Chip size="small" color={STATUS_COLOR[q.status]} variant="outlined" label={t(`ask.status.${q.status}`)} />
      </Box>
      {q.body && <Typography variant="body2" sx={{ mt: 0.75, ...plain }}>{q.body}</Typography>}
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5, ...num }}>
        {showWho ? `${q.asked_by} · ` : ""}
        {relativeAgo(q.asked_at)} · {q.cost ? t("ask.cost", { n: q.cost.toLocaleString() }) : t("ask.free")}
      </Typography>
      {q.answer && (
        <Box sx={{ mt: 1, p: 1.25, borderRadius: 2, bgcolor: (th) => alpha(th.palette.primary.main, 0.1) }}>
          <Typography variant="caption" sx={{ fontWeight: 800 }}>GearGrid</Typography>
          <Typography variant="body2" sx={plain}>{q.answer}</Typography>
        </Box>
      )}
      {q.status === "waiting" && q.kind !== "upgrade" && (
        <Button size="small" color="inherit" disabled={cancel.isPending} onClick={() => cancel.mutate(q.id)} sx={{ mt: 0.5, textTransform: "none" }}>
          {q.cost ? t("ask.takeBack") : t("ask.takeBackFree")}
        </Button>
      )}
      {q.can_follow_up && canAsk && !writing && (
        <Button size="small" onClick={() => setWriting(true)} sx={{ mt: 0.5, textTransform: "none", fontWeight: 800 }}>
          {t("ask.askAgain")}
        </Button>
      )}
      {writing && q.can_follow_up && (
        <Box sx={{ mt: 1 }}>
          <TextField fullWidth multiline minRows={2} size="small" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("ask.placeholder")} slotProps={{ htmlInput: { maxLength: MAX, "aria-label": t("ask.placeholder") } }} />
          {followUp.isError && <Alert severity="error" sx={{ mt: 1 }}>{errorText(t, followUp.error)}</Alert>}
          <Button variant="contained" disableElevation disabled={text.trim().length < 3 || followUp.isPending} onClick={() => followUp.mutate({ key: key.current, id: q.id, body: text.trim() }, { onSuccess: () => setWriting(false) })} sx={{ mt: 1, textTransform: "none", fontWeight: 800 }}>
            {t("ask.send")}
          </Button>
        </Box>
      )}
    </Box>
  );
}

function Body({ data }: { data: AskData }) {
  const { t } = useTranslation();
  const staff = useStaffCanAsk();
  const seen = useMarkSeen();
  const topic = useAskStore((s) => s.topic);
  // Kept after they are marked as seen, so the "New" tag stays while the box is open.
  const [fresh, setFresh] = useState<number[]>([]);
  useEffect(() => {
    const unread = data.questions.filter((q) => q.unread).map((q) => q.id);
    if (!unread.length || unread.every((id) => fresh.includes(id))) return;
    setFresh((old) => [...new Set([...old, ...unread])]);
    seen.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
      {data.enabled && <Credits data={data} />}
      {data.can_ask ? <Composer data={data} /> : <Alert severity="info">{t(data.enabled ? "ask.staffOff" : "ask.planOff")}</Alert>}
      {data.is_admin && data.enabled && (
        <FormControlLabel
          control={<Switch checked={data.staff_can_ask} disabled={staff.isPending} onChange={(e) => staff.mutate(e.target.checked)} />}
          label={t("ask.staffSwitch")}
        />
      )}
      {data.questions.length > 0 && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
          <Typography sx={{ fontWeight: 800 }}>{t(data.is_admin ? "ask.shopQuestions" : "ask.myQuestions")}</Typography>
          {data.questions.map((q) => (
            <Question key={q.id} q={q} isNew={fresh.includes(q.id)} showWho={data.is_admin} canAsk={data.can_ask} jumpTo={!topic && q.id === fresh[0]} />
          ))}
        </Box>
      )}
    </Box>
  );
}

export function AskPanel() {
  const { t } = useTranslation();
  const { open, topic, close } = useAskStore();
  const { data, isError, refetch } = useAsk(open);
  return (
    <Drawer anchor="right" open={open} onClose={close} sx={{ zIndex: (th) => th.zIndex.modal }} slotProps={{ paper: { sx: { width: { xs: "100%", sm: 420 }, backgroundImage: "none" } } }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 2, py: 1.5, borderBottom: "1px solid", borderColor: "divider" }}>
        <Typography variant="h6" component="h2" sx={{ fontWeight: 900, flex: 1 }}>{t("ask.title")}</Typography>
        <IconButton aria-label={t("ask.close")} onClick={close}><CloseIcon /></IconButton>
      </Box>
      <Box sx={{ p: 2, overflowY: "auto", flex: 1, minHeight: 0 }}>
        {data ? (
          <Body key={topic ?? "all"} data={data} />
        ) : isError ? (
          <Alert severity="error" action={<Button color="inherit" onClick={() => refetch()}>{t("ask.again")}</Button>}>{t("ask.loadFailed")}</Alert>
        ) : (
          <Skeleton variant="rounded" height={220} />
        )}
      </Box>
    </Drawer>
  );
}
