// The guide itself: a road with every step first, then one lesson a page.
import { useEffect, useMemo, useRef, useState } from "react";
import { Box, ButtonBase, Dialog, IconButton, LinearProgress, useMediaQuery, useTheme } from "@mui/material";
import { useLocation } from "@tanstack/react-router";

import i18n from "@/i18n";
import { TONE } from "@/app/tones";
import { BigAction, Icon } from "@/components/ui/pictures";
import { usePlanChecker } from "@/features/plan/usePlan";
import { useAuthStore } from "@/stores/useAuthStore";
import { usePosCartStore } from "@/features/invoices/store/posCartStore";
import { Draw } from "./Drawings";
import { HelperPicture, HelperSays } from "./Helper";
import { PictureLesson } from "./Picture";
import { RoadMap } from "./RoadMap";
import { GROUPS, GUIDES, guideFor, stopOfBill } from "./guides";
import { say, UI, Words } from "./words";
import { useLearn } from "./useLearn";
import { StoryStrip } from "./StoryStrip";
import type { Block, Guide, Lang, Lesson } from "./types";

const ROAD = "road";
const tabWord = (tab: Guide["tab"], lang: Lang) => (typeof tab === "string" ? i18n.getFixedT(lang)(tab) : say(tab, lang));
const num = { fontVariantNumeric: "tabular-nums" } as const;
const ring = { "&.Mui-focusVisible": { outline: "3px solid", outlineColor: "text.primary", outlineOffset: "2px" } } as const;

function Quiz({ block, lang, flip }: { block: Extract<Block, { kind: "quiz" }>; lang: Lang; flip: boolean }) {
  const [picked, setPicked] = useState<"right" | "wrong" | null>(null);
  const answers = (flip ? ["wrong", "right"] : ["right", "wrong"]) as ("right" | "wrong")[];
  return (
    <Box sx={{ borderRadius: "22px", p: { xs: "16px", sm: "20px" }, border: "3px dashed", borderColor: "primary.main" }}>
      <Box sx={{ fontSize: 15, fontWeight: 900, color: "text.secondary" }}>{say(UI.tryIt, lang)}</Box>
      <Box sx={{ fontSize: { xs: 18, sm: 21 }, fontWeight: 900, lineHeight: 1.5, mb: "12px" }}>{say(block.ask, lang)}</Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: "10px" }}>
        {answers.map((a) => {
          const on = picked === a;
          const tone = a === "right" ? { bgcolor: TONE.goodSoft, color: TONE.good, borderColor: TONE.good } : { bgcolor: TONE.badSoft, color: TONE.bad, borderColor: TONE.bad };
          return (
            <ButtonBase key={a} focusRipple data-testid={`quiz-${a}`} aria-pressed={on} onClick={() => setPicked(a)} sx={{ minHeight: 58, p: "10px 16px", gap: "10px", borderRadius: "14px", border: "2px solid", borderColor: "divider", fontSize: 18, fontWeight: 800, color: "text.primary", ...num, ...ring, ...(on && tone) }}>
              {on && <Icon name={a === "right" ? "ok" : "x"} size={24} />}
              {say(block[a], lang)}
            </ButtonBase>
          );
        })}
      </Box>
      <Box role="status" aria-live="polite">
        {picked && (
          <Box sx={{ mt: "14px", display: "flex", alignItems: "center", gap: "12px", fontSize: 17.5, fontWeight: 700, lineHeight: 1.55 }}>
            <HelperPicture pose={picked === "right" ? "happy" : "think"} size={58} />
            <Box>
              <Box sx={{ fontWeight: 900, fontSize: 20, color: picked === "right" ? TONE.good : TONE.bad }}>{say(picked === "right" ? UI.right : UI.wrong, lang)}</Box>
              {picked === "right" && say(block.why, lang)}
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
}

function BlockView({ block, lang, lesson, index }: { block: Block; lang: Lang; lesson: Lesson; index: number }) {
  const allowed = usePlanChecker();
  switch (block.kind) {
    case "picture":
      return <PictureLesson shot={block.shot} steps={block.steps} lang={lang} alt={say(lesson.title, lang)} />;
    case "draw":
      return <Draw draw={block.draw} lang={lang} />;
    case "story":
      return <StoryStrip story={block.story} lang={lang} inLesson />;
    case "tip": {
      const stop = block.tone === "stop";
      return (
        <Box sx={{ display: "flex", alignItems: "center", gap: "14px", p: "14px 18px", borderRadius: "18px", bgcolor: stop ? TONE.badSoft : TONE.goodSoft, fontSize: 17.5, fontWeight: 700, lineHeight: 1.6, color: "text.primary" }}>
          <Box sx={{ color: stop ? TONE.bad : TONE.good, lineHeight: 0 }}><Icon name={stop ? "broke" : "star"} size={32} /></Box>
          <Box sx={{ minWidth: 0 }}><Words text={block.text} lang={lang} /></Box>
        </Box>
      );
    }
    case "pair":
      return (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: "12px" }}>
          {([["yes", block.yes, TONE.good, TONE.goodSoft, "ok"], ["no", block.no, TONE.bad, TONE.badSoft, "x"]] as const).map(([key, list, ink, bg, icon]) => (
            <Box key={key} sx={{ borderRadius: "18px", p: "14px 18px", bgcolor: bg }}>
              <Box sx={{ fontSize: 20, fontWeight: 900, color: ink, mb: "4px" }}>{say(UI[key], lang)}</Box>
              {list.map((t) => (
                <Box key={t[1]} sx={{ display: "flex", gap: "10px", alignItems: "center", py: "4px", fontSize: 17, fontWeight: 700, lineHeight: 1.5, color: "text.primary" }}>
                  <Box sx={{ color: ink, lineHeight: 0 }}><Icon name={icon} size={22} /></Box>
                  <Box><Words text={t} lang={lang} /></Box>
                </Box>
              ))}
            </Box>
          ))}
        </Box>
      );
    case "help":
      return (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, gap: "12px" }}>
          {block.items.filter((i) => !i.feature || allowed(i.feature)).map((i) => (
            <Box key={i.ask[1]} sx={{ borderRadius: "18px", border: "2px solid", borderColor: "divider", overflow: "hidden" }}>
              <Box sx={{ p: "10px 16px", bgcolor: "surface.muted", fontSize: 18, fontWeight: 900, lineHeight: 1.5 }}>{say(i.ask, lang)}</Box>
              <Box sx={{ p: "12px 16px", fontSize: 17, fontWeight: 600, lineHeight: 1.65 }}><Words text={i.answer} lang={lang} /></Box>
            </Box>
          ))}
        </Box>
      );
    case "quiz":
      return <Quiz block={block} lang={lang} flip={index % 2 === 1} />;
  }
}

