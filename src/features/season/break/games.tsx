import { useEffect, useRef, useState } from "react";
import { Box, ButtonBase } from "@mui/material";
import { useTranslation } from "react-i18next";
import type { Look } from "../looks";
import { burst } from "../parts/burst";
import { bell, crunch, jingle, SCALE } from "../parts/sound";

export interface GameProps {
  look: Look;
}
const cover = { position: "absolute", inset: 0, width: "100%", height: "100%" } as const;
const ribbon = "#fff3d6";

/** A canvas as large as its box, or null where the browser cannot draw. */
function prepare(canvas: HTMLCanvasElement | null) {
  const pen = canvas?.getContext("2d");
  if (!canvas || !pen) return null;
  canvas.width = canvas.clientWidth || 320;
  canvas.height = canvas.clientHeight || 300;
  return { pen, width: canvas.width, height: canvas.height };
}

/** Rub the frost off a window. `round` gives a new window. */
export function WipeWindow({ look, round }: GameProps & { round: number }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number; heard: number } | null>(null);

  useEffect(() => {
    const at = prepare(canvas.current);
    if (!at) return;
    const { pen, width, height } = at;
    const ice = pen.createLinearGradient(0, 0, width, height);
    ice.addColorStop(0, "#e9f4ff");
    ice.addColorStop(1, "#9fbfe0");
    pen.fillStyle = ice;
    pen.fillRect(0, 0, width, height);
    pen.strokeStyle = "rgba(255, 255, 255, .75)";
    for (let i = 0; i < 46; i++) {
      const x = Math.random() * width;
      const y = Math.random() * height;
      const size = 6 + Math.random() * 26;
      for (let arm = 0; arm < 6; arm++) {
        pen.beginPath();
        pen.moveTo(x, y);
        pen.lineTo(x + Math.cos((arm * Math.PI) / 3 + i) * size, y + Math.sin((arm * Math.PI) / 3 + i) * size);
        pen.stroke();
      }
    }
    pen.globalCompositeOperation = "destination-out";
    pen.lineWidth = 46;
    pen.lineCap = "round";
  }, [round, look]);

  const rub = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pen = e.currentTarget.getContext("2d");
    if (!pen) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.x) * e.currentTarget.width) / box.width;
    const y = ((e.clientY - box.y) * e.currentTarget.height) / box.height;
    const from = last.current;
    let heard = from?.heard ?? 0;
    if (from) {
      pen.beginPath();
      pen.moveTo(from.x, from.y);
      pen.lineTo(x, y);
      pen.stroke();
      if (e.timeStamp - heard > 70) {
        heard = e.timeStamp;
        crunch(0.07, 0.11, 3800);
      }
    }
    last.current = { x, y, heard };
  };

  return (
    <>
      <svg viewBox="0 0 320 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={cover}>
        <rect width="320" height="300" fill={look.sky[1]} />
        <circle cx="250" cy="56" r="24" fill="#fff0c4" />
        {[60, 130, 200, 262].map((x, i) => (
          <g key={x} transform={`translate(${x - 24} ${200 - ((i + round) % 3) * 20}) scale(2.4)`}>
            <rect x="1" y="6" width="18" height="17" rx="2" fill={look.toys[(i + round) % 4]} />
            <path d="M8.500 6h3v17h-3zM1 11h18v1H1z" fill={ribbon} />
            <path d="M10 6Q3 6 5 2 8 1 10 6 12 1 15 2 17 6 10 6Z" fill="none" stroke={ribbon} strokeWidth="1.700" />
          </g>
        ))}
        <path d="M0 262Q90 236 180 254T320 246V300H0Z" fill={look.ground} />
        <text x="160" y="118" textAnchor="middle" fill="#fff" fontSize="23" fontWeight="800">{t(look.wish)}</text>
      </svg>
      <canvas ref={canvas} aria-hidden="true" onPointerMove={rub} onPointerLeave={() => (last.current = null)} onPointerUp={(e) => e.pointerType !== "mouse" && (last.current = null)} style={{ ...cover, touchAction: "none" }} />
    </>
  );
}

