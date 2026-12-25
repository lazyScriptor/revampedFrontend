import { useState, type ReactNode } from "react";
import { Box } from "@mui/material";
import { resolveAssetUrl } from "@/lib/assetUrl";
import { faceColour, firstGrapheme } from "./LetterFace";
import { KIND_COLOURS, machineKindOf, type MachineKind } from "./machineKinds";

const HOLE = "#0f172a";

const ART: Record<MachineKind, ReactNode> = {
  mixer: <><path d="M18 14l24-6 8 22-24 8z" /><path d="M26 38l-8 14h30l-7-18z" opacity=".6" /><circle cx="20" cy="54" r="6" /><circle cx="46" cy="54" r="6" /></>,
  breaker: <><path d="M14 10h36v7H14z" /><path d="M24 17h16v22H24z" opacity=".75" /><path d="M29 39h6v15l-3 6-3-6z" /></>,
  gen: <><path d="M8 20h48v28H8z" /><path d="M14 12h36v5H14zM12 50h8v5h-8zM44 50h8v5h-8z" opacity=".6" /><path d="M34 23l-9 12h6l-2 10 10-13h-7z" fill={HOLE} /></>,
  drill: <><path d="M12 16h30v14H12z" /><path d="M42 20h8v6h-8zM50 22h10v2H50z" opacity=".7" /><path d="M16 30h11l3 22H18z" /></>,
  plate: <><path d="M10 46h44v8H10z" /><path d="M20 28h22v16H20z" opacity=".75" /><path d="M38 30 52 8l4 2-13 22z" /></>,
  ladder: <><path d="M20 6h5v52h-5zM39 6h5v52h-5z" /><path d="M25 14h14v4H25zM25 25h14v4H25zM25 36h14v4H25zM25 47h14v4H25z" opacity=".75" /></>,
  grinder: <><circle cx="18" cy="38" r="13" /><circle cx="18" cy="38" r="4" fill={HOLE} /><path d="M26 24h32v12H30z" opacity=".75" /></>,
  pump: <><circle cx="28" cy="36" r="16" /><circle cx="28" cy="36" r="6" fill={HOLE} /><path d="M40 12h16v10H44v14h-6V18z" opacity=".75" /></>,
  cement: <><path d="M14 14h36l3 40H11z" /><path d="M20 28h24v12H20z" fill={HOLE} opacity=".55" /></>,
  nail: <path d="M18 12h28v6H18zM28 18h8v32l-4 8-4-8z" />,
};

export interface MachinePictureProps {
  name: string;
  category?: string | null;
  /** The shop's own photo, when there is one. */
  imageUrl?: string | null;
  seed?: number | string;
  size?: number;
}

/** The shop's photo, else a drawing of that kind of machine, else its first letter. */
export function MachinePicture({ name, category, imageUrl, seed, size = 56 }: MachinePictureProps) {
  const src = resolveAssetUrl(imageUrl);
  const [failed, setFailed] = useState<string | null>(null);
  const photo = src && failed !== src ? src : null;
  const kind = machineKindOf(name, category);
  return (
    <Box
      component="span"
      aria-hidden="true"
      data-testid="machine-picture"
      data-picture={photo ? "photo" : kind ?? "letter"}
      sx={{
        width: size,
        height: size,
        borderRadius: "11px",
        display: "grid",
        placeItems: "center",
        flexShrink: 0,
        overflow: "hidden",
        bgcolor: kind ? KIND_COLOURS[kind] : faceColour(seed ?? name),
        color: "#fff",
        fontWeight: 800,
        lineHeight: 1,
        fontSize: size * 0.44,
      }}
    >
      {photo ? (
        <img src={photo} alt="" onError={() => setFailed(photo)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      ) : kind ? (
        <svg width={size * 0.74} height={size * 0.74} viewBox="0 0 64 64" fill="currentColor">{ART[kind]}</svg>
      ) : (
        firstGrapheme(name)
      )}
    </Box>
  );
}
