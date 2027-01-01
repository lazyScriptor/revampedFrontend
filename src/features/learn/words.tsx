import { Fragment, type ReactNode } from "react";
import { Box } from "@mui/material";
import i18n from "@/i18n";
import type { Lang, Txt } from "./types";

export const say = (text: Txt, lang: Lang) => text[lang === "si" ? 0 : 1];

/** Words of the guide window itself. */
export const UI = {
  learn: ["ඉගෙන ගන්න", "Learn"],
  road: ["පාර", "The road"],
  here: ["ඔයා ඉන්නේ මෙතන", "You are here"],
  start: ["පටන් ගමු", "Let's start"],
  next: ["ඊළඟ", "Next"],
  back: ["ආපස්සට", "Back"],
  done: ["ඉවරයි!", "All done!"],
  close: ["වහන්න", "Close"],
  lessons: ["පාඩම්", "Lessons"],
  language: ["භාෂාව", "Language"],
  tap: ["අංකයක් ඔබන්න. පින්තූරේ ඒ තැන දිලිසෙනවා.", "Press a number. That part of the picture lights up."],
  tryIt: ["ඔයාට පුළුවන්ද?", "Can you answer?"],
  right: ["හරි! නියමයි!", "Right! Well done!"],
  wrong: ["ආයෙත් බලමු.", "Try again."],
  yes: ["කරන්න", "Do"],
  no: ["එපා", "Don't"],
  noGuide: ["මේ තිරයට පාඩමක් තාම නෑ. මේවායින් එකක් තෝරන්න.", "This screen has no lessons yet. Pick one of these."],
  guides: ["මොකක්ද ඉගෙන ගන්නේ?", "What do you want to learn?"],
  pick: ["එකක් තෝරන්න. හැම පාඩමකම පින්තූර තියෙනවා.", "Pick one. Every lesson has pictures."],
  all: ["ඔක්කොම", "All"],
  step: ["පියවර", "Step"],
  read: ["කියෙව්වා", "Read"],
} satisfies Record<string, Txt>;

/** The button words come from the app itself, so the guide can't fall behind a renamed button. */
export function Words({ text, lang }: { text: Txt; lang: Lang }): ReactNode {
  const t = i18n.getFixedT(lang);
  return say(text, lang)
    .split(/(\[\[[^\]]+\]\]|\*\*[^*]+\*\*)/)
    .map((part, i) => {
      const key = part.match(/^\[\[(.+)\]\]$/)?.[1];
      const word = key ? t(key) : part.match(/^\*\*(.+)\*\*$/)?.[1];
      if (!word) return <Fragment key={i}>{part}</Fragment>;
      return (
        <Box key={i} component="b" sx={{ px: "7px", py: "1px", borderRadius: "7px", bgcolor: "surface.muted", border: "1px solid", borderColor: "divider", fontWeight: 800, boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }}>
          {word}
        </Box>
      );
    });
}
