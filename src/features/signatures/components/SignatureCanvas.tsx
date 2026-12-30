// features/signatures/components/SignatureCanvas.tsx
//
// Touch-aware signature canvas. Written against the raw HTMLCanvasElement
// so it stays fast on cheap Androids — React re-renders only on
// start/clear, never per-stroke. Pointer events cover mouse, pen, and
// touch on every modern browser including older Android Chrome.
// The lines are kept too (lib/ink.ts), so turning the phone does not wipe
// the signature and only the signature itself is sent.

import { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react';
import { Box, Button, Typography } from '@mui/material';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import { useTranslation } from "react-i18next";
import { drawLines, fitLines, isBlank, pictureOf, withoutPalmMarks, type Line } from '../lib/ink';

export interface SignatureCanvasHandle {
  isEmpty(): boolean;
  clear(): void;
  // Returns a data URL (image/png) of the signature alone. Null when nothing is drawn.
  toDataUrl(mime?: string, quality?: number): string | null;
}

interface SignatureCanvasProps {
  height?: number;              // CSS px; width always 100% of parent
  strokeColor?: string;
  strokeWidth?: number;
  backgroundColor?: string;
  disabled?: boolean;
  onDirtyChange?: (isDirty: boolean) => void;
  placeholder?: string;
  /** The pad is shown turned 90° clockwise (CSS) so a portrait phone gets a landscape pad. */
  rotated?: boolean;
  /** Hide the built-in Clear button (the caller shows its own). */
  hideClear?: boolean;
}

export const SignatureCanvas = forwardRef<SignatureCanvasHandle, SignatureCanvasProps>(
  function SignatureCanvas(
    {
      height = 220,
      strokeColor = '#0f172a',
      strokeWidth = 2.5,
      backgroundColor = '#ffffff',
      disabled = false,
      onDirtyChange,
      placeholder,
      rotated = false,
      hideClear = false,
    },
    ref,
  ) {
    const { t } = useTranslation();
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [isDirty, setIsDirty] = useState(false);
    const linesRef = useRef<Line[]>([]);
    // One line per finger, so a resting palm does not pull the signature towards it.
    const fingersRef = useRef(new Map<number, Line>());
    const sizeRef = useRef({ w: 0, h: 0, dpr: 0 });
    const pen = { color: strokeColor, width: strokeWidth };

    const paint = () => {
      const { w, h, dpr } = sizeRef.current;
      const ctx = canvasRef.current?.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = backgroundColor;
      ctx.fillRect(0, 0, w, h);
      drawLines(ctx, linesRef.current, pen);
    };

    // ── Resize observer — keeps the backing store sized to CSS pixels ────
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const parent = canvas.parentElement;
      if (!parent) return;

      const sync = () => {
        const dpr = window.devicePixelRatio || 1;
        const w = parent.clientWidth;
        const h = height;
        const old = sizeRef.current;
        if (w === old.w && h === old.h && dpr === old.dpr) return; // same size: keep the drawing
        // Resizing wipes the bitmap, so draw the signature again in the new size.
        linesRef.current = fitLines(linesRef.current, old, { w, h });
        fingersRef.current.clear();
        sizeRef.current = { w, h, dpr };
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        paint();
      };

      sync();
      const ro = new ResizeObserver(sync);
      ro.observe(parent);
      return () => ro.disconnect();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [height, backgroundColor, strokeColor, strokeWidth]);

    const getPoint = (ev: React.PointerEvent<HTMLCanvasElement>) => {
      const rect = ev.currentTarget.getBoundingClientRect();
      // Turned 90° clockwise: the canvas's x runs down the screen and its y runs right-to-left.
      if (rotated) return { x: ev.clientY - rect.top, y: rect.right - ev.clientX };
      return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
    };

    const start = (ev: React.PointerEvent<HTMLCanvasElement>) => {
      if (disabled) return;
      ev.currentTarget.setPointerCapture(ev.pointerId);
      const line: Line = [getPoint(ev)];
      linesRef.current.push(line);
      fingersRef.current.set(ev.pointerId, line);
      if (!isDirty) {
        setIsDirty(true);
        onDirtyChange?.(true);
      }
    };

    const move = (ev: React.PointerEvent<HTMLCanvasElement>) => {
      const line = fingersRef.current.get(ev.pointerId);
      if (!line || disabled) return;
      const from = line[line.length - 1];
      const to = getPoint(ev);
      line.push(to);
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) drawLines(ctx, [[from, to]], pen);
    };

    const end = (ev: React.PointerEvent<HTMLCanvasElement>) => {
      const line = fingersRef.current.get(ev.pointerId);
      fingersRef.current.delete(ev.pointerId);
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx && line?.length === 1) drawLines(ctx, [line], pen); // the dot on an "i"
    };

    const clear = () => {
      linesRef.current = [];
      fingersRef.current.clear();
      paint();
      setIsDirty(false);
      onDirtyChange?.(false);
    };

    useImperativeHandle(ref, () => ({
      isEmpty: () => isBlank(linesRef.current),
      clear,
      toDataUrl: (mime = 'image/png', quality) => {
        if (isBlank(linesRef.current)) return null;
        const lines = withoutPalmMarks(linesRef.current);
        const pic = pictureOf(lines);
        const out = document.createElement('canvas');
        out.width = pic.width;
        out.height = pic.height;
        const ctx = out.getContext('2d');
        if (ctx) {
          ctx.fillStyle = backgroundColor;
          ctx.fillRect(0, 0, pic.width, pic.height);
          ctx.setTransform(pic.scale, 0, 0, pic.scale, -pic.x * pic.scale, -pic.y * pic.scale);
          drawLines(ctx, lines, pen);
        }
        return quality !== undefined ? out.toDataURL(mime, quality) : out.toDataURL(mime);
      },
    }));

    return (
      <Box sx={{ width: '100%' }}>
        <Box
          sx={{
            position: 'relative',
            width: '100%',
            height,
            borderRadius: 2,
            border: '2px dashed #94a3b8',
            backgroundColor,
            overflow: 'hidden',
            touchAction: 'none', // critical — prevents scroll on touch drag
            opacity: disabled ? 0.5 : 1,
          }}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={end}
            onPointerCancel={end}
            onPointerLeave={end}
            style={{ display: 'block', cursor: disabled ? 'not-allowed' : 'crosshair' }}
          />
          {!isDirty && (
            <Typography
              sx={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                color: '#94a3b8',
                fontSize: 15,
                fontStyle: 'italic',
                pointerEvents: 'none',
                userSelect: 'none',
              }}
            >
              {placeholder ?? t('signatures.SignatureCanvas.signHere')}
            </Typography>
          )}
        </Box>
        {!hideClear && <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 1 }}>
          <Button
            size="small"
            startIcon={<DeleteOutlinedIcon />}
            onClick={clear}
            disabled={disabled || !isDirty}
            sx={{ color: '#64748b', textTransform: 'none' }}
          >
            {t("common.clear")}
          </Button>
        </Box>}
      </Box>
    );
  },
);
