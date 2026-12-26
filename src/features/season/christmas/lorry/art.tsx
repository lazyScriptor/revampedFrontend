/** The drawings of the Christmas lorry. Plain shapes, no files to load. */
const RED = "#d42f2f";
const DARK_RED = "#a81f26";
const SNOW = "#ffffff";

export function Scenery() {
  const bulbs = ["#ffd166", "#ff6b6b", "#7bd88f", "#7cc6fe"];
  return (
    <svg viewBox="0 0 320 136" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
      <defs>
        <linearGradient id="xmas-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b2a4a" />
          <stop offset="1" stopColor="#5a7196" />
        </linearGradient>
      </defs>
      <rect width="320" height="136" fill="url(#xmas-sky)" />
      <circle cx="286" cy="30" r="10" fill="#fff3cf" />
      <circle cx="281" cy="27" r="9" fill="#24355a" />
      {[[30, 34], [96, 28], [150, 40], [205, 26], [250, 46], [62, 50]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.1" fill="#fff" />)}
      <path d="M0 108Q50 84 110 102T230 98T320 104V136H0Z" fill="#a9bcd6" />
      {/* trees with snow on them */}
      {[[14, 112, 1.15], [306, 110, 0.8], [104, 104, 0.6]].map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <rect x="-2.5" y="-4" width="5" height="8" fill="#6b4630" />
          <path d="M0-52L14-30H7L18-14H9L22-3H-22L-9-14H-18L-7-30H-14Z" fill="#2c6e4f" />
          <path d="M0-52L7-41Q2-38-1-42T-7-41ZM-18-14L-11-23Q-4-16 2-21T11-23L18-14Q8-10 0-14T-18-14Z" fill={SNOW} opacity=".9" />
          <path d="M0-59l2 4.6 5 .4-3.8 3.2 1.2 4.9L0-48.5l-4.4 2.6 1.2-4.9L-7-54l5-.4z" fill="#ffd166" />
          <g fill="#ff6b6b"><circle cx="-6" cy="-18" r="2" /><circle cx="8" cy="-7" r="2" /></g><circle cx="4" cy="-28" r="2" fill="#ffd166" />
        </g>
      ))}
      <path d="M0 116Q80 108 160 114T320 113V136H0Z" fill={SNOW} />
      <path d="M0 126Q90 121 180 125T320 123V136H0Z" fill="#e4edf6" />
      {/* the string of lights */}
      <path d="M0 5Q40 19 80 5T160 5T240 5T320 5" fill="none" stroke="#0d1830" strokeWidth="1.4" />
      {Array.from({ length: 16 }, (_, i) => {
        const x = 10 + i * 20;
        const p = (x % 80) / 80;
        const up = Math.floor(x / 80) % 2 === 0 ? 1 : -1;
        const y = 5 + up * 14 * 2 * p * (1 - p);
        return <ellipse key={x} className="xmas-bulb" cx={x} cy={y + 4} rx="2.3" ry="3.2" fill={bulbs[i % 4]} style={{ animationDelay: `${(i % 4) * 0.35}s` }} />;
      })}
    </svg>
  );
}

/** Drawn on a 200 × 84 sheet; the bed runs from 6 to 130, its floor at 52. */
export function LorryBody({ colour }: { colour: string }) {
  return (
    <svg viewBox="0 0 200 84" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
      <path d="M136 62V16q0-5 5-5h25q5 0 8 5l13 22 7 3q4 2 4 7v14Z" fill={colour} />
      <path d="M145 19h20q3 0 5 3l9 15h-34Z" fill="#dff0fb" />
      <path d="M149 37l8-18h6l-8 18Z" fill="#fff" opacity=".7" />
      {/* snow on the roof */}
      <path d="M135 14q3-7 10-6 6-4 13 0 9-3 14 5-5 4-10 1-6 4-12 0-8 4-15 0Z" fill={SNOW} />
      <path d="M146 43h8" stroke="#3a2a12" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="192" y="46" width="6" height="7" rx="2" fill="#fff3b0" />
      <rect x="2" y="60" width="196" height="6" rx="2" fill="#2b2d33" />
      {/* the wreath on the nose */}
      <circle cx="184" cy="50" r="5" fill="none" stroke="#2f7d55" strokeWidth="3.2" />
      <path d="M184 55l-4 4M184 55l4 4" stroke={RED} strokeWidth="2.4" strokeLinecap="round" />
      {[34, 58, 168].map((x) => (
        <g key={x} className="xmas-wheel" style={{ transformBox: "fill-box", transformOrigin: "center" }}>
          <circle cx={x} cy="70" r="11" fill="#22242a" />
          <circle cx={x} cy="70" r="5" fill="#d5dbe3" />
          <path d={`M${x - 4} 70h8M${x} 66v8`} stroke="#7a828f" strokeWidth="1.4" />
        </g>
      ))}
    </svg>
  );
}

