import { memo } from "react";
import { Falling, svgUrl } from "../parts/Falling";
import { Hanging, MenuScene } from "../parts/Hanging";
import type { SeasonPack } from "../types";

const lantern = (colour: string) => (
  <>
    <path d="M11 0v6" stroke="#c9bdf5" />
    <path d="M11 5L20 14 11 23 2 14Z" fill={colour} />
    <path d="M11 5L15 14 11 23 7 14Z" fill="#fff" opacity=".45" />
    <path d="M6 21v12M11 24v11M16 21v12" stroke={colour} strokeWidth="2" />
  </>
);

const petal = (x: number, y: number, s: number, turn: number) => `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" d="M0-8Q7-1 0 8-7-1 0-8Z"/>`;
const petals = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" fill="#ffc4de">${petal(40, 50, 0.7, 20)}${petal(170, 110, 0.55, -30)}${petal(90, 210, 0.6, 60)}${petal(250, 250, 0.7, 10)}</svg>`);
const Backdrop = memo(() => <Falling layers={[{ image: petals, size: 300, seconds: 36, opacity: 0.55 }]} />);

const MenuFoot = () => (
  <MenuScene>
    <path d="M0 74Q70 66 140 73T260 70V90H0Z" fill="#3a3178" />
    {[60, 196].map((x) => (
      <g key={x} transform={`translate(${x} 78)`}>
        <path d="M0-34Q12-16 0 0-12-16 0-34Z" fill="#ff9cc9" />
        <path d="M-4 0Q-30-4-26-24-8-20-4 0ZM4 0Q30-4 26-24 8-20 4 0Z" fill="#e979b0" />
      </g>
    ))}
  </MenuScene>
);

const vesak: SeasonPack = { frame: { TopBar: () => <Hanging draw={lantern} />, Backdrop, MenuFoot }, dashboard: { Backdrop } };
export default vesak;
