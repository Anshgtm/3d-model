"use client";

import type { CSSProperties } from "react";
import { CornerTicks } from "@/components/ui/corner-ticks";
import { cn } from "@/lib/utils";

export interface CylinderCarouselImage {
  src: string;
  alt?: string;
}

export interface CylinderCarouselProps {
  images: CylinderCarouselImage[];
  className?: string;
  containerClassName?: string;
  cardClassName?: string;
  animationDuration?: number;
  cardWidth?: number;
}

/**
 * Vengeance UI CylinderCarousel adapted for dark-first 3D asset showcases.
 */
export function CylinderCarousel({
  images,
  className,
  containerClassName,
  cardClassName,
  animationDuration = 32,
  cardWidth = 250,
}: CylinderCarouselProps) {
  const safeImages = images.length > 0 ? images : [];
  const count = Math.max(safeImages.length, 1);
  const gap = 36;
  const radius =
    count <= 2
      ? Math.max(220, cardWidth)
      : Math.max(240, Math.round((cardWidth + gap) / (2 * Math.tan(Math.PI / count))));
  const cardHeight = Math.round(cardWidth * 1.18);

  return (
    <div
      className={cn(
        "relative flex w-full items-center justify-center overflow-hidden py-10 sm:py-14 select-none",
        className
      )}
      style={{ perspective: "1400px" }}
    >
      <style>{`
        @keyframes meshforge-cylinder-spin {
          from {
            transform: rotateX(-6deg) rotateY(0deg);
          }
          to {
            transform: rotateX(-6deg) rotateY(-360deg);
          }
        }
        .meshforge-cylinder-track {
          animation: meshforge-cylinder-spin var(--cylinder-duration, 32s) linear infinite;
          transform-style: preserve-3d;
        }
        .meshforge-cylinder-track:hover {
          animation-play-state: paused;
        }
        @media (prefers-reduced-motion: reduce) {
          .meshforge-cylinder-track {
            animation: none;
            transform: rotateX(-6deg) rotateY(-18deg);
          }
        }
      `}</style>

      {/* Soft peripheral vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-black/80 to-transparent sm:w-32"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-black/80 to-transparent sm:w-32"
      />

      <div
        className="relative flex w-full items-center justify-center"
        style={{ height: cardHeight + 48, transformStyle: "preserve-3d" }}
      >
        <div
          className={cn("meshforge-cylinder-track relative", containerClassName)}
          style={
            {
              width: cardWidth,
              height: cardHeight,
              "--cylinder-duration": `${animationDuration}s`,
            } as CSSProperties
          }
        >
          {safeImages.map((image, index) => {
            const angle = (360 / count) * index;
            return (
              <div
                key={`${image.src}-${index}`}
                className={cn(
                  "group absolute inset-0 overflow-hidden border border-white/15 bg-[#08090B] transition-colors duration-200 hover:border-white/40",
                  cardClassName
                )}
                style={{
                  transform: `rotateY(${angle}deg) translateZ(${radius}px)`,
                  backfaceVisibility: "visible",
                }}
              >
                <CornerTicks className="z-20 border-white/35" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={image.src}
                  alt={image.alt ?? `3D model showcase ${index + 1}`}
                  draggable={false}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-white/[0.04]"
                />
                {image.alt && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3">
                    <p className="truncate font-mono text-[11px] font-medium text-white/90">
                      {image.alt}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default CylinderCarousel;
