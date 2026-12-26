import { useTheme } from "@mui/material/styles";
import { Hanging, MenuScene } from "../parts/Hanging";
import type { SeasonPack } from "../types";
import { Backdrop } from "./dashboard/Page";

const bulb = (colour: string) => (
  <>
    <path d="M11 0v10" stroke="#9fb2d0" />
    <rect x="8" y="9" width="6" height="5" fill="#9fb2d0" />
    <ellipse cx="11" cy="23" rx="7.5" ry="10.500" fill={colour} />
    <ellipse cx="8.500" cy="19" rx="1.500" ry="3" fill="#fff" opacity=".7" />
  </>
);

function MenuFoot() {
  const night = useTheme().palette.mode === "dark";
  return (
    <MenuScene>
      <path d="M0 62Q70 44 140 60T260 50V90H0Z" fill={night ? "#1c2d50" : "#dbe6f2"} />
      {[[34, 78, 0.8], [66, 80, 1.15], [196, 78, 1], [228, 80, 0.7]].map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M0-46L10-28H5L14-13H7L18 0H-18L-7-13H-14L-5-28H-10Z" fill="#2a6b51" />
          <path d="M0-46L6-35Q0-32-6-35ZM-14-13L-8-22Q0-16 8-22L14-13Q0-8-14-13Z" fill="#eef5fc" />
        </g>
      ))}
      <path d="M0 80Q80 68 150 77T260 74V90H0Z" fill={night ? "#e8f1fb" : "#fff"} />
    </MenuScene>
  );
}

export const frame: SeasonPack["frame"] = { TopBar: () => <Hanging draw={bulb} />, Backdrop, MenuFoot };
