import type { ComponentType } from "react";
import type { SxProps, Theme } from "@mui/material/styles";

/** A machine on the new bill. */
export interface BillItem {
  key: string;
  equipmentId: number;
  name: string;
  imageUrl?: string | null;
  qty: number;
}

export interface BillSceneProps {
  /** Keep the same array until the bill changes. */
  items: BillItem[];
  /** The bill is being saved: when it empties next, it was given. */
  isGiving?: boolean;
}

/** The places a festival can fill. All are optional, and none may be needed to do the work of the page. */
export interface SeasonPack {
  /** The menu and the bar at the top, on every page. */
  frame?: {
    /** Hanging from the top of the bar. Left out on a page whose own header has a scene. */
    TopBar?: ComponentType;
    /** Behind the page; it does not scroll. */
    Backdrop?: ComponentType;
    /** At the foot of the menu. */
    MenuFoot?: ComponentType;
  };
  dashboard?: {
    /** Colours of the top bar and of the page behind the cards. */
    headerSx?: SxProps<Theme>;
    pageSx?: SxProps<Theme>;
    /** Behind the name and the filters. */
    HeaderScene?: ComponentType;
    /** Beside the name: a greeting. */
    HeaderNote?: ComponentType;
    /** Behind the cards; it does not scroll. */
    Backdrop?: ComponentType;
    /** On the edge of a card. `index` is the card's place, to vary the picture. */
    CardTrim?: ComponentType<{ index: number }>;
    /** After the last card. */
    FooterScene?: ComponentType;
  };
  /** New bill, under the ID card buttons. */
  BillScene?: ComponentType<BillSceneProps>;
}