const BALLS = 30;
/** Thirty balls, each one a bell. When the last one is popped they all come back. */
export function PopBalls({ look, round }: GameProps & { round: number }) {
  const { t } = useTranslation();
  const [popped, setPopped] = useState<ReadonlySet<number>>(new Set());
  const [seen, setSeen] = useState(round);
  if (seen !== round) {
    setSeen(round);
    setPopped(new Set());
  }
  const all = popped.size === BALLS;
  useEffect(() => {
    if (!all) return;
    jingle();
    const wait = setTimeout(() => setPopped(new Set()), 1500);
    return () => clearTimeout(wait);
  }, [all]);

  return (
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", placeItems: "center", height: "100%", p: "10px" }}>
      {Array.from({ length: BALLS }, (_, i) => {
        const done = popped.has(i);
        const colour = look.toys[(i + Math.floor(i / 6)) % 4];
        return (
          <ButtonBase
            key={i}
            disableRipple
            aria-label={t("season.break.ball", { number: i + 1 })}
            aria-pressed={done}
            onClick={(e) => {
              if (done) return;
              const box = e.currentTarget.getBoundingClientRect();
              crunch(0.16, 0.05, 900);
              bell(SCALE[i % 6] * (i < 15 ? 2 : 1));
              burst(box.x + box.width / 2, box.y + box.height / 2, [colour], 6);
              setPopped((was) => new Set(was).add(i));
            }}
            sx={{
              width: "min(46px, 94%)", aspectRatio: "1", borderRadius: "50%", transition: "transform .15s",
              ...(done
                ? { transform: "scale(.72)", bgcolor: "rgba(255, 255, 255, .07)", boxShadow: "inset 0 3px 7px rgba(0, 0, 0, .6)" }
                : { background: `radial-gradient(circle at 34% 28%, #fff 0 7%, ${colour} 22%, color-mix(in srgb, ${colour}, #000 45%) 100%)` }),
              "&.Mui-focusVisible": { outline: "3px solid #fff", outlineOffset: "2px" },
            }}
          />
        );
      })}
    </Box>
  );
}

const SECONDS = 20;
/** Presents fall; move the lorry (finger, mouse or arrow keys) under them. `round` 0 waits, each next one plays. */
export function LoadLorry({ look, brand, round }: GameProps & { brand: string; round: number }) {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState({ count: 0, seconds: SECONDS, over: false });

  useEffect(() => {
    const at = prepare(canvas.current);
    if (!at) return;
    const { pen, width, height } = at;
    const el = canvas.current!;
    let lorry = width / 2;
    let falling: { x: number; y: number; colour: string }[] = [];
    let count = 0;

    const draw = () => {
      pen.clearRect(0, 0, width, height);
      pen.fillStyle = look.ground;
      pen.fillRect(0, height - 14, width, 14);
      for (const { x, y, colour } of falling) {
        pen.fillStyle = colour;
        pen.fillRect(x - 11, y - 9, 22, 20);
        pen.fillStyle = ribbon;
        pen.fillRect(x - 2, y - 9, 4, 20);
        pen.fillRect(x - 7, y - 13, 14, 4);
      }
      pen.fillStyle = "#fff8ec";
      pen.fillRect(lorry - 42, height - 44, 56, 16);
      pen.fillStyle = brand;
      pen.fillRect(lorry + 16, height - 60, 26, 32);
      pen.fillStyle = "#dff0fb";
      pen.fillRect(lorry + 24, height - 54, 14, 12);
      pen.fillStyle = "#05080f";
      for (const wheel of [-28, -8, 30]) {
        pen.beginPath();
        pen.arc(lorry + wheel, height - 22, 9, 0, 7);
        pen.fill();
      }
    };
    draw();
    if (!round) return;

    const drive = (x: number) => (lorry = Math.max(44, Math.min(width - 44, x)));
    const follow = (e: PointerEvent) => {
      const box = el.getBoundingClientRect();
      drive(((e.clientX - box.x) * width) / box.width);
    };
    const keys = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") drive(lorry - 24);
      if (e.key === "ArrowRight") drive(lorry + 24);
    };
    el.addEventListener("pointermove", follow);
    window.addEventListener("keydown", keys);

    let end = 0;
    let next = 0;
    let before = 0;
    let shown = "";
    let frame = requestAnimationFrame(function step(now) {
      end ||= now + SECONDS * 1000;
      const passed = Math.min(40, now - (before || now));
      before = now;
      if (now > next) {
        next = now + 560;
        falling.push({ x: 24 + Math.random() * (width - 48), y: -12, colour: look.toys[Math.floor(Math.random() * 4)] });
      }
      falling = falling.filter((p) => {
        p.y += passed * 0.15;
        if (p.y > height - 58 && p.y < height - 30 && Math.abs(p.x - lorry) < 44) {
          count++;
          crunch(0.12);
          bell(659 + count * 24);
          return false;
        }
        return p.y < height;
      });
      const over = now >= end;
      if (over) falling = [];
      draw();
      const seconds = Math.max(0, Math.ceil((end - now) / 1000));
      if (over || shown !== `${count}/${seconds}`) {
        shown = `${count}/${seconds}`;
        setState({ count, seconds, over });
      }
      if (over) jingle();
      else frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointermove", follow);
      window.removeEventListener("keydown", keys);
    };
  }, [round, look, brand]);

  return (
    <>
      <canvas ref={canvas} aria-hidden="true" style={{ ...cover, touchAction: "none" }} />
      <Box role="status" sx={{ position: "absolute", left: 8, top: 8, px: "8px", borderRadius: "10px", bgcolor: "rgba(0, 0, 0, .55)", color: "#fff", fontWeight: 800, fontSize: 16, fontVariantNumeric: "tabular-nums", pointerEvents: "none" }}>
        {!round ? t("season.break.ready") : state.over ? t("season.break.done", { count: state.count }) : t("season.break.score", { count: state.count, seconds: state.seconds })}
      </Box>
    </>
  );
}
