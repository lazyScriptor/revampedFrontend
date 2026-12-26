import { memo } from "react";
import { Falling, svgUrl } from "../parts/Falling";
import { Hanging, MenuScene } from "../parts/Hanging";
import type { SeasonPack } from "../types";

const flag = (colour: string) => (
  <>
    <path d="M0 1H22" stroke="#ffe9b8" strokeWidth="1.5" />
    <path d="M1 1H21L11 31Z" fill={colour} />
  </>
);

const leaf = (x: number, y: number, s: number, turn: number) => `<path transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" d="M-6 6Q-7-6 6-7 7 5-6 6Z"/>`;
const leaves = svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" fill="#ff6a3c">${leaf(40, 60, 0.7, 0)}${leaf(180, 100, 0.6, 50)}${leaf(90, 220, 0.6, -40)}${leaf(250, 240, 0.7, 20)}</svg>`);
const Backdrop = memo(() => <Falling layers={[{ image: leaves, size: 300, seconds: 32, opacity: 0.5 }]} />);

const MenuFoot = () => (
  <MenuScene>
    <circle cx="130" cy="78" r="34" fill="#ffb52e" />
    {Array.from({ length: 11 }, (_, i) => <path key={i} d="M130 34l5 9h-10z" fill="#ffd76a" transform={`rotate(${-90 + i * 18} 130 78)`} />)}
    <path d="M0 80Q70 70 140 78T260 74V90H0Z" fill="#7a3a20" />
  </MenuScene>
);

const avurudu: SeasonPack = { frame: { TopBar: () => <Hanging draw={flag} />, Backdrop, MenuFoot }, dashboard: { Backdrop } };
export default avurudu;
