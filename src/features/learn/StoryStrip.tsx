// Four small pictures before the road: what goes wrong without this, and the same day done right.
import { Box } from "@mui/material";
import { Icon, LetterFace, MachinePicture } from "@/components/ui/pictures";
import { say, Words } from "./words";
import type { Art, Lang, Mood, Story } from "./types";

const INK = "#0F172A";
/** The pictures stay light in the dark look too, so their ink is fixed. */
const MOOD: Record<Mood, { bg: string; ink: string }> = {
  start: { bg: "#FFE9B8", ink: INK },
  think: { bg: "#FDE2CC", ink: INK },
  bad: { bg: "#FBD5D5", ink: "#B91C1C" },
  good: { bg: "#CFEFDA", ink: "#047857" },
};
const num = { fontVariantNumeric: "tabular-nums" } as const;
const rs = (n: number) => n.toLocaleString("en-LK");

function Piece({ art, mood, lang }: { art: Art; mood: Mood; lang: Lang }) {
  const { ink } = MOOD[mood];
  if ("face" in art) return <LetterFace name={say(art.face, lang)} seed={art.face[1]} size={46} />;
  if ("icon" in art) return <Box sx={{ color: ink, lineHeight: 0 }}><Icon name={art.icon} size={46} /></Box>;
  if ("money" in art) return <Box sx={{ px: "12px", py: "2px", borderRadius: "10px", bgcolor: ink, color: "#fff", fontSize: 18, fontWeight: 900, whiteSpace: "nowrap", ...num }}>{lang === "si" ? "රු." : "Rs."} {rs(art.money)}</Box>;
  if ("machine" in art) {
    return (
      <Box sx={{ display: "flex", alignItems: "center", gap: "6px", fontSize: 22, fontWeight: 900, ...num }}>
        <MachinePicture name={art.machine} size={50} />
        {art.count !== undefined && `×${art.count}`}
      </Box>
    );
  }
  return (
    <Box sx={{ display: "flex", justifyContent: "center", gap: "6px", width: "100%" }}>
      {art.papers.map((n, i) => {
        const lost = art.lost === i;
        return (
          <Box key={i} sx={{ flex: "0 1 62px", py: "6px", borderRadius: "8px", textAlign: "center", bgcolor: lost ? "transparent" : "#fff", border: "2px", borderStyle: lost ? "dashed" : "solid", borderColor: lost ? "#B91C1C" : INK, color: lost ? "#B91C1C" : INK }}>
            <Box sx={{ display: "grid", placeItems: "center" }}><Icon name={lost ? "x" : "list"} size={22} /></Box>
            <Box sx={{ fontSize: { xs: 12, sm: 14 }, fontWeight: 900, ...num }}>{rs(n)}</Box>
          </Box>
        );
      })}
    </Box>
  );
}

export function StoryStrip({ story, lang, inLesson = false }: { story: Story; lang: Lang; inLesson?: boolean }) {
  return (
    <Box data-testid={inLesson ? "lesson-story" : "why-story"}>
      <Box component={inLesson ? "h4" : "h3"} sx={{ m: "0 0 10px", fontSize: { xs: 19, sm: 22 }, fontWeight: 900, lineHeight: 1.4 }}>{say(story.title, lang)}</Box>
      <Box component="ol" sx={{ m: 0, p: 0, listStyle: "none", display: "grid", gridTemplateColumns: { xs: "1fr 1fr", lg: "repeat(4, 1fr)" }, gap: { xs: "8px", sm: "12px" } }}>
        {story.frames.map((f, i) => (
          <Box component="li" key={i} sx={{ borderRadius: "18px", overflow: "hidden", border: "2px solid", borderColor: "divider", display: "flex", flexDirection: "column", minWidth: 0 }}>
            <Box aria-hidden sx={{ bgcolor: MOOD[f.mood].bg, color: INK, p: "12px 8px", minHeight: 132, display: "flex", flexWrap: "wrap", alignItems: "center", alignContent: "center", justifyContent: "center", gap: "10px" }}>
              {f.art.map((a, n) => <Piece key={n} art={a} mood={f.mood} lang={lang} />)}
            </Box>
            <Box sx={{ p: { xs: "8px 10px", sm: "10px 12px" }, fontSize: { xs: 14.5, sm: 16 }, fontWeight: 700, lineHeight: 1.5, color: "text.primary" }}>{i + 1}. <Words text={f.text} lang={lang} /></Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}
