/** The drawings of the Christmas dashboard. Plain shapes, no files to load. */
const RED = "#d42f2f";
const fill = { display: "block", width: "100%", height: "100%", overflow: "visible" } as const;

export function Gift({ colour }: { colour: string }) {
  return (
    <svg viewBox="0 0 20 23" aria-hidden="true" style={fill}>
      <rect x="2" y="10" width="16" height="12" rx="1.5" fill={colour} />
      <rect x="1" y="6.5" width="18" height="5" rx="1.2" fill={colour} />
      <path d="M1.5 11h17v1.2h-17Z" fill="#000" opacity=".16" />
      <path d="M8.4 6.5h3.2V22H8.4Z" fill="#fff3d6" />
      <path d="M10 6.4Q3.6 6 4.4 2.8 6 .4 10 6.4 14 .4 15.6 2.8 16.4 6 10 6.4Z" fill="none" stroke="#fff3d6" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function Reindeer({ x, nose }: { x: number; nose?: boolean }) {
  return (
    <g transform={`translate(${x} 0)`} fill="none" stroke="#f3dcae" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 24.5Q16 21 25 24" strokeWidth="7.4" />
      <path d="M25 23L31 14" strokeWidth="4.4" />
      <path d="M31 13.4L36.5 15" strokeWidth="4" />
      <path d="M31 11l-2.6-3M30.5 10Q28 6 29.5 1.5M29 6l-3.6-2.4M32 10.6Q34 6.5 37 4.6M34 7l-.2-4" strokeWidth="1.3" />
      <path d="M24 26l7 3.5 3.6-1.6M22 27l5.6 5.4 3.6-.4M8 26l-5 5.6-3.4.4M10 27l-2.6 7-3.4 1.4" strokeWidth="1.9" />
      <path d="M4 23l-2.6-2.6" strokeWidth="2.4" />
      <path d="M22.4 20.4l3.8 6" stroke={RED} strokeWidth="1.8" />
      {nose && <circle cx="38.6" cy="15.4" r="1.9" fill="#ff4d4d" stroke="none" />}
    </g>
  );
}

export function Sleigh() {
  return (
    <svg viewBox="0 0 180 44" aria-hidden="true" style={fill}>
      <path d="M52 24Q80 30 96 24M52 22Q110 33 142 23" fill="none" stroke="#f3dcae" strokeWidth=".9" />
      <Reindeer x={86} />
      <Reindeer x={132} nose />
      {/* the sack, Santa, the sleigh */}
      <path d="M8 24Q3 9 15 7.5 27 8 24 24Z" fill="#8a5a34" /><path d="M11 9l8 .4" stroke="#f3dcae" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M27 26Q26 13 34 13t9 13Z" fill={RED} />
      <path d="M38 17l12 4.4" stroke={RED} strokeWidth="4" strokeLinecap="round" /><circle cx="51" cy="21.8" r="1.8" fill="#fff" />
      <circle cx="35.4" cy="9.4" r="4.2" fill="#f6c9a4" /><path d="M31.4 9.6q.4 7.4 5 7.6 4-1 3.4-7-4 2.4-8.4-.6Z" fill="#fff" />
      <path d="M31 7.4Q31.4 1.6 36 1.8 32 2 25.6 6.2 29 5.4 31 7.4ZM31 7.4Q33 1 36.6 2q3 1.6 3 5.4Z" fill={RED} /><path d="M30.8 7.4h9" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" /><circle cx="25.6" cy="6.6" r="1.7" fill="#fff" />
      <path d="M3 17Q6 22 10 22.4H50Q55 21 56.6 15.6 60 18 57 26 53.4 34 46 34H16Q5 33 3 17Z" fill="#b3202a" /><path d="M5.4 24.6Q20 27.6 56 24.6" fill="none" stroke="#ffd166" strokeWidth="1.6" />
      <path d="M17 34v5M44 34v5M6 39.4H54Q61 39 61 33" fill="none" stroke="#ffd166" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

const HOLLY = (
  <>
    <path d="M15 17Q12 12 13.6 9 10.6 9.4 9.4 6.4 7 8.4 4 6 4 9.4 1 10.6 4 12.4 3.4 15.6 6.8 14.6 8.6 17.4 11 15.4 15 17Z" fill="#2f7d55" />
    <path d="M16 17Q17.4 11.6 21 11 19.6 8.2 22 6.2 25 7.6 27.6 5 28.2 8.6 31 9.6 28.8 12 30 15 26.6 14.6 25 17.4 22 15.8 16 17Z" fill="#38916a" />
    <path d="M15 17L5 8.6M16 17L27.6 8" stroke="#1f5a3c" strokeWidth=".9" />
    <circle cx="13" cy="18.6" r="3.2" fill={RED} /><circle cx="18.6" cy="18.8" r="3.2" fill="#b3202a" /><circle cx="15.8" cy="14.8" r="3.2" fill="#e24a45" />
    <circle cx="14.9" cy="13.8" r=".8" fill="#fff" opacity=".8" />
  </>
);
const BELL = (
  <>
    <path d="M16 6Q8 0 6.6 5t9.4 2q8 3 9.4-2T16 6Z" fill={RED} />
    <path d="M16 6Q23 8 23 16l2.4 4.4H6.6L9 16Q9 8 16 6Z" fill="#e8ab3c" /><path d="M12.6 10.4q-1.4 2-1.4 5.6" stroke="#fff0c4" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    <rect x="6" y="19" width="20" height="2.8" rx="1.4" fill="#c98a22" /><circle cx="16" cy="23.4" r="2.2" fill="#a86f17" />
  </>
);
const STAR = (
  <>
    <path d="M16 1l4 8 9 1.2-6.6 6 1.8 8.8L16 20.6 7.8 25l1.8-8.8L3 10.2 12 9Z" fill="#f2b63d" /><path d="M16 1v19.6L7.8 25l1.8-8.8L3 10.2 12 9Z" fill="#ffd77a" />
  </>
);
const ORNAMENTS = [HOLLY, BELL, STAR];
export const Ornament = ({ index }: { index: number }) => (
  <svg viewBox="0 0 32 26" aria-hidden="true" style={fill}>{ORNAMENTS[index % ORNAMENTS.length]}</svg>
);

export function Snowman() {
  return (
    <svg viewBox="0 0 60 84" aria-hidden="true" style={fill}>
      <ellipse cx="30" cy="80" rx="24" ry="3.4" fill="#9db6d1" opacity=".5" />
      <g className="xmas-arm" style={{ transformBox: "fill-box", transformOrigin: "0 100%" }}><path d="M41 44L55 32M50 36l1-6M51.6 35l6 .2" stroke="#6b4630" strokeWidth="2.2" strokeLinecap="round" fill="none" /></g>
      <path d="M19 45L5 52M10 49.6l-4-2.6" stroke="#6b4630" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="30" cy="62" r="19" fill="#fff" stroke="#c4d6e8" strokeWidth="1.4" /><circle cx="30" cy="41" r="13.6" fill="#fff" stroke="#c4d6e8" strokeWidth="1.4" /><circle cx="30" cy="23" r="10.4" fill="#fff" stroke="#c4d6e8" strokeWidth="1.4" />
      <path d="M20 31q10 6 20 0l1 4.6q-11 6-22 0Z" fill={RED} /><path d="M36 34l5 14 5-2-5-13Z" fill="#b3202a" />
      <circle cx="26.4" cy="21" r="1.5" fill="#22242a" /><circle cx="34" cy="21" r="1.5" fill="#22242a" /><path d="M30 24l9 1.8-9 1.2Z" fill="#e8873a" />
      <path d="M25.6 28q4.4 2.6 8.4 0" stroke="#22242a" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      {[43, 57, 65].map((y) => <circle key={y} cx="30" cy={y} r="1.7" fill="#22242a" />)}
      <g className="xmas-hat" style={{ transformBox: "fill-box", transformOrigin: "0 100%" }}><rect x="21.5" y="1" width="17" height="13" rx="1.5" fill="#2b2d33" /><rect x="21.5" y="9.6" width="17" height="3.4" fill={RED} /><rect x="16.5" y="12.6" width="27" height="3" rx="1.5" fill="#2b2d33" /></g>
    </svg>
  );
}

export function FooterHills() {
  return (
    <svg viewBox="0 0 1200 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
      <path d="M0 78Q180 36 400 70T820 62T1200 58V130H0Z" fill="#d3e1f0" />
      {[[430, 84, 0.8], [462, 88, 1.15], [500, 86, 0.7], [760, 86, 0.75], [794, 88, 1.1], [120, 80, 0.9], [160, 82, 0.65], [1060, 80, 1], [1100, 82, 0.7]].map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <rect x="-2.5" y="-4" width="5" height="8" fill="#6b4630" />
          <path d="M0-52L14-30H7L18-14H9L22-3H-22L-9-14H-18L-7-30H-14Z" fill="#3b7f62" />
          <path d="M0-52L7-41Q2-38-1-42T-7-41ZM-18-14L-11-23Q-4-16 2-21T11-23L18-14Q8-10 0-14T-18-14Z" fill="#fff" opacity=".95" />
        </g>
      ))}
      <path d="M0 98Q200 80 430 92T860 88T1200 94V130H0Z" fill="#fff" />
    </svg>
  );
}
