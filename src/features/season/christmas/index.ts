import type { SeasonPack } from "../types";
import { frame } from "./frame";
import { ChristmasLorry } from "./lorry/ChristmasLorry";
import { HeaderNote, HeaderScene, headerSx } from "./dashboard/Header";
import { Backdrop, CardTrim, FooterScene, pageSx } from "./dashboard/Page";

const christmas: SeasonPack = {
  frame,
  dashboard: { headerSx, pageSx, HeaderScene, HeaderNote, Backdrop, CardTrim, FooterScene },
  BillScene: ChristmasLorry,
};
export default christmas;
