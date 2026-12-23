"use client";

import React, { useMemo, useSyncExternalStore, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

const TILE_PALETTE = [
  {
    bg: "rgba(255, 255, 255, 0.08)",
    border: "rgba(255, 255, 255, 0.24)",
    restBorder: "rgba(255, 255, 255, 0.045)",
    ambientBg: "rgba(255, 255, 255, 0.02)",
    ambientBorder: "rgba(255, 255, 255, 0.09)",
  },
] as const;

interface PerspectiveGridProps {
  /** Additional CSS classes for the grid container */
  className?: string;
  /** Number of tiles per row/column (default: 22) */
  gridSize?: number;
  /** Whether to show the gradient overlay (default: true) */
  showOverlay?: boolean;
  /** Fade radius percentage for the gradient overlay (default: 92) */
  fadeRadius?: number;
}

export function PerspectiveGrid({
  className,
  gridSize = 22,
  showOverlay = true,
  fadeRadius = 92,
}: PerspectiveGridProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  // Memoize tiles with subtle monochrome architectural hairline grid
  const tiles = useMemo(
    () =>
      Array.from({ length: gridSize * gridSize }, (_, i) => {
        const row = Math.floor(i / gridSize);
        const col = i % gridSize;
        const palette = TILE_PALETTE[0]!;
        const isAmbient = (col * 17 + row * 31) % 19 === 0;
        return {
          palette,
          isAmbient,
        };
      }),
    [gridSize]
  );

  return (
    <div
      className={cn(
        "relative w-full h-full overflow-hidden bg-black",
        "[--fade-stop:#000000]",
        className
      )}
      style={{
        perspective: "2000px",
        transformStyle: "preserve-3d",
      }}
    >
      <div
        className="absolute w-[80rem] aspect-square grid origin-center"
        style={{
          left: "50%",
          top: "50%",
          transform:
            "translate(-50%, -50%) rotateX(30deg) rotateY(-5deg) rotateZ(20deg) scale(2)",
          transformStyle: "preserve-3d",
          gridTemplateColumns: `repeat(${gridSize}, 1fr)`,
          gridTemplateRows: `repeat(${gridSize}, 1fr)`,
        }}
      >
        {mounted &&
          tiles.map(({ palette, isAmbient }, i) => (
            <div
              key={i}
              className="tile min-h-[1px] min-w-[1px] border-[1.5px] transition-colors duration-[1500ms] hover:duration-0"
              style={
                {
                  "--tile-bg": isAmbient ? palette.ambientBg : "transparent",
                  "--tile-border": isAmbient ? palette.ambientBorder : palette.restBorder,
                  "--tile-hover-bg": palette.bg,
                  "--tile-hover-border": palette.border,
                } as CSSProperties
              }
            />
          ))}
      </div>

      {/* Deep black radial vignette overlay */}
      {showOverlay && (
        <div
          className="absolute inset-0 pointer-events-none z-10"
          style={{
            background: `radial-gradient(circle, transparent 36%, var(--fade-stop) ${fadeRadius}%)`,
          }}
        />
      )}
    </div>
  );
}

export default PerspectiveGrid;
