import type { NightColours } from "@/app/theme";
import { tk } from "@/i18n/marker";

/**
 * THE NIGHT LOOKS. One look is this short list of colours; the pages take everything from it, so changing a
 * colour here changes it on every page. "Original" is no look at all: the app exactly as it always was.
 *
 * To add one: copy an entry, give it its own id and colours, and add its name to `season.looks` in both languages.
 * Its pictures are optional: a folder with the same id, listed in seasons.ts.
 * `looks.test.ts` checks that every word can be read on every surface.
 */
export interface Look extends NightColours {
  id: string;
  name: string;
  /** The wish shown behind the frosty window. */
  wish: string;
  /** Lights, presents and baubles. */
  toys: [string, string, string, string];
  ground: string;
}

export const LOOKS: Look[] = [
  {
    id: "christmas", name: tk("season.looks.christmas"), wish: tk("season.wish.christmas"),
    sky: ["#070d1c", "#14264a"], card: "#13203b", raised: "#1c2d50", line: "#2f4470", text: "#f4f7fc", soft: "#b9c6dd",
    toys: ["#ff6b63", "#ffd36b", "#5fd39a", "#86c8ff"], ground: "#e8f1fb",
  },
  {
    id: "vesak", name: tk("season.looks.vesak"), wish: tk("season.wish.vesak"),
    sky: ["#0b0920", "#2a1f5c"], card: "#1b1740", raised: "#282257", line: "#463c86", text: "#f6f4fd", soft: "#c5bfe2",
    toys: ["#ff8fc0", "#ffe08a", "#9be7ff", "#c7a8ff"], ground: "#3a3178",
  },
  {
    id: "avurudu", name: tk("season.looks.avurudu"), wish: tk("season.wish.avurudu"),
    sky: ["#1c0a0d", "#5a1d1a"], card: "#2c1214", raised: "#40191a", line: "#6e2f2b", text: "#fdf5f1", soft: "#e6c6bb",
    toys: ["#ff7a4d", "#ffcf4a", "#8fdc7a", "#fff0a8"], ground: "#7a3a20",
  },
  {
    id: "night", name: tk("season.looks.night"), wish: tk("season.wish.night"),
    sky: ["#0b1220", "#0f172a"], card: "#172136", raised: "#212d45", line: "#34435f", text: "#f4f7fc", soft: "#b9c6dd",
    toys: ["#f0ad45", "#8fb7ff", "#6fd6a2", "#d9a6ff"], ground: "#1e293b",
  },
];
