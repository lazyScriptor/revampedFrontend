import type { SeasonPack } from "../types";
import { ChristmasLorry } from "./lorry/ChristmasLorry";
import { HeaderNote, HeaderScene, headerSx } from "./dashboard/Header";
import { Backdrop, CardTrim, FooterScene, pageSx } from "./dashboard/Page";

const christmas: SeasonPack = {
  dashboard: { headerSx, pageSx, HeaderScene, HeaderNote, Backdrop, CardTrim, FooterScene },
  BillScene: ChristmasLorry,
};
export default christmas;
