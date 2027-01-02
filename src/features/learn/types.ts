import type { IconName } from "@/components/ui/pictures";
import type { FeatureKeys } from "@/features/plan/usePlan";

export type Lang = "si" | "en";
/** Sinhala first, then English. `[[some.key]]` is swapped for the app's own button word in that language. */
export type Txt = readonly [si: string, en: string];
export type Pose = "happy" | "point" | "think" | "stop";

export interface Step {
  text: Txt;
  /** Which numbered frame on the picture this is about (1 = the first). */
  mark?: number;
  /** Left out when the shop's plan doesn't include it. */
  feature?: FeatureKeys;
}

export type Drawing = "days" | "sum" | "lights" | "grey" | "story" | "boxes";

export type Block =
  | { kind: "picture"; shot: string; steps?: Step[]; feature?: FeatureKeys }
  | { kind: "draw"; draw: Drawing; feature?: FeatureKeys }
  /** A little story inside a lesson; any number of pictures, in any mood. */
  | { kind: "story"; story: Story; feature?: FeatureKeys }
  | { kind: "tip"; tone: "good" | "stop"; text: Txt; feature?: FeatureKeys }
  | { kind: "pair"; yes: Txt[]; no: Txt[]; feature?: FeatureKeys }
  | { kind: "help"; items: { ask: Txt; answer: Txt; feature?: FeatureKeys }[]; feature?: FeatureKeys }
  | { kind: "quiz"; ask: Txt; right: Txt; wrong: Txt; why: Txt; feature?: FeatureKeys };

export interface Lesson {
  id: string;
  icon: IconName;
  title: Txt;
  /** What the helper says at the top. */
  say: Txt;
  pose: Pose;
  feature?: FeatureKeys;
  blocks: Block[];
  /** Left out for staff without this right. */
  can?: string;
}

export interface Station {
  icon: IconName;
  title: Txt;
  text: Txt;
  /** The lesson a press opens. */
  lesson: string;
  colour: string;
  feature?: FeatureKeys;
  can?: string;
}

/** What a story picture is made of. */
export type Art =
  | { face: Txt }
  | { icon: IconName }
  /** Bills with their amounts; `lost` is the one that was missed. */
  | { papers: number[]; lost?: number }
  | { money: number }
  /** A machine by its English name, which picks the picture. */
  | { machine: string; count?: number };

/** "start" and "think" lead up to what goes wrong ("bad"); "good" is the same day done right. */
export type Mood = "start" | "think" | "bad" | "good";

export interface Story {
  title: Txt;
  frames: { mood: Mood; art: Art[]; text: Txt }[];
}

/** A screen of the app this guide opens on. */
export interface Screen {
  path: string;
  /** Only when the address also has these. */
  search?: Record<string, string>;
  /** The stop on the road that is about this screen. */
  stop?: string;
}

export type GroupId = "bills" | "people" | "machines" | "money" | "setup";

/** One guide is one file in `guides/`. Everything the window needs to know about it is in here. */
export interface Guide {
  id: string;
  /** Its short name at the top: a word of the app, or its own. */
  tab: string | Txt;
  /** Guides of one group sit side by side. */
  group: GroupId;
  screens: Screen[];
  /** Why this is needed, before the road that shows how. */
  story: Story;
  icon: IconName;
  title: Txt;
  /** The first page: every step as a road. */
  say: Txt;
  stations: Station[];
  lessons: Lesson[];
  feature?: FeatureKeys;
  can?: string;
}
