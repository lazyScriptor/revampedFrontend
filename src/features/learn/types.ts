import type { IconName } from "@/components/ui/pictures";
import type { FeatureKeys } from "@/features/plan/usePlan";

export type Lang = "si" | "en";
/** Sinhala first, then English. `[[some.key]]` is swapped for the app's own button word in that language. */
export type Txt = readonly [si: string, en: string];
export type Pose = "happy" | "point" | "think" | "stop";
export type GuideId = "new" | "bills" | "settle" | "start" | "cash" | "daily";

export interface Step {
  text: Txt;
  /** Which numbered frame on the picture this is about (1 = the first). */
  mark?: number;
  /** Left out when the shop's plan doesn't include it. */
  feature?: FeatureKeys;
}

export type Drawing = "days" | "sum" | "lights" | "grey" | "story" | "boxes" | "manyBills";

export type Block =
  | { kind: "picture"; shot: string; steps?: Step[]; feature?: FeatureKeys }
  | { kind: "draw"; draw: Drawing; feature?: FeatureKeys }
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

export interface Guide {
  id: GuideId;
  icon: IconName;
  title: Txt;
  /** The first page: every step as a road. */
  say: Txt;
  /** A little story before the road: why this is needed. */
  story?: Drawing;
  stations: Station[];
  lessons: Lesson[];
  feature?: FeatureKeys;
  can?: string;
}
