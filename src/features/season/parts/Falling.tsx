import { Box } from "@mui/material";

export const svgUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

export interface FallingLayer {
  /** A picture that repeats without a seam, from svgUrl(). */
  image: string;
  /** Width and height of the picture. */
  size: number;
  seconds: number;
  opacity?: number;
}

/**
 * Things falling for ever: snow, petals, leaves. However many fall, each layer is one repeated picture
 * that the graphics card slides down, so it costs almost nothing.
 */
export function Falling({ layers }: { layers: FallingLayer[] }) {
  return (
    <Box aria-hidden="true" sx={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none", contain: "strict", "@keyframes seasonFall": { to: { transform: "translate3d(0, 0, 0)" } } }}>
      {layers.map(({ image, size, seconds, opacity = 1 }, i) => (
        <Box
          key={i}
          sx={{
            position: "absolute",
            inset: `0 0 -${size}px 0`,
            transform: `translate3d(0, -${size}px, 0)`,
            backgroundImage: image,
            backgroundSize: `${size}px ${size}px`,
            opacity,
            animation: `seasonFall ${seconds}s linear infinite`,
            "@media (prefers-reduced-motion: reduce)": { animation: "none" },
          }}
        />
      ))}
    </Box>
  );
}
