import type { ReactNode } from "react";

// The invoicing pages' own icon set (from the approved design). They take the text colour.

const line = (children: ReactNode) => ({ stroked: true, children });
const fill = (children: ReactNode) => ({ stroked: false, children });

const ICONS = {
  tel: line(<path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z" />),
  home: line(<path d="M3 11.5 12 4l9 7.5M5.5 10v10h13V10M10 20v-6h4v6" />),
  plus: line(<path d="M12 5v14M5 12h14" />),
  list: line(<path d="M7 3h10a1 1 0 0 1 1 1v17l-3-2-3 2-3-2-3 2V4a1 1 0 0 1 1-1zM9 8h6M9 12h6" />),
  hand: line(<path d="M3 12l4-4 5 2 5-2 4 4M7 14l4 4 6-5" />),
  who: fill(<><circle cx="12" cy="7.5" r="4.5" /><path d="M3 21c0-5 4-7.5 9-7.5s9 2.5 9 7.5z" /></>),
  what: fill(<path d="M21.7 6.6a6 6 0 0 1-8 7.2L6.3 21.2a2.4 2.4 0 0 1-3.5-3.5l7.4-7.4a6 6 0 0 1 7.2-8l-3.5 3.5.6 3.7 3.7.6z" />),
  cash: fill(<path fillRule="evenodd" d="M2 6h20v12H2zm10 2.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4zM5 8v2a2 2 0 0 0 2-2zm14 0h-2a2 2 0 0 0 2 2zM5 16h2a2 2 0 0 0-2-2zm14 0v-2a2 2 0 0 0-2 2z" />),
  card: fill(<path fillRule="evenodd" d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm-2 4v3h20V9z" />),
  bank: fill(<path d="M12 2 2 8v2h20V8zM4 12h3v6H4zm6.5 0h3v6h-3zM17 12h3v6h-3zM2 20h20v2H2z" />),
  cheque: line(<><rect x="2.5" y="6" width="19" height="12" rx="1.5" /><path d="M6 10h7M6 14h4M14 14.5c1.5-2 2 .8 3.5-.8" /></>),
  wallet: line(<><path d="M4 7h15a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a2 2 0 0 1 2-2h12" /><circle cx="16" cy="13.5" r="1.2" /></>),
  truck: fill(<><path fillRule="evenodd" d="M1 5h13v11H1zm14 4h4l4 4v3h-8z" /><circle cx="6" cy="17.5" r="2.5" /><circle cx="18" cy="17.5" r="2.5" /></>),
  cut: line(<><path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8.5" r="1" /></>),
  cal: line(<><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 2.5v4M16 2.5v4" /></>),
  print: line(<path d="M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z" />),
  find: line(<><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></>),
  x: line(<path d="M6 6l12 12M18 6 6 18" />),
  ok: line(<path d="M5 12.5l4.5 4.5L19 7.5" />),
  go: line(<path d="M4 12h16M14 6l6 6-6 6" />),
  undo: line(<path d="M9 7H4V2M4.5 7A8.5 8.5 0 1 1 4 14" />),
  clock: line(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>),
  more: fill(<><circle cx="5" cy="12" r="2.3" /><circle cx="12" cy="12" r="2.3" /><circle cx="19" cy="12" r="2.3" /></>),
  star: fill(<path d="M12 2l3 6.5 7 .8-5.2 4.8 1.4 7L12 17.6 5.8 21.1l1.4-7L2 9.3l7-.8z" />),
  chat: line(<path d="M4 20l1.3-4A8.5 8.5 0 1 1 8.5 19z" />),
  nic: line(<><rect x="2.5" y="5" width="19" height="14" rx="2" /><circle cx="8.5" cy="11" r="2" /><path d="M5.5 16c.5-1.8 5.5-1.8 6 0M14.5 10h4M14.5 14h4" /></>),
  nicBack: line(<><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M2.5 9h19M6 13h7M6 16h4M16 13h2.5v3H16z" /></>),
  cam: line(<><path d="M4 7.5h3.5L9 5h6l1.5 2.5H20a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 18V9A1.5 1.5 0 0 1 4 7.5z" /><circle cx="12" cy="13" r="3.8" /></>),
  pic: line(<><rect x="3" y="4.5" width="18" height="15" rx="2" /><circle cx="8.5" cy="9.5" r="1.6" /><path d="M3.5 17l5-4.5 3.5 3 3.5-4 5 5.5" /></>),
  bin: line(<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />),
  phone: line(<><rect x="6.5" y="2.5" width="11" height="19" rx="2" /><path d="M10.5 18.5h3" /></>),
  lic: line(<><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="2" /><path d="M4 11l6 .5M20 11l-6 .5M12 14v6" /></>),
  pass: line(<><rect x="5" y="3" width="14" height="18" rx="2" /><circle cx="12" cy="10" r="3.3" /><path d="M9 17h6" /></>),
  broke: line(<path d="M12 3 2.5 20h19zM12 10v4.5M12 17.3v.2" />),
  basket: line(<path d="M3 9h18l-2 11H5zM8 9l3-6M16 9l-3-6" />),
  drawerIn: fill(<path fillRule="evenodd" d="M10.5 2h3v5H17l-5 5.5L7 7h3.5zM2 14h20v8H2zm7 3v2h6v-2z" />),
  drawerOut: fill(<path fillRule="evenodd" d="M12 1.5l5 5.5h-3.5v5h-3V7H7zM2 14h20v8H2zm7 3v2h6v-2z" />),
  crown: fill(<path d="M3 7l4.5 4L12 4l4.5 7L21 7l-2 11H5zM5 19.5h14V22H5z" />),
  repeat: line(<path d="M4 11V9a3 3 0 0 1 3-3h12M16 2.5 19.5 6 16 9.5M20 13v2a3 3 0 0 1-3 3H5M8 21.5 4.5 18 8 14.5" />),
  seed: line(<path d="M12 21v-9M12 12c0-4 3-7 8-7 0 5-3 7-8 7zM12 15c0-3-2.5-5.5-7.5-5.5C4.5 13.5 7 15 12 15z" />),
  shield: line(<path d="M12 3l8 3v6c0 5-3.5 8-8 9.5C7.5 20 4 17 4 12V6z" />),
  sign: line(<path d="M4 16.5 14.5 6l3.5 3.5L7.5 20H4zM12.5 8l3.5 3.5M12 20.5c2-2.5 3.5-2.5 4.5-1s2 1 3.5 0" />),
  barcode: fill(<path d="M2 5h2v14H2zM6 5h1v14H6zM9 5h3v14H9zM14 5h1v14h-1zM17 5h2v14h-2zM21 5h1v14h-1z" />),
  letters: line(<path d="M2.5 19 8 5l5.5 14M4.5 14h7M21.5 19v-7M21.5 15.5a3 3.5 0 1 1-6 0 3 3.5 0 1 1 6 0" />),
  nut: line(<><path d="M7.5 3.5h9L21.5 12l-5 8.5h-9L2.5 12z" /><circle cx="12" cy="12" r="3.8" /></>),
  bolt: fill(<path d="M13 2 4 14h6l-1 8 9-12h-6z" />),
};

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  const { stroked, children } = ICONS[name];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      data-icon={name}
      style={{ display: "block", flexShrink: 0 }}
      {...(stroked
        ? { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
        : { fill: "currentColor" })}
    >
      {children}
    </svg>
  );
}