/** The side of the bed, in front of the machines, with a garland. */
export function LorrySide() {
  return (
    <svg viewBox="0 0 200 84" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible" }}>
      <rect x="4" y="46" width="128" height="15" rx="2" fill="#fff8ec" stroke="#2b2d33" strokeWidth="2" />
      <path d="M5 47Q21 59 37 47T69 47T101 47T131 47" fill="none" stroke="#2f7d55" strokeWidth="3.4" strokeLinecap="round" />
      {[[21, 53], [53, 41.5], [85, 53], [116, 41.5]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.2" fill={RED} />)}
      {[37, 69, 101].map((x) => <path key={x} d={`M${x} 47l-4.5-2.5v5.5l4.5-2.5 4.5 2.5v-5.5zM${x} 47l-2 6M${x} 47l2 6`} fill={RED} stroke={RED} strokeWidth="1.2" strokeLinejoin="round" />)}
    </svg>
  );
}

export function Santa({ carrying, walking, waving }: { carrying: boolean; walking: boolean; waving: boolean }) {
  return (
    <svg viewBox="0 0 48 64" aria-hidden="true" className={walking ? "xmas-walk" : undefined} style={{ display: "block", width: "100%", height: "100%", overflow: "visible" }}>
      <ellipse cx="24" cy="62.5" rx="14" ry="1.8" fill="#1b2a4a" opacity=".22" />
      <g className="xmas-leg-a"><path d="M16 46h8v11h-8z" fill={DARK_RED} /><path d="M15 55h9.5q4 1 4 6.5H15z" fill="#22242a" /></g>
      <g className="xmas-leg-b"><path d="M24 46h8v11h-8z" fill={RED} /><path d="M23.5 55H33q4 1 4 6.5H23.5z" fill="#22242a" /></g>
      <path d="M24 25q14 1 15 24.5H9Q10 26 24 25Z" fill={RED} />
      <rect x="8" y="46.5" width="32" height="5.5" rx="2.7" fill={SNOW} />
      <rect x="10.5" y="38" width="27" height="4.6" fill="#22242a" />
      <rect x="21" y="37" width="7" height="6.6" rx="1.4" fill="none" stroke="#ffd166" strokeWidth="1.8" />
      {carrying ? (
        <g fill="none" strokeLinecap="round"><path d="M13 31L9 14M35 31l4-17" stroke={DARK_RED} strokeWidth="6.5" /><path d="M9 14v-3M39 14v-3" stroke="#fff" strokeWidth="5.5" /></g>
      ) : (
        <g fill="none" strokeLinecap="round">
          <path d="M12 31L7 42" stroke={DARK_RED} strokeWidth="6.5" /><path d="M6.6 43.5v.5" stroke="#fff" strokeWidth="5.5" />
          <g className={waving ? "xmas-wave" : undefined} style={{ transformOrigin: "35px 32px" }}><path d="M36 31l7-9" stroke={DARK_RED} strokeWidth="6.5" /><path d="M43.7 20.8l.4-.5" stroke="#fff" strokeWidth="5.5" /></g>
        </g>
      )}
      {/* head: face, beard, hat */}
      <circle cx="24" cy="19" r="9" fill="#f6c9a4" />
      <path d="M14.5 18q0 14 10 15.5Q34 32 33.5 18q-2 4-5 3.5-2-1.5-4.3 0-2.2-1.5-4.3 0-3.4.5-5.4-3.5Z" fill={SNOW} />
      <path d="M21.8 25q2.4 2 4.8 0" stroke="#b5483f" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <circle cx="21" cy="17" r="1.2" fill="#22242a" /><circle cx="28" cy="17" r="1.2" fill="#22242a" />
      <circle cx="24.6" cy="19.8" r="1.7" fill="#e88f72" />
      <path d="M14.5 13Q17 2 26 3q8 .5 13 9-5-1.5-7 1.5Z" fill={RED} />
      <rect x="13" y="11" width="22" height="4.8" rx="2.4" fill={SNOW} />
      <circle cx="39" cy="13.5" r="3" fill={SNOW} />
    </svg>
  );
}

/** A ribbon over a machine's picture: every machine is a present. */
export function Bow() {
  return (
    <svg viewBox="0 0 20 10" aria-hidden="true" style={{ position: "absolute", top: "-22%", left: "20%", width: "60%", overflow: "visible" }}>
      <path d="M10 6Q3-1 1 3t9 3q7 1 9-3t-9 3ZM10 6l-4 4M10 6l4 4" fill={RED} stroke={DARK_RED} strokeWidth="1" strokeLinejoin="round" />
    </svg>
  );
}
