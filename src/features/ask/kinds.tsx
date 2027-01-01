import BarChartOutlinedIcon from "@mui/icons-material/BarChartOutlined";
import ChatBubbleOutlineOutlinedIcon from "@mui/icons-material/ChatBubbleOutlineOutlined";
import HandymanOutlinedIcon from "@mui/icons-material/HandymanOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import ReportProblemOutlinedIcon from "@mui/icons-material/ReportProblemOutlined";
import RocketLaunchOutlinedIcon from "@mui/icons-material/RocketLaunchOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import type { SvgIconComponent } from "@mui/icons-material";

import { tk } from "@/i18n/marker";

const ICONS: Record<string, SvgIconComponent> = {
  how_to: MenuBookOutlinedIcon,
  check: SearchOutlinedIcon,
  report: BarChartOutlinedIcon,
  job: HandymanOutlinedIcon,
  fault: ReportProblemOutlinedIcon,
  upgrade: RocketLaunchOutlinedIcon,
};
export const kindIcon = (id: string): SvgIconComponent => ICONS[id] ?? ChatBubbleOutlineOutlinedIcon;

const NAMES: Record<string, string> = {
  how_to: tk("ask.kinds.how_to"),
  check: tk("ask.kinds.check"),
  report: tk("ask.kinds.report"),
  job: tk("ask.kinds.job"),
  fault: tk("ask.kinds.fault"),
  upgrade: tk("ask.kinds.upgrade"),
};

/** A name typed in the console wins; the built-in kinds are otherwise translated. */
export const kindName = (t: (key: string) => string, language: string, id: string, en?: string | null, si?: string | null) =>
  (language?.startsWith("si") ? si : en) || (NAMES[id] ? t(NAMES[id]) : en || id);