/** What this shop's plan, and this person's rights, include of a guide. */
const useGuides = (): Guide[] => {
  const allowed = usePlanChecker();
  const can = useAuthStore((s) => s.hasPermission);
  const ok = (x: { feature?: Lesson["feature"]; can?: string }) => (!x.feature || allowed(x.feature)) && (!x.can || can(x.can));
  return GUIDES.filter(ok).map((g) => ({
    ...g,
    stations: g.stations.filter((s) => ok(s) && g.lessons.some((l) => l.id === s.lesson && ok(l))),
    lessons: g.lessons.filter(ok).map((l) => ({ ...l, blocks: l.blocks.filter(ok) })),
  }));
};

export default function LearnWindow() {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down("sm"));
  const narrow = useMediaQuery(theme.breakpoints.down("md"));
  const allowed = usePlanChecker();
  const { setOpen, setLang, visit, seen, at } = useLearn();
  const lang: Lang = useLearn((s) => s.lang) ?? "si";
  const { path, search } = useLocation({ select: (l) => ({ path: l.pathname, search: l.search as Record<string, unknown> }) });
  const guides = useGuides();
  const screen = guideFor(guides, path, search);
  const [chosen, setChosen] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  // Going to another screen brings that screen's guide.
  useEffect(() => setChosen(null), [screen?.id]);
  const guide = guides.find((g) => g.id === (chosen ?? screen?.id)) ?? null;

  const tabs = guides.filter((g) => g.group === guide?.group);

  const pages = useMemo(() => (guide ? [ROAD, ...guide.lessons.map((l) => l.id)] : []), [guide]);
  const page = guide && at[guide.id] && pages.includes(at[guide.id]!) ? at[guide.id]! : ROAD;
  const index = pages.indexOf(page);
  const lesson = guide?.lessons.find((l) => l.id === page) ?? null;

  const body = useRef<HTMLDivElement>(null);
  // In braces: newer browsers return a promise from scrollTo, and an effect must return nothing.
  useEffect(() => {
    body.current?.scrollTo?.({ top: 0 });
  }, [page, guide?.id]);

  const customer = usePosCartStore((s) => s.selectedCustomer);
  const lines = usePosCartStore((s) => s.lines);
  // The half-made bill knows how far it is; other screens are one fixed stop.
  const stop = guide && guide.id === screen?.id ? (guide.id === "new" ? stopOfBill({ selectedCustomer: customer, lines: lines as any }, allowed("invoices.return_day")) : screen.stop) : null;
  const nowIndex = guide && stop ? guide.stations.findIndex((s) => s.lesson === stop) : -1;

  const close = () => setOpen(false);
  const open = (id: string) => {
    if (guide) visit(guide.id, id);
    setListOpen(false);
  };

  const list = guide && (
    <Box component="nav" aria-label={say(UI.lessons, lang)} sx={{ display: "grid", gap: "4px", alignContent: "start" }}>
      {pages.map((id, i) => {
        const l = guide.lessons.find((x) => x.id === id);
        const on = id === page;
        const read = !!l && seen.includes(`${guide.id}/${id}`);
        return (
          <ButtonBase key={id} focusRipple aria-current={on ? "page" : undefined} data-testid={`lesson-${id}`} onClick={() => open(id)} sx={{ justifyContent: "flex-start", textAlign: "left", gap: "10px", minHeight: 46, p: "6px 10px", borderRadius: "12px", fontSize: 15.5, fontWeight: on ? 900 : 700, lineHeight: 1.35, color: on ? "primary.contrastText" : "text.primary", bgcolor: on ? "primary.main" : "transparent", "&:hover": { bgcolor: on ? "primary.main" : "action.hover" }, ...ring }}>
            <Box sx={{ width: 26, flexShrink: 0, display: "grid", placeItems: "center" }}><Icon name={l ? l.icon : "go"} size={21} /></Box>
            <Box sx={{ flex: 1, minWidth: 0 }}>{l ? say(l.title, lang) : say(UI.road, lang)}</Box>
            {read && !on && <Box aria-label={say(UI.read, lang)} role="img" sx={{ color: TONE.good, lineHeight: 0 }}><Icon name="ok" size={18} /></Box>}
            {i > 0 && on && <Box sx={{ fontSize: 13, ...num }}>{i}</Box>}
          </ButtonBase>
        );
      })}
    </Box>
  );

  return (
    <Dialog
      open
      onClose={close}
      fullScreen={narrow}
      maxWidth={false}
      aria-labelledby="learn-title"
      slotProps={{ paper: { lang, "data-testid": "learn-window", sx: { width: narrow ? "100%" : "min(1280px, calc(100vw - 48px))", height: narrow ? "100%" : "calc(100vh - 48px)", maxHeight: "none", m: narrow ? 0 : "24px", borderRadius: narrow ? 0 : "22px", overflow: "hidden", display: "flex", flexDirection: "column", backgroundImage: "none" } } as any }}
    >
      {/* which guide, which language, close */}
      <Box sx={{ flexShrink: 0, display: "flex", alignItems: "center", flexWrap: { xs: "wrap", md: "nowrap" }, gap: "8px 12px", p: { xs: "10px 12px", md: "12px 18px" }, borderBottom: "1px solid", borderColor: "divider" }}>
        <Box sx={{ width: 42, height: 42, flexShrink: 0, borderRadius: "12px", bgcolor: "primary.main", color: "primary.contrastText", display: { xs: "none", sm: "grid" }, placeItems: "center" }}>
          <Icon name={guide?.icon ?? "star"} size={24} />
        </Box>
        <Box id="learn-title" component="h2" sx={{ m: 0, flex: 1, minWidth: 0, fontSize: { xs: 18, md: 21 }, fontWeight: 900, lineHeight: 1.35 }}>{say(guide ? guide.title : UI.guides, lang)}</Box>
        {guide && <Box role="group" aria-label={say(UI.lessons, lang)} sx={{ order: { xs: 3, md: 0 }, width: { xs: "100%", md: "auto" }, display: "flex", gap: "4px", p: "4px", borderRadius: "14px", bgcolor: "surface.muted" }}>
          <ButtonBase focusRipple aria-label={say(UI.guides, lang)} data-testid="guide-all" onClick={() => { setChosen("all"); setListOpen(false); }} sx={{ flexShrink: 0, minHeight: 40, px: { xs: "8px", sm: "12px" }, gap: "6px", borderRadius: "10px", fontSize: 15, fontWeight: 800, color: "text.primary", ...ring }}>
            <Icon name="list" size={20} />{!phone && say(UI.all, lang)}
          </ButtonBase>
          {tabs.map((g) => {
            const on = g.id === guide.id;
            return (
              <ButtonBase key={g.id} focusRipple aria-pressed={on} data-testid={`guide-${g.id}`} onClick={() => { setChosen(g.id); setListOpen(false); }} sx={{ flex: { xs: 1, md: "none" }, minWidth: 0, minHeight: 40, px: { xs: "5px", sm: "12px" }, borderRadius: "10px", fontSize: { xs: tabs.length > 3 ? 12.5 : 14, md: 15 }, fontWeight: 800, lineHeight: 1.25, color: on ? "background.paper" : "text.primary", bgcolor: on ? "text.primary" : "transparent", ...ring }}>
                {tabWord(g.tab, lang)}
              </ButtonBase>
            );
          })}
        </Box>}
        <Box role="group" aria-label={say(UI.language, lang)} sx={{ display: "flex", borderRadius: "12px", border: "1px solid", borderColor: "divider", overflow: "hidden", flexShrink: 0 }}>
          {(["si", "en"] as const).map((l) => (
            <ButtonBase key={l} lang={l} aria-pressed={lang === l} data-testid={`learn-lang-${l}`} onClick={() => setLang(l)} sx={{ minHeight: 42, px: { xs: "10px", sm: "14px" }, fontSize: 14.5, fontWeight: 800, bgcolor: lang === l ? "primary.main" : "transparent", color: lang === l ? "primary.contrastText" : "text.primary" }}>
              {l === "si" ? "සිංහල" : phone ? "EN" : "English"}
            </ButtonBase>
          ))}
        </Box>
        <IconButton aria-label={say(UI.close, lang)} data-testid="learn-close" onClick={close} sx={{ width: 44, height: 44, flexShrink: 0, color: "text.primary" }}><Icon name="x" size={22} /></IconButton>
      </Box>

      {guide && <LinearProgress variant="determinate" aria-label={say(UI.step, lang)} value={(index / Math.max(1, pages.length - 1)) * 100} sx={{ flexShrink: 0, height: 6 }} />}

      <Box sx={{ flex: 1, minHeight: 0, display: "flex" }}>
        {!narrow && guide && <Box sx={{ width: 262, flexShrink: 0, overflowY: "auto", p: "12px", borderRight: "1px solid", borderColor: "divider" }}>{list}</Box>}
        <Box ref={body} tabIndex={-1} data-testid="learn-page" sx={{ flex: 1, minWidth: 0, overflowY: "auto", p: { xs: "14px 12px 22px", md: "22px 28px 30px" }, outline: "none" }}>
          {!guide ? (
            <Box sx={{ display: "grid", gap: "18px", maxWidth: 860, mx: "auto" }}>
              <HelperSays pose="happy">{say(chosen === "all" || screen ? UI.pick : UI.noGuide, lang)}</HelperSays>
              {GROUPS.map((group) => ({ ...group, guides: guides.filter((g) => g.group === group.id) })).filter((group) => group.guides.length > 0).map((group) => (
                <Box key={group.id} component="section" aria-label={say(group.title, lang)}>
                  <Box component="h3" sx={{ m: "0 0 8px", fontSize: 17, fontWeight: 900, color: "text.secondary" }}>{say(group.title, lang)}</Box>
                  <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: "10px" }}>
                    {group.guides.map((g) => (
                      <ButtonBase key={g.id} focusRipple data-testid={`pick-${g.id}`} onClick={() => setChosen(g.id)} sx={{ justifyContent: "flex-start", textAlign: "left", gap: "12px", minHeight: 64, p: "10px 14px", borderRadius: "16px", border: "1px solid", borderColor: "divider", bgcolor: "surface.muted", fontSize: 17, fontWeight: 800, lineHeight: 1.35, color: "text.primary", "&:hover": { bgcolor: "action.hover" }, ...ring }}>
                        <Box sx={{ width: 42, height: 42, flexShrink: 0, borderRadius: "12px", bgcolor: "primary.main", color: "primary.contrastText", display: "grid", placeItems: "center" }}><Icon name={g.icon} size={24} /></Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>{say(g.title, lang)}</Box>
                        {g.lessons.length > 0 && g.lessons.every((l) => seen.includes(`${g.id}/${l.id}`)) && <Box role="img" aria-label={say(UI.read, lang)} sx={{ color: TONE.good, lineHeight: 0 }}><Icon name="ok" size={22} /></Box>}
                      </ButtonBase>
                    ))}
                  </Box>
                </Box>
              ))}
            </Box>
          ) : listOpen ? (
            list
          ) : !lesson ? (
            <Box sx={{ display: "grid", gap: { xs: "14px", md: "18px" }, maxWidth: 1040, mx: "auto" }}>
              <HelperSays pose="happy">{say(guide.say, lang)}</HelperSays>
              <StoryStrip story={guide.story} lang={lang} />
              <RoadMap key={guide.id} stations={guide.stations} lang={lang} now={nowIndex < 0 ? null : nowIndex} onOpen={open} tall={phone} />
            </Box>
          ) : (
            <Box key={`${guide.id}/${lesson.id}`} sx={{ display: "grid", gap: { xs: "18px", md: "24px" }, maxWidth: 1000, mx: "auto", "& > *": { minWidth: 0 } }}>
              <Box component="h3" sx={{ m: 0, display: "flex", alignItems: "center", gap: "12px", fontSize: { xs: 24, md: 30 }, fontWeight: 900, lineHeight: 1.35 }}>
                <Box sx={{ width: 50, height: 50, flexShrink: 0, borderRadius: "15px", bgcolor: "primary.main", color: "primary.contrastText", display: "grid", placeItems: "center" }}><Icon name={lesson.icon} size={29} /></Box>
                {say(lesson.title, lang)}
              </Box>
              <HelperSays pose={lesson.pose}>{say(lesson.say, lang)}</HelperSays>
              {lesson.blocks.map((b, i) => <BlockView key={i} block={b} lang={lang} lesson={lesson} index={index} />)}
            </Box>
          )}
        </Box>
      </Box>

      {guide && (
        <Box sx={{ flexShrink: 0, display: "flex", alignItems: "center", gap: "10px", p: { xs: "10px 12px", md: "12px 18px" }, borderTop: "1px solid", borderColor: "divider" }}>
          {index > 0 && (
            <BigAction data-testid="learn-back" icons={phone ? [<Box key="b" component="span" sx={{ lineHeight: 0, transform: "scaleX(-1)" }}><Icon name="go" size={24} /></Box>] : []} label={phone ? "" : say(UI.back, lang)} aria-label={say(UI.back, lang)} tone="soft" onClick={() => open(pages[index - 1])} sx={{ flex: "0 0 auto", minWidth: { xs: 62, sm: 130 }, height: 54, fontSize: 17, gap: phone ? 0 : "12px" }} />
          )}
          {narrow ? (
            <ButtonBase focusRipple data-testid="learn-list" aria-expanded={listOpen} onClick={() => setListOpen((v) => !v)} sx={{ minHeight: 54, px: "14px", gap: "8px", borderRadius: "12px", border: "1px solid", borderColor: "divider", fontSize: 15, fontWeight: 800, ...num, ...ring }}>
              <Icon name="list" size={22} />{index}/{pages.length - 1}
            </ButtonBase>
          ) : (
            <Box sx={{ flex: 1, textAlign: "center", fontSize: 15, fontWeight: 800, color: "text.secondary", ...num }}>{index > 0 && `${index} / ${pages.length - 1}`}</Box>
          )}
          <BigAction
            data-testid="learn-next"
            icons={[<Icon key="n" name={index === pages.length - 1 ? "ok" : "go"} size={24} />]}
            label={say(index === 0 ? UI.start : index === pages.length - 1 ? UI.done : UI.next, lang)}
            onClick={() => (index === pages.length - 1 ? (visit(guide.id, ROAD), close()) : open(pages[index + 1]))}
            sx={{ flex: { xs: 1, md: "0 0 auto" }, minWidth: { md: 220 }, height: 54, fontSize: 18 }}
          />
        </Box>
      )}
    </Dialog>
  );
}
